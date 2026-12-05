'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(require('node:path').join(__dirname,'..','nuc-v22.js'),'utf8');
const block=source.slice(source.indexOf('let cvUnifiedAuth'),source.indexOf('async function cv22InstitutionRefresh'));
const nodes={};
const context={userAddress:'synthetic-wallet',cvIssueVersionChanged(){},document:{getElementById(id){return nodes[id]??={style:{},value:id.endsWith('Version')?'v2.2':'',options:[{value:'v2.2'},{value:'v1'}],textContent:''};}}};
vm.createContext(context);vm.runInContext(source.slice(source.indexOf('const CV22_GOV_STATUS'),source.indexOf('let cv22ReadProvider;'))+block,context);
function render(overrides){context.state={wallet:context.userAddress,known:true,admin:false,legacy:false,id:0n,current:false,active:false,status:0,restricted:false,...overrides};vm.runInContext('cvUnifiedAuth=state;cvUnifiedRender(state)',context);}
const checks=[];
function check(name,run){run();checks.push(name);}
function hidden(id){assert.equal(nodes[id].style.display,'none');}
check('Authority with legacy institution metadata shows authority identity and no institution actions',()=>{
 render({admin:true,legacy:true,legacyData:['Synthetic University','SYN','https://example.invalid']});
 assert.equal(nodes.walletRole.textContent,'NUC Admin');assert.equal(nodes.instStatDesc.textContent,'NUC authority wallet');
 assert.ok(nodes.instStatBody.textContent.includes('NUC authority wallet'));assert.ok(!nodes.instStatBody.textContent.includes('Synthetic University'));
 for(const id of ['issueCard','revokeCard','histCard','cv22InstitutionRequest'])hidden(id);
 for(const id of ['cv22ReqName','cv22ReqAcronym','cv22ReqWebsite'])assert.equal(context.document.getElementById(id).value,'');
 for(const id of ['issueVersion','revokeVersion'])assert.ok(nodes[id].options.every(o=>o.disabled));
});
check('Authority with V2.2 association cannot appear approved as an institution',()=>{
 render({admin:true,active:true,current:true,id:1n,status:1,inst:{name:'Synthetic University',acronym:'SYN'}});
 assert.equal(nodes.instStatBadge.className,'badge b-gray');assert.equal(nodes.instTitle.textContent,'Institution Portal');assert.equal(nodes.instStatDesc.textContent,'NUC authority wallet');hidden('issueCard');
});
check('Switching to active V2.2-only institution restores name and permitted controls',()=>{
 render({id:9n,current:true,active:true,status:1,inst:{name:'Synthetic Institute',acronym:'SI'}});
 assert.equal(nodes.instStatBody.textContent,'Synthetic Institute (SI)');assert.equal(nodes.walletRole.textContent,'SI');assert.equal(nodes.issueCard.style.display,'block');assert.equal(nodes.histCard.style.display,'block');hidden('cv22InstitutionRequest');
 assert.equal(nodes.issueVersion.options.find(o=>o.value==='v2.2').disabled,false);assert.equal(nodes.issueVersion.options.find(o=>o.value==='v1').disabled,true);
});
check('Legacy institution retains V1 recognition and registration prefill',()=>{
 render({legacy:true,legacyData:['Synthetic Legacy','SL','https://example.invalid']});
 assert.equal(nodes.instStatBody.textContent,'Synthetic Legacy (SL)');assert.equal(nodes.issueVersion.options.find(o=>o.value==='v1').disabled,false);assert.equal(nodes.cv22ReqName.value,'Synthetic Legacy');
});
check('Unknown wallet remains unable to issue',()=>{render({known:false,restricted:true});hidden('issueCard');hidden('revokeCard');hidden('cv22InstitutionRequest');assert.equal(nodes.walletRole.textContent,'Status unavailable');});
console.log(JSON.stringify({passed:checks.length,checks,scope:'Actual renderer in isolated synthetic DOM; no blockchain, database or browser access'}));
