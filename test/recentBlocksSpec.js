'use strict';

const {createReader} = require('../lib/recent-blocks');
const pug = require('pug');
const hash = n => n.toString(16).padStart(64, '0');

describe('Latest Blocks', () => {
  let tip, calls, rpc, read;
  beforeEach(() => {
    tip = hash(30);
    calls = 0;
    rpc = async (method, id) => {
      if (method === 'getblockhash') return tip;
      calls++;
      const height = Math.min(30, parseInt(id, 16));
      const vout = [{value: 1.25}, {value: height === 29 ? 1 : 0}];
      return {height, hash: id, previousblockhash: hash(height - 1), time: 1,
        difficulty: 0.000123, confirmations: 1, size: 800,
        tx: [{txid: hash(40), vin: [{coinbase: '01'}], vout}, {}, {vout: []}]};
    };
    read = createReader(rpc, () => 30);
  });

  it('renders unique heights and counts all transactions, including those without outputs', async () => {
    const blocks = await read();
    expect(blocks[0].count).toBe(3);
    expect(blocks[0].reward).toBe('1.25');
    expect(blocks[1].reward).toBeNull();
    for (const limit of [5, 25]) {
      const html = pug.renderFile(__dirname + '/../views/block-list.pug', {blocks, limit});
      const rows = [...html.matchAll(/data-height="(\d+)"/g)].map(m => Number(m[1]));
      expect(rows).toEqual(Array.from({length: limit}, (_, i) => 30 - i));
      expect(html).toContain('View payout');
      expect(html).toContain('1970-01-01T00:00:01Z');
    }
  });

  it('shares concurrent reads and replaces a tip at the same height', async () => {
    await Promise.all([read(), read()]);
    expect(calls).toBe(25);
    tip = hash(31);
    expect((await read())[0].hash).toBe(tip);
    expect(calls).toBe(26);
  });

  it('rejects a branch change during a read', async () => {
    const changing = createReader(async (...args) => {
      const result = await rpc(...args);
      tip = hash(31);
      return result;
    }, () => 30);
    await expectAsync(changing()).toBeRejectedWithError('Chain changed');
  });
});
