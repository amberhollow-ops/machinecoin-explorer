# Linux deployment

The [user units](deploy/linux) model one local Core node, one MongoDB process, one web worker and a non-overlapping index job. Use a dedicated unprivileged user. If you already manage Core or MongoDB separately, adjust the service dependencies and skip the matching units. Never start two processes against the same data directory.

## Prepare

- Place the checkout at `~/machinecoin-explorer`. The examples expect node, npm, mongod and machinecoind in /usr/local/bin. Adjust executable paths and PATH in the units for your installation.
- Create the directories below. Configure the dedicated node in its data directory with server=1, txindex=1, disablewallet=1, rpcbind=127.0.0.1, rpcallowip=127.0.0.1, rpcport=40442 and your own RPC authentication. Protect the file with mode 600.
- Provision MongoDB authentication and an application user in the target database. The example database service starts with auth enabled and an empty directory on first use. Follow the [MongoDB first-user procedure](https://www.mongodb.com/docs/manual/core/localhost-exception/) before creating the application account. Keep administrative credentials separate.

```sh
cd ~/machinecoin-explorer
umask 077
mkdir -p ~/.config/systemd/user ~/.local/share/machinecoin-explorer-{node,db}
cp -n deploy/linux/machinecoin-explorer* ~/.config/systemd/user/
systemctl --user daemon-reload
```

After configuring Core, start the database and node, then finish creating database accounts.

```sh
systemctl --user enable --now machinecoin-explorer-db.service machinecoin-explorer-node.service
```

## Web and indexing

Prepare settings.json as described in the [README](README.md) and run `npm ci`. Wait for Core to synchronize before indexing. The web service runs prestart to build CSS and initialize database structures.

```sh
systemctl --user enable --now machinecoin-explorer.service
curl -fsS http://127.0.0.1:3001/local/status
systemctl --user enable --now machinecoin-explorer-sync.timer
systemctl --user list-timers machinecoin-explorer-sync.timer
journalctl --user -u machinecoin-explorer-sync.service -n 30
```

The timer schedules the next update one minute after the previous run ends. The first index may take considerable time. For unattended operation across logouts, configure user lingering if appropriate. Verify service state after reboot.

## Optional public access

Serve HTTPS at a reverse proxy. Forward only the web application to 127.0.0.1 port 3001 with the upstream Host header set to 127.0.0.1:3001. Configure HTTPS redirects, HSTS, access controls and rate limits at the proxy. Keep RPC and MongoDB private. Review the API before opening access. The peer page reports public peer endpoints and the monitor reports public masternode data.

The blockchain page falls back to a sync-from-peers notice unless every file referenced by views/blockchain.html exists under public/downloads/blockchain. The template describes a specific historical snapshot. Verify the archive contents, checksums, block hash, height and platform instructions before hosting it. Update the template for any different snapshot. Files under public are web accessible.
