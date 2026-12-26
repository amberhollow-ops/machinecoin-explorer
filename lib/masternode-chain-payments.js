'use strict';
// Read-only, bounded active-chain verification; no masternode vote-cache changes.
module.exports = function createScanner(call, limit = 200) {
  let retained = new Map();
  return async function scan(chain) {
    const from = Math.max(0, chain.blocks - limit + 1);
    const next = new Map();
    const previous = [...retained.keys()].sort((a,b)=>b-a)[0];
    if (previous !== undefined && previous <= chain.blocks &&
        await call('getblockhash', previous) === retained.get(previous).hash) {
      for (const [height, block] of retained) if (height >= from && height <= chain.blocks) next.set(height, block);
    }
    const missing = [];
    for (let h=from;h<=chain.blocks;h++) if (!next.has(h)) missing.push(h);
    let cursor=0;
    await Promise.all(Array.from({length:Math.min(4,missing.length)},async()=>{
      while(cursor<missing.length) {
        const height=missing[cursor++];
        const hash=await call('getblockhash',height);
        const block=await call('getblock',hash,2);
        if(block.hash!==hash || block.height!==height || !block.tx?.[0]?.vin?.[0]?.coinbase) throw Error('Unexpected block');
        const coinbase=block.tx[0];
        const reward=Math.floor(coinbase.vout.reduce((sum,v)=>sum+Math.round(v.value*1e8),0)/2);
        const outputs=coinbase.vout.filter(v=>reward>0 && Math.round(v.value*1e8)===reward).map(v=>({
          addresses:v.scriptPubKey.addresses || (v.scriptPubKey.address?[v.scriptPubKey.address]:[]),amount:v.value
        }));
        next.set(height,{hash,previous:block.previousblockhash,time:block.time,txid:coinbase.txid,outputs});
      }
    }));
    for(let h=from+1;h<=chain.blocks;h++) if(next.get(h).previous!==next.get(h-1).hash) throw Error('Chain changed during scan');
    if(next.get(chain.blocks).hash!==chain.bestblockhash || await call('getblockhash',chain.blocks)!==chain.bestblockhash) throw Error('Chain changed during scan');
    retained=next;
    const payments=new Map();
    for(let height=from;height<=chain.blocks;height++) {
      const block=next.get(height);
      for(const output of block.outputs) for(const address of output.addresses) payments.set(address,{
        block:height,blockhash:block.hash,time:block.time,txid:block.txid,amount:output.amount,confirmations:chain.blocks-height+1
      });
    }
    return {from,to:chain.blocks,payments};
  };
};
