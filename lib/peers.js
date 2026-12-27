'use strict';
const Client=require('./node').Client, settings=require('./settings');
const net=require('node:net'), ipaddr=require('ipaddr.js');
const rpc=new Client(settings.wallet);
const call=m=>new Promise((resolve,reject)=>rpc.cmd(m,(e,v)=>e?reject(e):resolve(v)));
let cached,expires=0,pending,db;
try { db=require('node:fs').readFileSync(__dirname+'/peer-country.bin'); } catch {}
function country(ip){
  const n=ip.split('.').reduce((x,y)=>x*256+Number(y),0);
  let lo=0, hi=db?Math.floor(db.length/10)-1:-1;
  while(lo<=hi){
    const mid=(lo+hi)>>1, pos=mid*10;
    if(n<db.readUInt32BE(pos))hi=mid-1;
    else if(n>db.readUInt32BE(pos+4))lo=mid+1;
    else return db.toString('ascii',pos+8,pos+10);
  }
  return null;
}
function identify(p){
  const endpoint=p.addr;
  const match=/^([0-9.]+):(\d{1,5})$/.exec(endpoint);
  if(!match || !net.isIPv4(match[1]) || +match[2]<1 || +match[2]>65535 ||
     ipaddr.parse(match[1]).range()!=='unicast' || /^198\.(18|19)\./.test(match[1]))
    return {endpoint:'Address unavailable',country:null,source:'unknown'};
  return {endpoint,country:country(match[1]),source:'direct'};
}
async function snapshot(){
  const [peers,chain]=await Promise.all([call('getpeerinfo'),call('getblockchaininfo')]);
  return {checkedAt:new Date().toISOString(),height:chain.blocks,peers:peers.map(p=>({
    id:p.id,...identify(p),direction:p.inbound?'Inbound':'Outbound',
    connecting:!(p.version>0),software:String(p.subver||'').slice(0,100),protocol:p.version,
    headers:p.synced_headers,blocks:p.synced_blocks,
    pingMs:Number.isFinite(p.pingtime)?Math.round(p.pingtime*1000):null,connectedSince:p.conntime
  }))};
}
module.exports=async(req,res)=>{
  res.set('Cache-Control','no-store');
  try{
    if(!cached||Date.now()>expires){
      if(!pending)pending=snapshot().then(data=>{cached=data;expires=Date.now()+10000;}).finally(()=>{pending=null;});
      await pending;
    }
    res.json(cached);
  }catch(e){res.status(503).json({error:'Peer data temporarily unavailable'});}
};
