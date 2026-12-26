'use strict';
const Client=require('./node').Client,settings=require('./settings'),net=require('net');
const rpc=new Client(settings.wallet);
const call=(m)=>new Promise((resolve,reject)=>rpc.cmd(m,(e,v)=>e?reject(e):resolve(v)));
let cached,expires=0,pending;
function endpoint(addr){
 const m=/^(\d+\.\d+\.\d+\.\d+):(\d+)$/.exec(addr||'');
 if(!m||net.isIP(m[1])!==4||+m[2]>65535)return 'Address hidden';
 const [a,b]=m[1].split('.').map(Number);
 if(a===0||a===10||a===127||a>=224||(a===169&&b===254)||(a===172&&b>=16&&b<=31)||(a===192&&b===168)||(a===100&&b>=64&&b<=127)||(a===198&&(b===18||b===19)))return 'Private / tunnel address hidden';
 return m[0];
}
module.exports=async(req,res)=>{
 res.set('Cache-Control','no-store');
 try{
  if(!cached||Date.now()>expires){
   if(!pending)pending=Promise.all([call('getpeerinfo'),call('getblockchaininfo')]).then(([peers,chain])=>{
    cached={checkedAt:new Date().toISOString(),height:chain.blocks,peers:peers.map(p=>({id:p.id,endpoint:endpoint(p.addr),direction:p.inbound?'Inbound':'Outbound',software:String(p.subver||'').slice(0,100),protocol:p.version,headers:p.synced_headers,blocks:p.synced_blocks,pingMs:Number.isFinite(p.pingtime)?Math.round(p.pingtime*1000):null,connectedSince:p.conntime}))};expires=Date.now()+10000;
   }).finally(()=>pending=null);
   await pending;
  }
  res.json(cached);
 }catch(e){res.status(503).json({error:'Peer data temporarily unavailable'});}
};
