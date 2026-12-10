'use strict';
// Headless browser, real PDF.js/OCR and actual issuance functions, synthetic fixtures.
// Chain, wallet signing, uploads and register writes are simulated; no .env read.
const fs=require('node:fs'),path=require('node:path'),http=require('node:http'),os=require('node:os'),assert=require('node:assert/strict');
const {spawn}=require('node:child_process'),acorn=require('acorn');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'scripts.js'),'utf8');
const ast=acorn.parse(source,{ecmaVersion:'latest'});
const names=['cvIssueV22','cvStudentNames','cvPrivatePart','cvIssueVersionChanged','cvOcrClaims','cvHistoryNode','cvHistoryTable','cvRenderUnified','cvUnlockPrivate','cvPrivateAccessMessage','cvHistoryChainDetails','cvHistoryIsReplaced','cvHistoryMatchesFilter','cvHistoryStatusCell'];
const functions=ast.body.filter(n=>n.type==='FunctionDeclaration'&&names.includes(n.id.name)).map(n=>source.slice(n.start,n.end)).join('\n');
assert.equal(ast.body.filter(n=>n.type==='FunctionDeclaration'&&names.includes(n.id.name)).length,names.length);
const assets={ 'ethers.js':'ethers/dist/ethers.umd.min.js','pdf.mjs':'pdfjs-dist/build/pdf.mjs','pdf.worker.mjs':'pdfjs-dist/build/pdf.worker.mjs','tesseract.min.js':'tesseract.js/dist/tesseract.min.js','worker.min.js':'tesseract.js/dist/worker.min.js','tesseract-core-lstm.wasm.js':'tesseract.js-core/tesseract-core-lstm.wasm.js','tesseract-core-lstm.wasm':'tesseract.js-core/tesseract-core-lstm.wasm','eng.traineddata.gz':'@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz'};
const dataset=JSON.parse(fs.readFileSync(path.join(root,'evaluation/dataset/manifest.json')));
const fixture=dataset.find(r=>r.code==='UNILAG'&&r.studentId==='UNILAG-TEST-2026-0001');assert.ok(fixture);
function minimalPdf(lines) {
 const escaped=lines.map(s=>'('+s.replace(/([\\()])/g,'\\$1')+') Tj 0 -22 Td').join('\n');
 const stream='BT /F1 12 Tf 50 740 Td\n'+escaped+'\nET';
 const objects=['<< /Type /Catalog /Pages 2 0 R >>','<< /Type /Pages /Count 1 /Kids [3 0 R] >>','<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>','<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>','<< /Length '+Buffer.byteLength(stream)+' >>\nstream\n'+stream+'\nendstream'];
 let pdf='%PDF-1.4\n',offsets=[0];for(let i=0;i<objects.length;i++){offsets.push(Buffer.byteLength(pdf));pdf+=(i+1)+' 0 obj\n'+objects[i]+'\nendobj\n';}
 const xref=Buffer.byteLength(pdf);pdf+='xref\n0 6\n0000000000 65535 f \n'+offsets.slice(1).map(n=>String(n).padStart(10,'0')+' 00000 n \n').join('')+'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n'+xref+'\n%%EOF';return Buffer.from(pdf);
}
const partialLines=['Institution: '+fixture.institution,'Graduate name: '+fixture.studentName,'Programme: '+fixture.programme];
const extraFixtures={'partial':minimalPdf(partialLines),'partial-conflict':minimalPdf([...partialLines,'Graduation year: 2035']),'blank':minimalPdf([]),'invalid':Buffer.from('This is not a valid PDF')};
const header=`<div style="padding:20px;background:#0b1019;color:white"><strong>CertiVerf — correction workflow preview</strong><p>LOCAL SYNTHETIC PREVIEW · No wallet, upload or blockchain transaction</p></div>`;
const bootstrap=`
let userAddress='0x'+'3'.repeat(40),signer={},isOwner=false,cvV1Upload=null,cvPrivateRun=0,cvHistoryRun=0,cvHistorySession={token:'synthetic'},cvPublicHistory=null,cvHistoryBusy=false,cvPrivateVisible=false,cvPrivateTimer;
const CV22_REGISTRY='0x'+'1'.repeat(40),CV22_CERTIFICATE='0x'+'2'.repeat(40),CV22_REG_ABI=[],CV22_CERT_ABI=[],CV22_VERIFY_CERT_ABI=[],AMOY_ID=80002,PAGE_URL=location.href,CV22_STATUSES=['Valid','Revoked','Superseded','Institution revoked'];
const provider={getNetwork:async()=>({chainId:80002n})};
let feeReadCount=0,feeFailure=false,underpriced=false;
const cv22Reader=()=>({getFeeData:async()=>{feeReadCount++;if(feeFailure)throw Error('Synthetic fee read failure');return {maxPriorityFeePerGas:1500000000n,maxFeePerGas:2000000000n,gasPrice:1600000000n};},getBlock:async()=>({baseFeePerGas:100000000n})}),cvAssetUrl=p=>p,fmtDate=()=> 'Synthetic test',cvCsvSafe=x=>x;
const institution={name:${JSON.stringify(fixture.institution)},acronym:'UNILAG'};
let uploads=0,writes=0,saved=[],downloads=[],preflightMode='normal',preflightCalls=0,txArgs=null,recoveryCountAtSubmission=0,estimateArgs=null;
const hash=n=>'0x'+n.toString(16).padStart(64,'0');
const plan=()=>({commitmentVersion:'abi-v2',credentialReference:cvIssueReference(),logicalId:hash(60),supersedes:cvCorrection?.certificateId||ethers.ZeroHash,predecessorRevoked:preflightMode!=='not-revoked',sameDocument:preflightMode==='same-document'});
window.ethereum={request:async x=>x.method==='eth_accounts'?[userAddress]:'0x13882',on(){}};
const realEthers=ethers;
const issue=async(...args)=>{recoveryCountAtSubmission=downloads.length;writes++;txArgs=args;if(underpriced)throw {code:'UNKNOWN_ERROR',shortMessage:'could not coalesce error',error:{code:-32603,message:'transaction gas price below minimum: gas tip cap 1500000000, minimum needed 25000000000'},message:'could not coalesce error payload='+('0x1234'.repeat(2000))};return {hash:hash(70),wait:async()=>({status:1,logs:[{}]})};};issue.estimateGas=async(...args)=>{estimateArgs=args;return 100n;};
window.ethers={...realEthers,Contract:function(){return {isActiveIssuer:async()=>true,institutionIdOf:async()=>9n,getInstitution:async()=>institution,issueCertificate:issue,verifyCertificate:async()=>({record:{institutionId:9n,issuedAt:1n},currentlyValid:true,status:0}),interface:{parseLog:()=>({name:'CertificateIssued',args:{certificateId:hash(71)}})}}}};
const setSt=(id,type,text)=>{document.getElementById(id).textContent=text;};
const sha256Pdf=async f=>'0x'+Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer())),b=>b.toString(16).padStart(2,'0')).join('');
const cv22UploadEncrypted=async()=>{uploads++;return {cid:'synthetic-encrypted-cid'};};
const cv22SavePrivateRecord=r=>downloads.push(r),cvSaveInstitutionRecord=async r=>saved.push(r),qrUrl=()=>'';
let cvApiFetch=async()=>new Response(JSON.stringify({record:{studentName:${JSON.stringify(fixture.studentName)},studentId:${JSON.stringify(fixture.studentId)},programme:${JSON.stringify(fixture.programme)},degreeClass:${JSON.stringify(fixture.degreeClass)},completionYear:${JSON.stringify(String(fixture.completionYear))},email:''},credentialReference:'AWARD-SYNTHETIC-1',certificateId:hash(40),logicalId:hash(60),revoked:true}),{status:200});
const originalApiFetch=cvApiFetch;
cvApiFetch=async(endpoint,options)=>endpoint.endsWith('/register/records')?new Response(JSON.stringify({institutionId:'9',records:[{...${JSON.stringify(fixture)},certificateRegistry:CV22_CERTIFICATE,certificateId:hash(40)}]}),{status:200}):originalApiFetch(endpoint,options);
const cvHistoryRecords=async()=>({records:[],warnings:[]});
const cvLockPrivate=()=>{cvHistorySession=null;cvHistoryBusy=false;cvPrivateRun++;cvHistoryRun++;};
const cvDialog=async message=>{window.lastDialog=message;return true;};
`;
const tests=`
const results=[];function ok(name,condition){if(!condition)throw Error(name);results.push({name,status:'passed'});}
const input=id=>document.getElementById(id);
async function file(category){const blob=await(await fetch('/fixture/'+category+'.pdf')).blob();const f=new File([blob],category+'.pdf',{type:'application/pdf'}),dt=new DataTransfer();dt.items.add(f);input('certPdf').files=dt.files;return f;}
function fill(){const p=${JSON.stringify(fixture.studentName)}.split(/\\s+/);input('stuSurname').value=p[0];input('stuFirstName').value=p[1];input('stuOtherNames').value=p.slice(2).join(' ');for(const [id,v]of Object.entries({stuId:${JSON.stringify(fixture.studentId)},stuProg:${JSON.stringify(fixture.programme)},stuClass:${JSON.stringify(fixture.degreeClass)},stuYear:${JSON.stringify(String(fixture.completionYear))},stuEmail:''}))input(id).value=v;}
async function run(){
 const doc=new DOMParser().parseFromString(await(await fetch('/index-source')).text(),'text/html');
 const card=doc.getElementById('issueCard');card.style.display='block';const hist=doc.getElementById('histCard');hist.style.display='block';const revoke=doc.getElementById('revokeCard');revoke.style.display='none';
 document.body.innerHTML=${JSON.stringify(header)}+'<main style="max-width:1100px;margin:25px auto;padding:20px"><nav><button data-inst-tab="issue">Issue certificate</button><button data-inst-tab="history">Issued certificates</button><button data-inst-tab="revoke">Revoke certificate</button></nav></main>';
 const main=document.querySelector('main');main.append(card,hist,revoke);for(const b of document.querySelectorAll('[data-inst-tab]'))b.onclick=()=>{card.style.display=b.dataset.instTab==='issue'?'block':'none';hist.style.display=b.dataset.instTab==='history'?'block':'none';revoke.style.display=b.dataset.instTab==='revoke'?'block':'none';};
 cvMountIssuance();fill();await file('original');
 // Exercise PDF.js text extraction and actual field checks, not a replacement parser.
 await cvCheckIssuePdf(institution);ok('Real original PDF: all six fields matched',input('cvIssuePdfStatus').textContent.split('matched').length===7);
 for(const category of ['name','programme','classification','year','institution']){await file(category);let blocked=false;try{await cvCheckIssuePdf(institution);}catch{blocked=true;}ok('Real '+category+' PDF: issuance check rejects altered content',blocked);}
 await file('scan');const scan=await cvCheckIssuePdf(institution);ok('Real scanned PDF: local OCR reports matches and any uncertain fields for review',scan.matchedCount+scan.institutionReviewedCount===6);
 await file('original');input('stuSurname').value='Different';input('cvIssueReviewed').checked=true;await cvIssueV22();ok('Wrong student in actual issue handler: no upload or transaction',uploads===0&&writes===0&&input('issueSt').textContent.includes('blocked'));fill();
 // Authentication is separately covered by actual service/route tests. Simulate its result here.
 cvIssuanceAccess=async()=>async()=>{preflightCalls++;if(preflightMode==='duplicate')throw Error('Duplicate credential');if(preflightMode==='edit')input('stuYear').value='2035';return plan();};
 await file('original');input('cvIssueReviewed').checked=true;preflightMode='duplicate';await cvIssueV22();ok('Backend duplicate response: no upload or transaction',uploads===0&&writes===0&&input('issueSt').textContent.includes('Duplicate'));
 preflightMode='edit';input('cvIssueReviewed').checked=true;await cvIssueV22();ok('Edited form during preflight: no upload or transaction',uploads===0&&writes===0&&input('issueSt').textContent.includes('changed'));fill();
 preflightMode='not-revoked';cvCorrection={certificateId:hash(40),credentialReference:'AWARD-SYNTHETIC-1',wallet:userAddress};input('cvIssueReviewed').checked=true;await cvIssueV22();ok('Unrevoked predecessor: no upload or replacement transaction',uploads===0&&writes===0&&input('issueSt').textContent.includes('Step 1'));
 preflightMode='normal';input('cvIssueReviewed').checked=true;await cvIssueV22();ok('Actual issue handler sends predecessor in fifth argument',writes===1&&txArgs[4]===hash(40));ok('Recovery precedes transaction and final record contains ABI encoding marker',recoveryCountAtSubmission===1&&downloads.length===2&&downloads[0].commitmentVersion==='abi-v2'&&saved.length===1&&saved[0].supersedes===hash(40));
 // Actual imported metadata commitments must match those sent to the contract.
const commitments=CVIssuancePolicy.commitments(saved[0],ethers);ok('Frontend saved commitments agree with shared backend encoding',commitments.logical===txArgs[0]&&commitments.identity===txArgs[1]&&commitments.metadata===txArgs[2]);
 input('issueVersion').value='v1';cvIssueVersionChanged();ok('V1 form hides V2.2-only PDF controls',getComputedStyle(input('cvIssueChecks')).display==='none');input('issueVersion').value='v2.2';cvIssueVersionChanged();
 await cvStartCorrection(hash(40));ok('Correction retains its internal award key without an extra user field',!input('cvCorrectionPanel').hidden&&!input('credentialReference')&&cvIssueReference()==='AWARD-SYNTHETIC-1'&&input('issueBtn').textContent==='Issue linked replacement');
 ok('Already revoked original hides the revocation button',getComputedStyle(input('cvCorrectionRevoke')).display==='none');
 const r={version:'V2.2',registry:CV22_CERTIFICATE,certificateId:hash(40),institutionId:'9',studentName:${JSON.stringify(fixture.studentName)},studentId:${JSON.stringify(fixture.studentId)},programme:${JSON.stringify(fixture.programme)},degreeClass:${JSON.stringify(fixture.degreeClass)},completionYear:${JSON.stringify(String(fixture.completionYear))},status:'Revoked',issuedAt:'1'};
 cvRenderUnified([r],[],true,async()=>{});ok('Unlocked history includes visible Correct/reissue button',input('histContent').textContent.includes('Correct/reissue'));
 const correctionAction=cvCorrectionHistoryAction;cvCorrectionHistoryAction=undefined;
 cvRenderUnified([r],[],true,async()=>{});ok('Missing correction module no longer breaks private history rendering',input('histContent').textContent.includes(r.studentName)&&!input('histContent').textContent.includes('Correct/reissue'));
 const privateBody=document.createElement('p');privateBody.id='cvPrivateHistoryBody';hist.prepend(privateBody);const toggle=document.createElement('button');toggle.id='cvPrivateToggle';hist.prepend(toggle);
 cvHistorySession={token:'synthetic',expires:Date.now()+60000};
 await cvUnlockPrivate(true);ok('Actual Unlock handler succeeds with authenticated records while correction module is absent',privateBody.textContent==='Private records unlocked'&&input('histContent').textContent.includes(r.studentName));
 cvCorrectionHistoryAction=correctionAction;cvRenderUnified([r],[],true,async()=>{});
 ok('Display errors are distinguished from authorisation failures',cvPrivateAccessMessage(Error('synthetic'),'display').startsWith('Private records loaded')&&cvPrivateAccessMessage(Error('Private register HTTP 401'),'authentication').includes('expired'));
 cvCorrection=null;fill();const firstKey=cvIssueReference();input('stuId').value='  '+input('stuId').value.toLowerCase()+'  ';ok('New award key is generated automatically and ignores case/outer whitespace',firstKey===cvIssueReference()&&firstKey.startsWith('AUTO-'));
 await cvStartCorrection(hash(40));

 await file('year');input('stuYear').value=(await cvExtractIssuePdf(input('certPdf').files[0])).completionYear;input('cvIssueReviewed').checked=false;
 await cvCheckIssuePdf(institution);
 // Legitimate PDFs with fewer printed fields must pass through explicit review.
 cvCorrection=null;fill();await file('partial');input('cvIssueReviewed').checked=true;
 const partial=await cvCheckIssuePdf(institution);ok('Real partial PDF: three matches and three not-checked fields, without automatic rejection',partial.matchedCount===3&&partial.institutionReviewedCount===3&&input('cvIssuePdfStatus').textContent.includes('not checked'));
 ok('A generic earlier tick cannot approve newly discovered missing fields',input('cvIssueReviewed').checked===false&&input('cvIssueReviewText').textContent.includes('authorised records'));
 const beforeWrites=writes,beforeUploads=uploads;await cvIssueV22();ok('Missing-field review must be confirmed before any upload or transaction',writes===beforeWrites&&uploads===beforeUploads);
 input('cvIssueReviewed').checked=true;await cvIssueV22();ok('Reviewed partial certificate can issue through the actual handler',writes===beforeWrites+1&&input('issueSt').textContent.includes('3 PDF fields automatically matched; 3 confirmed through institution review'));
 await file('partial-conflict');input('cvIssueReviewed').checked=true;let conflict=false;try{await cvCheckIssuePdf(institution,{requireReview:true});}catch{conflict=true;}ok('Printed wrong year stays blocked even when other details are absent',conflict&&!input('cvIssueReviewed').checked&&input('cvIssuePdfStatus').textContent.includes('Graduation year: mismatch'));
 await file('blank');const blank=await cvCheckIssuePdf(institution);ok('Unreadable valid PDF reports zero automatic matches and six fields requiring review',blank.matchedCount===0&&blank.institutionReviewedCount===6&&!input('cvIssueReviewed').checked);
 // Simulate only low-confidence extractor output to exercise its decision branch.
 const originalExtract=cvExtractIssuePdf;
 try {cvExtractIssuePdf=async()=>({...cvIssueClaims(),studentId:'OCR uncertain value',institution:institution.name,_evidence:{uncertainFields:['studentId']}});const uncertain=await cvCheckIssuePdf(institution);ok('Uncertain OCR is labelled for review rather than an automatic mismatch',uncertain.institutionReviewedCount===1&&input('cvIssuePdfStatus').textContent.includes('Matriculation number: review required'));}finally{cvExtractIssuePdf=originalExtract;}
 await file('partial');await cvCheckIssuePdf(institution);input('cvIssueReviewed').checked=true;
 input('stuYear').value='2025';input('stuYear').dispatchEvent(new Event('input'));ok('Editing academic details clears prior manual review',!input('cvIssueReviewed').checked);fill();await cvCheckIssuePdf(institution);input('cvIssueReviewed').checked=true;
 const previousFile=input('certPdf').files[0];await file('partial');input('certPdf').dispatchEvent(new Event('input'));ok('Selecting another PDF clears prior manual review',previousFile!==input('certPdf').files[0]&&!input('cvIssueReviewed').checked);
 await cvCheckIssuePdf(institution);
 await cvStartCorrection(hash(40));await file('partial');await cvCheckIssuePdf(institution);
 input('revokeHash').value='';input('cvIssueReviewed').checked=false;const writesBeforeRevoke=writes;
 await cvCorrectionRevoke();ok('Correction cannot prepare revocation before missing-field review is confirmed',input('revokeHash').value===''&&writes===writesBeforeRevoke);
 input('cvIssueReviewed').checked=true;await cvCorrectionRevoke();ok('Reviewed partial PDF can prepare the original revocation without submitting a transaction',input('revokeHash').value===hash(40)&&writes===writesBeforeRevoke);
 document.querySelector('[data-inst-tab=issue]').click();input('cvIssueReviewed').checked=false;
 // An unavailable OCR engine cannot remove an already recognised contradiction.
 const previousTesseract=window.Tesseract;
 try {window.Tesseract={...previousTesseract,createWorker:async()=>{throw Error('Synthetic OCR unavailable');}};await file('partial-conflict');let failed=false;try{await cvCheckIssuePdf(institution);}catch{failed=true;}ok('OCR failure retains an explicit text-layer contradiction',failed&&input('cvIssuePdfStatus').textContent.includes('Graduation year: mismatch'));}finally{window.Tesseract=previousTesseract;}
 await file('invalid');input('cvIssueReviewed').checked=true;let invalid=false;try{await cvCheckIssuePdf(institution,{requireReview:true});}catch{invalid=true;}ok('An invalid PDF cannot proceed by manual review',invalid&&!input('cvIssueReviewed').checked);
 await file('partial');await cvCheckIssuePdf(institution);
 // The classification is not printed on this PDF: change its institutional
 // value without changing the selected file or its SHA-256, then reissue.
 const unchangedFile=input('certPdf').files[0],unchangedHash=await sha256Pdf(unchangedFile),writesBeforeMetadataCorrection=writes;
 input('stuClass').value='Second Class Upper';input('stuClass').dispatchEvent(new Event('input'));await cvCheckIssuePdf(institution);input('cvIssueReviewed').checked=true;preflightMode='same-document';
 await cvIssueV22();ok('Same-PDF classification correction submits a linked replacement with unchanged document hash',writes===writesBeforeMetadataCorrection+1&&txArgs[3]===unchangedHash&&txArgs[4]===hash(40)&&saved.at(-1).degreeClass==='Second Class Upper');
 await cvStartCorrection(hash(40));await file('partial');input('stuClass').value='Second Class Upper';await cvCheckIssuePdf(institution);
 // Fee regression: ensure the real issue handler supplies EIP-1559 caps,
 // stops before upload when fees are unavailable, and never retries a send.
 ok('Issuance and gas estimation explicitly include buffered EIP-1559 fees',txArgs[5].maxPriorityFeePerGas===30000000000n&&txArgs[5].maxFeePerGas>=30200000000n&&estimateArgs[5].maxPriorityFeePerGas===30000000000n);
 const beforeFeeFailure={uploads,writes};feeFailure=true;input('cvIssueReviewed').checked=true;await cvIssueV22();ok('Unavailable fee estimate stops before another encrypted upload or transaction',uploads===beforeFeeFailure.uploads&&writes===beforeFeeFailure.writes&&input('issueSt').textContent.includes('fee estimate unavailable'));feeFailure=false;
 const beforeUnderpriced={writes,fees:feeReadCount};underpriced=true;input('cvIssueReviewed').checked=true;await cvIssueV22();ok('Observed underpriced RPC error produces a concise message and exactly one send attempt',writes===beforeUnderpriced.writes+1&&feeReadCount-beforeUnderpriced.fees===2&&input('issueSt').textContent.includes('gas tip was too low')&&!input('issueSt').textContent.includes('payload=')&&input('issueSt').textContent.length<240);
 ok('Transaction error no longer widens the document',document.documentElement.scrollWidth<=document.documentElement.clientWidth);underpriced=false;
 // Chain status and replacement relationship are separate history facts.
 const replaced={...r,certificateId:hash(51),replacementId:hash(52),replacementVerified:true,logicalId:hash(60),status:'Revoked'};
 const ordinary={...r,certificateId:hash(53),status:'Revoked'};
 const active={...r,certificateId:hash(52),status:'Valid',supersedes:hash(51)};
 cvRenderUnified([active,replaced,ordinary],[],true,async()=>{});
 const filter=input('histContent').querySelector('select[aria-label="Certificate status"]');
 ok('History offers Replaced (revoked) instead of the unreachable Superseded verdict',Array.from(filter.options).some(o=>o.value==='Replaced (revoked)')&&!Array.from(filter.options).some(o=>o.value==='Superseded'));
 filter.value='Replaced (revoked)';filter.dispatchEvent(new Event('change'));
 ok('Replacement filter shows only verified revoked predecessors and preserves their Revoked status',input('histContent').textContent.includes('1 of 3 records')&&input('histContent').textContent.includes('Revoked')&&input('histContent').querySelector('tbody').children.length===1);
 const latestLink=input('histContent').querySelector('tbody a');ok('Filtered predecessor links to its latest replacement',latestLink&&latestLink.href.includes(encodeURIComponent(hash(52)))&&latestLink.textContent.includes('view latest'));
 ok('Replaced predecessor no longer offers another Correct/reissue action',!input('histContent').querySelector('tbody').textContent.includes('Correct/reissue'));
 filter.value='Revoked';filter.dispatchEvent(new Event('change'));ok('Revoked filter includes replaced and ordinary revoked records',input('histContent').textContent.includes('2 of 3 records'));
 filter.value='Valid';filter.dispatchEvent(new Event('change'));ok('Valid replacement is separate and links back to its predecessor',input('histContent').textContent.includes('1 of 3 records')&&input('histContent').querySelector('tbody a').textContent==='Replaces earlier record');
 filter.value='Replaced (revoked)';filter.dispatchEvent(new Event('change'));
 document.querySelector('[data-inst-tab=history]').click();
 // Preserve the reviewable correction screen for the output screenshot.
 return results;
}
window.runIssuanceBrowserChecks=run;
`;
async function main(){
 new (require('node:vm').Script)(bootstrap);new (require('node:vm').Script)(tests);
 const out=path.join(root,'evaluation-results','issuance-browser-'+Date.now());fs.mkdirSync(out,{recursive:true});
 const server=http.createServer((req,res)=>{
  let pathname=new URL(req.url,'http://localhost').pathname,bytes,type='text/javascript';
  if(pathname==='/'){type='text/html';bytes='<meta charset=utf-8><title>CertiVerf isolated correction preview</title><link rel=stylesheet href=/styles.css><script src=/ocr-assets/ethers.js></script><script src=/issuance-policy.js></script><script src=/bootstrap></script><script src=/functions></script><script src=/issuance-ui.js></script><script src=/tests></script>';}
  else if(pathname==='/bootstrap')bytes=bootstrap;else if(pathname==='/functions')bytes=functions;else if(pathname==='/tests')bytes=tests;
  else if(pathname==='/index-source'){type='text/plain';bytes=fs.readFileSync(path.join(root,'index.html'));}
  else if(['/issuance-policy.js','/issuance-ui.js','/styles.css'].includes(pathname)){type=pathname.endsWith('.css')?'text/css':type;bytes=fs.readFileSync(path.join(root,pathname.slice(1)));if(pathname==='/issuance-ui.js')bytes=bytes.toString().replace(/if \(document.readyState === 'loading'\)[^\n]+/, '');}
  else if(pathname.startsWith('/ocr-assets/')){const key=pathname.slice(12);if(assets[key]){bytes=fs.readFileSync(path.join(root,'node_modules',assets[key]));if(key.endsWith('.wasm'))type='application/wasm';if(key.endsWith('.gz'))type='application/gzip';}else if(/^standard_fonts\/[\w.-]+\.(pfb|ttf)$/.test(key))bytes=fs.readFileSync(path.join(root,'node_modules/pdfjs-dist',key));}
  else if(/^\/fixture\/(partial|partial-conflict|blank|invalid)\.pdf$/.test(pathname)){type='application/pdf';bytes=extraFixtures[path.basename(pathname,'.pdf')];}
  else if(/^\/fixture\/(original|name|programme|classification|year|institution|scan)\.pdf$/.test(pathname)){type='application/pdf';bytes=fs.readFileSync(path.join(root,'evaluation/f3-dataset/samples/UNILAG/UNILAG-TEST-2026-0001',path.basename(pathname)));}
  if(bytes===undefined){res.writeHead(404);res.end();return;}res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(bytes);
 });await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const profile=path.join(out,'browser-profile'),exe='C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
 const browserLog=fs.openSync(path.join(out,'browser.log'),'w');
 const browser=spawn(exe,['--headless=new','--disable-gpu','--in-process-gpu','--disable-gpu-sandbox','--no-first-run','--no-default-browser-check','--disable-background-networking','--remote-debugging-port=0','--user-data-dir='+profile,'--window-size=1200,1200','about:blank'],{windowsHide:true,stdio:['ignore',browserLog,browserLog]});
 let socket;
 const timeout=setTimeout(()=>{console.error('Browser evaluation timed out; see isolated browser log.');if(socket)socket.close();browser.kill();server.closeAllConnections();server.close();process.exitCode=1;},180000);
 try {
  const portFile=path.join(profile,'DevToolsActivePort');let port;
  for(let i=0;i<200;i++){
   try{const candidate=fs.readFileSync(portFile,'utf8').split('\n')[0];if(/^\d+$/.test(candidate)){port=candidate;break;}}
   catch(e){if(!['ENOENT','EBUSY','EACCES'].includes(e.code))throw e;}
   await new Promise(r=>setTimeout(r,100));
  }
  if(!port)throw Error('Isolated browser debugging port was not ready');
  const target=await(await fetch('http://127.0.0.1:'+port+'/json/new?about:blank',{method:'PUT'})).json();
  console.log('Local browser started; connecting to isolated test page.');
  socket=new WebSocket(target.webSocketDebuggerUrl);await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
  let id=0;const waiting=new Map();socket.onclose=()=>{for(const p of waiting.values())p.reject(Error('Isolated browser closed; see browser.log'));waiting.clear();};socket.onmessage=e=>{const data=JSON.parse(e.data);if(data.method==='Runtime.exceptionThrown')fs.appendFileSync(path.join(out,'script-errors.jsonl'),JSON.stringify(data.params)+'\n');if(data.id&&waiting.has(data.id)){const {resolve,reject}=waiting.get(data.id);waiting.delete(data.id);data.error?reject(Error(data.error.message)):resolve(data.result);}};
  const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;waiting.set(n,{resolve,reject});socket.send(JSON.stringify({id:n,method,params}));});
  await call('Runtime.enable');await call('Page.enable');await call('Page.navigate',{url:'http://127.0.0.1:'+server.address().port+'/'});
  for(let i=0;i<200;i++){const r=await call('Runtime.evaluate',{expression:'typeof window.runIssuanceBrowserChecks',returnByValue:true});if(r.result.value==='function')break;await new Promise(r=>setTimeout(r,100));}
  const result=await call('Runtime.evaluate',{expression:'window.runIssuanceBrowserChecks()',awaitPromise:true,returnByValue:true});
  fs.writeFileSync(path.join(out,'browser-result.json'),JSON.stringify(result,null,2));
  if(result.exceptionDetails)throw Error(result.exceptionDetails.exception?.description||result.exceptionDetails.text);
  const screenshot=await call('Page.captureScreenshot',{format:'png',captureBeyondViewport:true});fs.writeFileSync(path.join(out,'correction-preview.png'),Buffer.from(screenshot.data,'base64'));
  console.log(JSON.stringify({passed:result.result.value.length,evidence:out,screenshot:path.join(out,'correction-preview.png'),scope:'real headless Chromium/PDF.js/OCR; simulated wallet, upload, chain and register'}));
 } finally {clearTimeout(timeout);if(socket)socket.close();browser.kill();server.closeAllConnections();await new Promise(resolve=>server.close(resolve));fs.closeSync(browserLog);}
}
main().catch(e=>{console.error(e);process.exitCode=1;});
