'use strict';
const links={
  "windows": "https://github.com/amberhollow-ops/machinecoin-macos-wallet/releases/download/v0.17.1-windows-x64-preview.6/Machinecoin-Midnight-0.17.1-preview.6-Windows-x64-Setup.exe",
  "android": "https://github.com/amberhollow-ops/machinecoin-android-wallet/releases/download/v0.3.0-alpha/Machinecoin-Android-arm64-experimental.apk",
  "linux": "https://github.com/amberhollow-ops/machinecoin-macos-wallet/releases/download/v0.17.1-linux-amd64-preview.2/Machinecoin-Wallet-0.17.1-preview.2-ubuntu26.04-amd64.deb",
  "macos": "https://github.com/amberhollow-ops/machinecoin-macos-wallet/releases/download/v0.17.1-macos-arm64-preview.1/Machinecoin-Wallet-0.17.1-preview.1-macos-arm64.dmg"
};
module.exports=(req,res)=>{const url=Object.prototype.hasOwnProperty.call(links,req.params.platform)?links[req.params.platform]:null;if(!url)return res.sendStatus(404);res.set('Cache-Control','no-store');return res.redirect(302,url);};
