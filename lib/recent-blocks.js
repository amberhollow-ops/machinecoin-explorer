'use strict';

// Walk one active branch from the indexed tip, independently of transaction pagination.
function createReader(call, indexedHeight) {
  let cache = new Map(), pending;
  async function load() {
    const top = await indexedHeight();
    if (!Number.isSafeInteger(top) || top < 0) throw Error('Index not ready');
    const tip = await call('getblockhash', top);
    const next = new Map();
    let hash = tip;
    for (let height = top; height >= 0 && next.size < 25; height--) {
      if (!/^[a-f0-9]{64}$/.test(hash) || next.has(hash)) throw Error('Invalid branch');
      let row = cache.get(hash);
      if (!row) {
        const b = await call('getblock', hash, 2);
        const tx = b.tx?.[0];
        if (b.height !== height || b.hash !== hash || !(b.confirmations > 0) ||
            !tx?.vin?.[0]?.coinbase || !Number.isFinite(b.difficulty)) throw Error('Unexpected block');
        const payouts = tx.vout.filter(out => out.value > 0);
        // A split coinbase can include a masternode payment. Never credit the entire sum to a miner.
        row = {height, hash, previous: b.previousblockhash, size: b.size, count: b.tx.length,
          time: new Date(b.time * 1000).toISOString().slice(0, 19).replace('T', ' '),
          difficulty: Number(b.difficulty.toPrecision(6)).toString(),
          reward: payouts.length === 1 ? payouts[0].value.toFixed(8).replace(/0+$/, '').replace(/\.$/, '') : null,
          coinbase: tx.txid};
      }
      if (row.height !== height) throw Error('Inconsistent height');
      next.set(hash, row);
      hash = row.previous;
    }
    if (await call('getblockhash', top) !== tip) throw Error('Chain changed');
    cache = next;
    return Array.from(next.values());
  }
  return () => {
    if (!pending) pending = load().finally(() => { pending = null; });
    return pending;
  };
}

let read;
module.exports = function recentBlocks() {
  if (!read) {
    const settings = require('./settings');
    const Stats = require('../models/stats');
    const rpc = new (require('./node').Client)(settings.wallet);
    const call = (method, ...args) => new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('RPC timeout')), 5000);
      rpc.cmd(method, ...args, (err, result) => {
        clearTimeout(timer);
        if (err) reject(err);
        else resolve(result);
      });
    });
    read = createReader(call, async () =>
      (await Stats.findOne({coin: settings.coin.name}).select('last').lean())?.last);
  }
  return read();
};
module.exports.createReader = createReader;
