'use strict';
const fmt=n=>Number.isFinite(n)&&n>=0?n.toLocaleString('en-US'):'—';
const regions=new Intl.DisplayNames(['en'],{type:'region'});
function identity(tr,p){
  const endpoint=tr.insertCell(),label=document.createElement('small');
  endpoint.textContent=p.endpoint;
  label.style.display='block';
  label.textContent='Peer '+p.id+({matched:' · Relay match',target:' · Relay target',direct:' · Direct'}[p.source]||'');
  endpoint.append(label);
  const country=tr.insertCell();
  country.style.whiteSpace='nowrap';
  if(!/^[A-Z]{2}$/.test(p.country)){country.textContent='—';return;}
  const flag=document.createElement('span');
  flag.className='fi fi-'+p.country.toLowerCase();
  flag.setAttribute('aria-hidden','true');
  flag.style.fontSize='16px';
  country.append(flag,'  '+regions.of(p.country));
}
let direction='', loaded=false;
const filters=document.querySelectorAll('.peer-filter');
function applyFilter(){
  for(const button of filters)button.setAttribute('aria-pressed',String(direction===button.dataset.direction));
  document.getElementById('connections').textContent=(direction||'Current')+' connections';
  let count=0;
  for(const row of document.getElementById('rows').rows){
    row.hidden=!!direction && row.dataset.direction!==direction;
    if(!row.hidden)count++;
  }
  const empty=document.getElementById('empty');
  empty.hidden=!loaded || count>0;
  empty.textContent=direction?'No '+direction.toLowerCase()+' connections right now.':'No peers are currently connected.';
}
for(const button of filters)button.addEventListener('click',()=>{
  direction=direction===button.dataset.direction?'':button.dataset.direction;
  applyFilter();
});
async function refreshPeers(){
 const button=document.getElementById('refresh');button.disabled=true;
 try{
  const response=await fetch('/local/peers',{signal:AbortSignal.timeout(10000)});if(!response.ok)throw Error();
  const data=await response.json(),rows=document.getElementById('rows');rows.replaceChildren();
  for(const p of data.peers){const tr=document.createElement('tr');
   const minutes=Math.max(0,Math.floor(Date.now()/60000-p.connectedSince/60));
   tr.dataset.direction=p.direction;identity(tr,p);
   for(const text of [p.direction,p.connecting?'Connecting…':p.software+' · '+p.protocol,fmt(p.headers)+' / '+fmt(p.blocks),p.pingMs===null?'—':fmt(p.pingMs)+' ms',minutes<60?minutes+' min':Math.floor(minutes/60)+' h '+minutes%60+' min']){const td=document.createElement('td');td.textContent=text;tr.appendChild(td);}rows.appendChild(tr);
  }
  document.getElementById('peer-count').textContent=fmt(data.peers.length);
  document.getElementById('height').textContent=fmt(data.height);
  document.getElementById('inbound').textContent=fmt(data.peers.filter(p=>p.direction==='Inbound').length);
  document.getElementById('outbound').textContent=fmt(data.peers.filter(p=>p.direction==='Outbound').length);
  document.getElementById('updated').textContent='Snapshot '+new Date(data.checkedAt).toLocaleTimeString()+' · refreshes every 30s';
  document.getElementById('warning').hidden=true;loaded=true;applyFilter();
 }catch(e){document.getElementById('warning').hidden=false;document.getElementById('updated').textContent='Refresh failed · previous snapshot may be stale';}
 finally{button.disabled=false;}
}
document.getElementById('refresh').addEventListener('click',refreshPeers);refreshPeers();setInterval(refreshPeers,30000);
