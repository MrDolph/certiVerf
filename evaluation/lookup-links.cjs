'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict'),acorn=require('acorn');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'scripts.js'),'utf8');
const node=acorn.parse(source,{ecmaVersion:'latest'}).body.find(n=>n.type==='FunctionDeclaration'&&n.id.name==='cvOpenRequestedLookup');assert.ok(node);
const checks=[];async function check(name,fn){await fn();checks.push({name,status:'passed'});}
function browser(saved={}){
 const storage=new Map(Object.entries(saved)),nodes={landingScreen:{style:{}},changeRoleBtn:{classList:{add(){}}},verifyHash:{value:''}};
 const state={switches:[],verifications:0,version:null};
 const c={URLSearchParams,window:{location:{search:''}},sessionStorage:{getItem:k=>storage.has(k)?storage.get(k):null,setItem:(k,v)=>storage.set(k,v),removeItem:k=>storage.delete(k)},document:{getElementById:k=>nodes[k],body:{classList:{remove(){}}}},switchTab:tab=>{state.switches.push(tab);storage.set('activeTab',tab);},cv22SelectVersion:v=>state.version=v,runVerify:async()=>{state.verifications++;}};
 vm.createContext(c);vm.runInContext(source.slice(node.start,node.end),c);return{c,state,storage,nodes};
}
async function main(){
 const hash='0x'+'1'.repeat(64);
 await check('Fresh public V2.2 link bypasses landing without creating a role preference',async()=>{const b=browser();assert.equal(await b.c.cvOpenRequestedLookup('?version=v2.2&hash='+hash),true);assert.equal(b.nodes.landingScreen.style.display,'none');assert.equal(b.state.version,'v2.2');assert.equal(b.state.verifications,1);assert.equal(b.storage.has('selectedRole'),false);assert.equal(b.storage.has('activeTab'),false);});
 await check('Institution/admin role preferences survive while the visible pane is public verification',async()=>{for(const role of ['institution','admin']){const b=browser({selectedRole:role,activeTab:role});await b.c.cvOpenRequestedLookup('?version=v2.2&hash='+hash);assert.equal(b.state.switches[0],'verify');assert.equal(b.storage.get('activeTab'),role);assert.equal(b.storage.get('selectedRole'),role);assert.equal(b.nodes.verifyHash.value,hash);}});
 await check('Legacy links retain the V1 default and normal identifier validation',async()=>{const b=browser();await b.c.cvOpenRequestedLookup('?hash='+hash);assert.equal(b.state.version,'v1');assert.equal(b.state.verifications,1);});
 await check('Normal no-hash app opening retains existing role restoration',async()=>{const b=browser({activeTab:'institution'});assert.equal(await b.c.cvOpenRequestedLookup('?version=v2.2'),false);assert.equal(b.state.switches.length,0);assert.equal(b.state.verifications,0);assert.equal(b.storage.get('activeTab'),'institution');});
 const out=path.join(root,'evaluation-results','lookup-links-'+Date.now());fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,'checks.json'),JSON.stringify(checks,null,2));console.log(JSON.stringify({passed:checks.length,evidence:out}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
