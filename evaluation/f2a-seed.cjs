'use strict';
const fs=require('node:fs'), path=require('node:path'), crypto=require('node:crypto');
const {performance}=require('node:perf_hooks');
const root=process.cwd();
const expected={UNILAG:100,AUI:100,YABATECH:100,NOUN:100,AFUT:100,OAU:100,OOU:80,LASU:80,LASUSTECH:80,FCET:80,LAUTECH:80};
const hash=b=>'0x'+crypto.createHash('sha256').update(b).digest('hex');
const dataset=path.join(root,'evaluation','dataset');
function preflight(){
 const rows=JSON.parse(fs.readFileSync(path.join(dataset,'manifest.json'),'utf8'));
 if(!Array.isArray(rows)||rows.length!==1000)throw Error('Expected 1000 manifest records');
 const counts={}, ids=new Set(), hashes=new Set();
 for(const r of rows){
  for(const k of ['institution','code','studentName','studentId','programme','degreeClass','completionYear','email','file','docHash'])if(typeof r[k]!=='string'||!r[k])throw Error('Invalid field '+k);
  if(!Object.hasOwn(expected,r.code)||!/^\d{4}$/.test(r.completionYear)||!r.email.endsWith('@example.org'))throw Error('Invalid synthetic record '+r.studentId);
  const f=path.resolve(dataset,r.file); if(!f.startsWith(dataset+path.sep)||path.extname(f)!=='.pdf')throw Error('Unsafe file path');
  const b=fs.readFileSync(f); if(b.subarray(0,5).toString()!=='%PDF-'||hash(b)!==r.docHash||ids.has(r.studentId)||hashes.has(r.docHash))throw Error('PDF validation failed: '+r.studentId);
  ids.add(r.studentId);hashes.add(r.docHash);counts[r.code]=(counts[r.code]||0)+1;
 }
 for(const [k,v] of Object.entries(expected))if(counts[k]!==v||new Set(rows.filter(r=>r.code===k).map(r=>r.institution)).size!==1)throw Error('Institution mismatch '+k);
 return rows;
}
function csv(rows){if(!rows.length)return '';const keys=Object.keys(rows[0]);return keys.join(',')+'\n'+rows.map(r=>keys.map(k=>'"'+String(r[k]??'').replace(/"/g,'""')+'"').join(',')).join('\n')+'\n';}
async function main(){
 const rows=preflight();console.log('Dataset validated: 1000 PDFs, 11 institutions.');
 if(process.argv.includes('--check'))return;
 const hre=require('hardhat');const {ethers}=hre;
 if(hre.network.name!=='localhost'||!['http://127.0.0.1:8545','http://localhost:8545'].includes(hre.network.config.url)||(await ethers.provider.getNetwork()).chainId!==31337n)throw Error('Refusing non-isolated network');
 if(await ethers.provider.getBlockNumber()!==0)throw Error('Use a fresh local Hardhat node; refusing to seed existing chain');
 const [authority,...wallets]=await ethers.getSigners();if(wallets.length<11)throw Error('Need 12 local accounts');
 const out=path.join(root,'evaluation-results','f2a-'+new Date().toISOString().replace(/[:.]/g,'-'));fs.mkdirSync(out,{recursive:true});
 const write=(name,data)=>fs.writeFileSync(path.join(out,name),JSON.stringify(data,null,2)+'\n');
 const results=[], institutions=[], errors=[];const started=performance.now();
 const registry=await (await ethers.getContractFactory('InstitutionRegistryV2_2')).deploy(authority.address);await registry.waitForDeployment();
 const cert=await (await ethers.getContractFactory('CertificateRegistryV2_2')).deploy(await registry.getAddress());await cert.waitForDeployment();
 const address=await cert.getAddress();const schools=new Map();
 write('run.json',{status:'running',chainId:31337,registry:await registry.getAddress(),certificateRegistry:address,mode:'running localhost Hardhat; no IPFS',node:process.version,hardhat:require('hardhat/package.json').version,ethers:ethers.version,manifestSha256:hash(fs.readFileSync(path.join(dataset,'manifest.json'))),startedAt:new Date().toISOString()});
 try{
 for(const [i,code] of Object.keys(expected).entries()){
  const wallet=wallets[i], name=rows.find(r=>r.code===code).institution;
  const t=performance.now();const req=await (await registry.connect(wallet).requestRegistration(name,code,'')).wait();const app=await (await registry.approveRegistration(wallet.address)).wait();
  const id=await registry.institutionIdOf(wallet.address);if(id===0n||!await registry.isActiveIssuer(wallet.address))throw Error('Registration failed '+code);
  schools.set(code,{wallet,id});institutions.push({code,name,institutionId:String(id),wallet:wallet.address,requestGas:String(req.gasUsed),approvalGas:String(app.gasUsed),registrationMs:performance.now()-t});console.log('Approved '+code+' #'+id);
 }
 fs.writeFileSync(path.join(out,'institutions.csv'),csv(institutions));
 for(const [i,r] of rows.entries()){
  const {wallet,id}=schools.get(r.code);const salt=ethers.hexlify(crypto.randomBytes(32));
  const logical=ethers.solidityPackedKeccak256(['string','string','bytes32'],[r.studentId,r.completionYear,salt]);
  const identity=ethers.solidityPackedKeccak256(['string','string','bytes32'],[r.studentName,r.studentId,salt]);
  // Actual local AES-GCM ciphertext, not uploaded; empty CID denotes no IPFS in this experiment.
  const key=crypto.randomBytes(32),iv=crypto.randomBytes(12),cipher=crypto.createCipheriv('aes-256-gcm',key,iv);
  const encrypted=Buffer.concat([cipher.update(fs.readFileSync(path.join(dataset,r.file))),cipher.final()]);const ciphertextHash=hash(Buffer.concat([iv,encrypted,cipher.getAuthTag()]));
  const metadata=ethers.keccak256(ethers.AbiCoder.defaultAbiCoder().encode(['string','string','string','string','string','bytes32','bytes32'],[r.programme,r.degreeClass,r.completionYear,r.email,'',ciphertextHash,salt]));
  const t=performance.now();const tx=await cert.connect(wallet).issueCertificate(logical,identity,metadata,r.docHash,ethers.ZeroHash);const receipt=await tx.wait();const issueMs=performance.now()-t;
  const event=receipt.logs.map(l=>{try{return cert.interface.parseLog(l)}catch{return null}}).find(l=>l?.name==='CertificateIssued');if(!event)throw Error('Missing issuance event');const certificateId=event.args.certificateId;
  const v=performance.now();const [record,valid,status]=await cert.verifyCertificate(certificateId);const verifyMs=performance.now()-v;
  const passed=valid&&status===0n&&record.institutionId===id&&record.docHash===r.docHash&&record.identityCommitment===identity&&record.metadataCommitment===metadata&&record.logicalId===logical&&record.originalIssuer.toLowerCase()===wallet.address.toLowerCase();
  const result={sequence:i+1,code:r.code,studentId:r.studentId,file:r.file,certificateId,docHash:r.docHash,institutionId:String(id),transactionHash:tx.hash,blockNumber:receipt.blockNumber,gasUsed:String(receipt.gasUsed),issueMs,verifyMs,passed,salt,logicalId:logical,identityCommitment:identity,metadataCommitment:metadata,ciphertextHash};results.push(result);fs.appendFileSync(path.join(out,'credentials.jsonl'),JSON.stringify(result)+'\n');
  if(!passed)throw Error('Verification mismatch '+r.studentId);if((i+1)%50===0)console.log(`${i+1}/1000 issued and verified`);
 }
 }catch(e){errors.push(String(e.message));throw e;}finally{
 fs.writeFileSync(path.join(out,'credentials.csv'),csv(results));
 const stats=k=>{const a=results.map(r=>Number(r[k])).sort((a,b)=>a-b);return a.length?{mean:a.reduce((s,x)=>s+x,0)/a.length,min:a[0],median:(a[Math.floor((a.length-1)/2)]+a[Math.floor(a.length/2)])/2,p95:a[Math.ceil(a.length*.95)-1],max:a.at(-1)}:null};
 write('summary.json',{status:results.length===1000&&results.every(r=>r.passed)&&!errors.length?'completed':'incomplete',institutions:institutions.length,issuedWithRecordedReceipt:results.length,verified:results.filter(r=>r.passed).length,errors,elapsedMs:performance.now()-started,gasUsed:stats('gasUsed'),issueMs:stats('issueMs'),verifyMs:stats('verifyMs'),scope:'Local running-node seed; no IPFS or application UI measurements.'});if(results.length===1000&&results.every(r=>r.passed)&&!errors.length)fs.writeFileSync(path.join(root,'evaluation','f2a-current.json'),JSON.stringify({directory:path.relative(root,out),registry:await registry.getAddress(),certificateRegistry:address},null,2));console.log('Results: '+out);
 }
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
