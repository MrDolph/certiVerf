const fs=require('fs'),path=require('path'),crypto=require('crypto');
const root=path.resolve(__dirname,'..'), dataset=path.join(__dirname,'f3-dataset');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const hash=b=>'0x'+crypto.createHash('sha256').update(b).digest('hex');
async function main(){
 const samples=read(path.join(dataset,'manifest.json')), originals=read(path.join(__dirname,'dataset','manifest.json'));
 const map=new Map(originals.map(r=>[r.studentId,r]));
 if(samples.length!==240||new Set(samples.map(r=>r.file)).size!==240)throw Error('Invalid sample count');
 const categories=['original','name','programme','classification','year','institution','scan','resaved'];
 for(const c of categories)if(samples.filter(r=>r.category===c).length!==30)throw Error('Invalid category '+c);
 for(const r of samples){const o=map.get(r.studentId);if(!o||o.docHash!==r.originalHash||hash(fs.readFileSync(path.join(dataset,r.file)))!==r.sampleHash||r.expectedMatch!==(r.category==='original'))throw Error('Dataset mismatch '+r.file);}
 console.log('Validated 240 samples against original manifest');if(process.argv.includes('--check'))return;
 const {ethers}=require('hardhat'); const provider=new ethers.JsonRpcProvider('http://127.0.0.1:8545',31337,{staticNetwork:false});
 try{
 if((await provider.getNetwork()).chainId!==31337n)throw Error('Wrong network');
 const current=read(path.join(__dirname,'f2a-current.json'));const dir=path.resolve(root,current.directory);const run=read(path.join(dir,'run.json'));if(run.certificateRegistry!==current.certificateRegistry)throw Error('Registry mismatch');
 const records=fs.readFileSync(path.join(dir,'credentials.jsonl'),'utf8').trim().split(/\r?\n/).map(JSON.parse);const ids=new Map(records.map(r=>[r.studentId,r]));if(ids.size!==1000)throw Error('Incomplete seed');
 const artifact=await require('hardhat').artifacts.readArtifact('CertificateRegistryV2_2');const contract=new ethers.Contract(current.certificateRegistry,artifact.abi,provider);if(await provider.getCode(current.certificateRegistry)==='0x')throw Error('Local node must be reseeded');
 const out=path.join(root,'evaluation-results','f3-'+new Date().toISOString().replace(/[:.]/g,'-'));fs.mkdirSync(out,{recursive:true});const results=[];
 for(const r of samples){const seed=ids.get(r.studentId);if(!seed||seed.docHash!==r.originalHash)throw Error('Seed mismatch');const [record,valid,status]=await contract.verifyCertificate(seed.certificateId);if(!valid||status!==0n||record.docHash!==r.originalHash||record.metadataCommitment!==seed.metadataCommitment)throw Error('Live record mismatch; check seed '+r.studentId);const match=hash(fs.readFileSync(path.join(dataset,r.file)))===record.docHash;const row={...r,certificateId:seed.certificateId,match,passed:match===r.expectedMatch};results.push(row);fs.appendFileSync(path.join(out,'samples.jsonl'),JSON.stringify(row)+'\n');}
 const summary={scope:'Live local contract reads and Node SHA-256; no browser OCR or academic comparison',registry:current.certificateRegistry,total:results.length,passed:results.filter(r=>r.passed).length,categories:Object.fromEntries(categories.map(c=>[c,{matches:results.filter(r=>r.category===c&&r.match).length,mismatches:results.filter(r=>r.category===c&&!r.match).length}]))};fs.writeFileSync(path.join(out,'summary.json'),JSON.stringify(summary,null,2));console.log(JSON.stringify(summary,null,2));console.log(out);if(summary.passed!==240)process.exitCode=1;
 }finally{provider.destroy();}
}
main().catch(e=>{console.error(e.message);process.exitCode=1});
