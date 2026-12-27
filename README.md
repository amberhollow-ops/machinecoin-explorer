# Machinecoin Block Explorer

A community explorer for Machinecoin (MAC), adapted from [eIquidus 1.103.0](https://github.com/team-exor/eiquidus/tree/c87cb904a88c4ea64cbe7d25e56ad2b608ebdd65). This snapshot follows the Ubuntu deployment observed on 26 December 2026.

| Page | What it shows |
| --- | --- |
| `/` | Network overview and links to community wallet releases |
| `/explorer` | Blocks, transactions, addresses, search and index progress |
| `/blocks` | Latest 25 indexed blocks with sizes and hashes |
| `/block/latest` | Redirect to the live node tip |
| `/peers` | Connections seen by the configured node |
| `/masternode-monitor` | Masternode records and recent chain payments |
| `/masternode` | Community guide, including an archived registration method |
| `/blockchain` | Availability of optional blockchain downloads |

The explorer shows five indexed blocks above the transaction table and checks for updates every 30 seconds while visible. Each height appears once in Latest Blocks. Block times are UTC. Tx counts include coinbase and protocol transactions, including transactions without indexed outputs. For a single positive coinbase output the table shows its value in MAC. For ambiguous payouts it links to the coinbase transaction.

Network View filters connections by direction. Country labels are optional. No database or relay configuration is distributed. An optional `lib/peer-country.bin` uses sorted 10-byte records (first and last IPv4 as big-endian unsigned integers followed by a two-letter ASCII country code).

Peer counts describe one node's connections. They cannot establish the number of miners or agreement with an exchange. Historical masternode records can persist after a node goes offline. Check registration rules against the running Core version.

## Run locally

The reference deployment uses Ubuntu x86-64, Node.js 24.22.1, MongoDB 8.0.34 and a separate wallet-disabled Machinecoin Core node. See [Linux setup and systemd examples](LINUX-DEPLOYMENT.md) for service management.

1. Sync a dedicated Machinecoin Core node with transaction indexing enabled. Bind authenticated RPC to loopback on port 40442.
2. Run authenticated MongoDB on loopback port 27027. Create a user with readWrite access in the machinecoin_explorer database.
3. From the repository root, create a private settings file once.

```sh
umask 077
cp -n settings.machinecoin.example.json settings.json
```

4. Edit settings.json. Match both service accounts, replace every REPLACE_WITH value with an independent secret and keep the file private.
5. Run `npm ci`, then `npm start`. Open [the explorer](http://127.0.0.1:3001/explorer).
6. In another terminal run `npm run sync-blocks`. Repeat after new blocks arrive or use the systemd timer. Avoid overlapping indexers.

Normal updates stop if the indexed tip is ahead of Core or its block hash disagrees with Core. Back up the database and compare chain hashes before investigating a mismatch. The guard does not automatically repair forks.

## Scope and checks

The running Linux deployment served the explorer, status, peers and masternode routes. The portable copy was checked separately using local HTTP tests and the explorer unit tests. A full initial sync on a fresh machine remains untested. The older October test run had two failures in external market integrations. Market pages are disabled in the example.

Wallet binaries, database dumps, chain files, private statistics, tunnels, credentials and host-specific administration are excluded. Review external releases independently. See [upstream documentation](README.upstream.md) and [license](LICENSE). This is an unofficial community adaptation.
