'use strict';
const fmt=n=>Number.isFinite(n)&&n>=0?n.toLocaleString('en-US'):'—';
async function refreshPeers(){
 const button=document.getElementById('refresh');button.disabled=true;
 try{
  const response=await fetch('/local/peers',{signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error();
  const data=await response.json(),rows=document.getElementById('rows');rows.replaceChildren();
  for(const p of data.peers){const tr=document.createElement('tr');
   const minutes=Math.max(0,Math.floor(Date.now()/60000-p.connectedSince/60));
   for(const text of ['Peer '+p.id+' · '+p.endpoint,p.direction,p.software+' · '+p.protocol,fmt(p.headers)+' / '+fmt(p.blocks),p.pingMs===null?'—':fmt(p.pingMs)+' ms',minutes<60?minutes+' min':Math.floor(minutes/60)+' h '+minutes%60+' min']){const td=document.createElement('td');td.textContent=text;tr.appendChild(td);}rows.appendChild(tr);
  }
  document.getElementById('peer-count').textContent=fmt(data.peers.length);
  document.getElementById('height').textContent=fmt(data.height);
  document.getElementById('inbound').textContent=fmt(data.peers.filter(p=>p.direction==='Inbound').length);
  document.getElementById('outbound').textContent=fmt(data.peers.filter(p=>p.direction==='Outbound').length);
  document.getElementById('updated').textContent='Snapshot '+new Date(data.checkedAt).toLocaleTimeString()+' · refreshes every 30s';
  document.getElementById('warning').hidden=true;document.getElementById('empty').hidden=data.peers.length!==0;
 }catch(e){document.getElementById('warning').hidden=false;document.getElementById('updated').textContent='Refresh failed · previous snapshot may be stale';}
 finally{button.disabled=false;}
}
document.getElementById('refresh').addEventListener('click',refreshPeers);refreshPeers();setInterval(refreshPeers,30000);
