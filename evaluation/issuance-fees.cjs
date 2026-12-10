'use strict';
// Actual frontend fee/error helpers with isolated RPC responses. Never reads .env.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const {ethers}=require('ethers');
const root=path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'issuance-ui.js'),'utf8');
const nodes={issueSt:{className:'',textContent:''}};
const context={ethers,document:{readyState:'loading',addEventListener(){},getElementById:id=>nodes[id]}};vm.createContext(context);vm.runInContext(source,context);
const gwei=n=>ethers.parseUnits(String(n),'gwei'),checks=[];
const reader=(fee,base)=>({getFeeData:async()=>fee,getBlock:async tag=>{assert.equal(tag,'latest');return {baseFeePerGas:base};}});
async function check(name,run){await run();checks.push({name,status:'passed'});}
async function main(){
 await check('1.5 gwei wallet/default tip is raised above observed 25 gwei node minimum',async()=>{const fees=await context.cvAmoyFeeOverrides(reader({maxPriorityFeePerGas:gwei(1.5),maxFeePerGas:gwei(2),gasPrice:gwei(2)},1n));assert.equal(fees.maxPriorityFeePerGas,gwei(30));assert.ok(fees.maxFeePerGas>=gwei(30)+2n);});
 await check('Higher RPC priority recommendation is respected with 20 percent headroom',async()=>{const fees=await context.cvAmoyFeeOverrides(reader({maxPriorityFeePerGas:gwei(80),maxFeePerGas:gwei(100),gasPrice:gwei(100)},gwei(20)));assert.equal(fees.maxPriorityFeePerGas,gwei(96));assert.ok(fees.maxFeePerGas>=gwei(136));});
 await check('Base fee spike produces a sufficient EIP-1559 maximum cap',async()=>{const fees=await context.cvAmoyFeeOverrides(reader({maxPriorityFeePerGas:gwei(2),maxFeePerGas:gwei(10),gasPrice:gwei(12)},gwei(100)));assert.equal(fees.maxFeePerGas,gwei(230));});
 await check('Higher total RPC fee recommendation is retained',async()=>{const fees=await context.cvAmoyFeeOverrides(reader({maxPriorityFeePerGas:gwei(25),maxFeePerGas:gwei(400),gasPrice:gwei(100)},gwei(1)));assert.equal(fees.maxFeePerGas,gwei(400));});
 await check('Unavailable optional priority/gas-price fields retain safe minimum and zero base fee support',async()=>{const fees=await context.cvAmoyFeeOverrides(reader({maxPriorityFeePerGas:null,maxFeePerGas:null,gasPrice:null},0n));assert.equal(fees.maxPriorityFeePerGas,gwei(30));assert.equal(fees.maxFeePerGas,gwei(30));});
 await check('Missing base fee refuses to guess a transaction cap',async()=>{await assert.rejects(context.cvAmoyFeeOverrides(reader({},undefined)),/base fee unavailable/);});
 await check('Real ethers signer preserves both fee caps in eth_sendTransaction payload',async()=>{
  const address='0x'+'1'.repeat(40),to='0x'+'2'.repeat(40);let sent,attempts=0;
  const ethereum={request:async({method,params})=>{
   if(method==='eth_chainId')return '0x13882';if(method==='eth_accounts')return[address];
   if(method==='eth_sendTransaction'){attempts++;sent=params[0];return '0x'+'3'.repeat(64);}throw Error('Unexpected synthetic method '+method);
  }};
  const provider=new ethers.BrowserProvider(ethereum,80002);
  try {const signer=await provider.getSigner(address),fees=await context.cvAmoyFeeOverrides(reader({maxPriorityFeePerGas:gwei(1.5)},1n));
   await signer.sendUncheckedTransaction({to,data:'0x12345678',gasLimit:100000n,...fees});
   assert.equal(attempts,1);assert.equal(BigInt(sent.maxPriorityFeePerGas),gwei(30));assert.ok(BigInt(sent.maxFeePerGas)>=gwei(30));assert.equal(BigInt(sent.gas),100000n);
  }finally{provider.destroy();}
 });
 await check('RPC failure returns a bounded message without provider credentials',async()=>{await assert.rejects(context.cvAmoyFeeOverrides({getFeeData:async()=>{throw Error('synthetic-private-provider-value');},getBlock:async()=>({baseFeePerGas:1n})}),e=>/fee estimate unavailable/.test(e.message)&&!e.message.includes('synthetic-private'));});
 await check('Nested user-observed underpriced error is concise and omits transaction payload',async()=>{const e={code:'UNKNOWN_ERROR',shortMessage:'could not coalesce error',error:{code:-32603,message:'RPC 0x13882 Custom eth_sendRawTransaction: transaction gas price below minimum: gas tip cap 1500000000, minimum needed 25000000000'},message:'could not coalesce error payload='+('0x1234'.repeat(2000))};const text=context.cvIssuanceErrorMessage(e);assert.match(text,/gas tip was too low/);assert.ok(text.length<240);assert.ok(!text.includes('payload')&&!text.includes('0x1234'));});
 await check('User rejection, insufficient funds and pending-nonce cases stay distinct',async()=>{assert.match(context.cvIssuanceErrorMessage({code:'ACTION_REJECTED'}),/declined/);assert.match(context.cvIssuanceErrorMessage({code:'INSUFFICIENT_FUNDS'}),/insufficient testnet gas/);assert.match(context.cvIssuanceErrorMessage({message:'replacement transaction underpriced'}),/pending transaction/);});
 await check('Error display uses plain text and never inserts RPC-derived HTML',async()=>{context.cvShowIssueError('<img src=x onerror=alert(1)>');assert.equal(nodes.issueSt.textContent,'✗ <img src=x onerror=alert(1)>');assert.equal(nodes.issueSt.innerHTML,undefined);});
 const output=path.join(root,'evaluation-results','issuance-fees-'+Date.now());fs.mkdirSync(output,{recursive:true});fs.writeFileSync(path.join(output,'checks.json'),JSON.stringify(checks,null,2));console.log(JSON.stringify({passed:checks.length,evidence:output}));
}
main().catch(e=>{console.error(e);process.exitCode=1;});
