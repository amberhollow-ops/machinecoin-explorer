'use strict';
// Only fixed, read-only calls; never accept browser-supplied RPC parameters.
const Client = require('./node').Client;
const settings = require('./settings');
const rpc = new Client(settings.wallet);
function call(method, ...args) {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('RPC timeout')), 8000);
    rpc.cmd(method, ...args, (error, value) => {
      clearTimeout(timer);
      error ? reject(error) : resolve(value);
    });
  });
}
function parse(outpoint, value) {
  const p = String(value).trim().split(/\s+/);
  if (!/^[a-f0-9]{64}-\d+$/.test(outpoint) || p.length !== 8 ||
      !p.slice(3,7).every(x => /^\d+$/.test(x))) throw new Error('Unexpected masternode record');
  return {outpoint, status:p[0], protocol:Number(p[1]), address:p[2],
    lastSeen:Number(p[3]), activeSeconds:Number(p[4]), lastPaidTime:Number(p[5]),
    lastPaidBlock:Number(p[6]), endpoint:p[7]};
}
const scanPayments = require('./masternode-chain-payments')(call);
let cache, expires=0, pending;
async function snapshot() {
  if (cache && Date.now()<expires) return cache;
  if (!pending) pending = Promise.all([
    call('masternodelist','full'), call('getblockchaininfo'), call('mnsync','status')
  ]).then(async ([list,chain,sync])=>{
    const nodes = Object.entries(list).map(([key,value])=>parse(key,value));
    let paymentScan;
    try {
      const scan=await scanPayments(chain);
      for(const node of nodes) node.payment=scan.payments.get(node.address)||null;
      paymentScan={available:true,from:scan.from,to:scan.to};
    } catch (_) { paymentScan={available:false}; }
    nodes.sort((a,b)=>b.lastSeen-a.lastSeen);
    cache={checkedAt:new Date().toISOString(),height:chain.blocks,headers:chain.headers,
      initialBlockDownload:chain.initialblockdownload,synced:sync.IsSynced,
      nodes,paymentScan};
    expires=Date.now()+30000;
    return cache;
  }).finally(()=>{pending=null;});
  return pending;
}
module.exports = async function(req,res) {
  res.set('Cache-Control','no-store');
  try { res.json(await snapshot()); }
  catch (_) { res.status(503).json({error:'Masternode data is temporarily unavailable. Try again shortly.'}); }
};
module.exports.parse = parse;
