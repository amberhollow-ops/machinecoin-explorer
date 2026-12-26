'use strict';
const $=id=>document.getElementById(id);
let data, busy=false;
const number=x=>new Intl.NumberFormat().format(x);
const ago=t=>!t?'Not recorded':duration(Math.max(0,Date.now()/1000-t))+' ago';
function duration(s) { return s<60?Math.floor(s)+'s':s<3600?Math.floor(s/60)+'m':s<86400?Math.floor(s/3600)+'h':Math.floor(s/86400)+'d'; }
function el(tag,text,cls) { const n=document.createElement(tag); if(text!==undefined)n.textContent=text; if(cls)n.className=cls; return n; }
function link(text,path) {const n=el('a',text); n.href=path; return n;}
function badge(status) {return el('span',status,'badge '+(status==='ENABLED'?'good':status==='PRE_ENABLED'?'pending':'inactive'));}
function payment(n) {
  const box=el('div');
  if(n.payment && n.payment.block>=n.lastPaidBlock) {
    box.append(link('Block '+number(n.payment.block),'/block/'+n.payment.block));
    box.append(el('small',n.payment.amount+' MAC · '+number(n.payment.confirmations)+' confirmations'));
    box.append(link('Transaction','/tx/'+n.payment.txid));
  } else if(n.lastPaidBlock>0) {
    box.append(link('Block '+number(n.lastPaidBlock),'/block/'+n.lastPaidBlock));
    box.append(el('small',n.lastPaidTime?new Date(n.lastPaidTime*1000).toLocaleString()+' · node reported':'Node reported'));
  } else box.textContent=data.paymentScan?.available?'No payment in recent scan or node records':'Payment history unavailable';
  return box;
}
function render() {
  if(!data)return;
  const nodes=data.nodes;
  $('enabled').textContent=number(nodes.filter(n=>n.status==='ENABLED').length);
  $('pre').textContent=number(nodes.filter(n=>n.status==='PRE_ENABLED').length);
  $('other').textContent=number(nodes.filter(n=>!['ENABLED','PRE_ENABLED'].includes(n.status)).length);
  $('height').textContent=number(data.height);
  const q=$('search').value.toLowerCase(), all=$('historical').checked;
  const filtered=nodes.filter(n=>(all||['ENABLED','PRE_ENABLED'].includes(n.status))&&[n.endpoint,n.address,n.status,n.outpoint].join(' ').toLowerCase().includes(q));
  $('count').textContent=filtered.length+' shown · '+nodes.length+' total records';
  $('rows').replaceChildren();
  for(const n of filtered) {
    const tr=el('tr');const who=el('td');who.append(el('strong',n.endpoint),link(n.address,'/address/'+encodeURIComponent(n.address)));
    const state=el('td');state.append(badge(n.status));
    const ping=el('td',ago(n.lastSeen));if(n.lastSeen)ping.title=new Date(n.lastSeen*1000).toLocaleString();
    const paid=el('td');paid.append(payment(n));tr.append(who,state,ping,paid);$('rows').append(tr);
  }
  $('empty').hidden=filtered.length!==0;
}
async function refresh() {
  if(busy)return;busy=true;$('refresh').disabled=true;
  try {
    const response=await fetch('/local/masternodes',{cache:'no-store',signal:AbortSignal.timeout(12000)});
    if(!response.ok)throw new Error('unavailable');
    const next=await response.json();if(!Array.isArray(next.nodes))throw new Error('invalid');
    data=next;render();
    $('updated').textContent='Snapshot '+new Date(data.checkedAt).toLocaleTimeString()+' · refreshes every 30s';
    $('warning').hidden=data.synced&&!data.initialBlockDownload&&data.height===data.headers&&data.paymentScan?.available;
    $('warning').textContent=!data.paymentScan?.available?'Blockchain payment verification is temporarily unavailable. Node-reported payment history may lag.':'The explorer node is still synchronizing. Status and payment records may be incomplete.';
  } catch (_) {
    $('warning').hidden=false;
    $('warning').textContent=data?'Refresh failed. Displaying the previous snapshot; values may be stale.':'Live data is unavailable. Please try again shortly.';
    $('updated').textContent=data?'Last successful snapshot: '+new Date(data.checkedAt).toLocaleString():'No successful snapshot yet';
  } finally {busy=false;$('refresh').disabled=false;}
}
$('refresh').addEventListener('click',refresh);
$('search').addEventListener('input',render);
$('historical').addEventListener('change',render);
refresh();setInterval(refresh,30000);
