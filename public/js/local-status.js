async function refreshLocalStatus() {
 const el = document.getElementById('local-chain-status');
 try {
  const r = await fetch('/local/status'); if (!r.ok) throw Error();
  const s = await r.json(), fmt = n => Number(n || 0).toLocaleString('en-US');
  for (const [id,value] of Object.entries({'midnight-height':s.height,'midnight-indexed':s.indexed,'midnight-peers':s.peers,'midnight-transactions':s.transactionsWithIndexedOutputs})) {
   const target=document.getElementById(id); if(target) target.textContent=fmt(value);
  }
  const pending = s.indexed < s.height || s.initialBlockDownload;
  el.textContent = pending ? 'Indexing the chain · '+fmt(s.indexed)+' / '+fmt(s.height)+' blocks · Historical results are incomplete until indexing finishes.' : 'Index up to date · '+fmt(s.height)+' blocks · '+fmt(s.peers)+' peers · Updated '+new Date(s.checkedAt).toLocaleTimeString();
  el.parentElement.classList.toggle('is-pending',pending);
 } catch(e) {
  el.textContent='Node or index temporarily unavailable. Displayed history may be incomplete.';
  el.parentElement.classList.add('is-pending');
 }
}
refreshLocalStatus(); setInterval(refreshLocalStatus,15000);

let refreshingBlocks = false;
async function refreshBlocks() {
  const section = document.getElementById('latest-blocks');
  if (!section || document.hidden || refreshingBlocks) return;
  refreshingBlocks = true;
  try {
    const view = section.dataset.count === '5' ? 'compact' : 'full';
    const response = await fetch('/blocks?view=' + view, {signal: AbortSignal.timeout(10000)});
    if (!response.ok) throw Error();
    const next = new DOMParser().parseFromString(await response.text(), 'text/html').getElementById('latest-blocks');
    if (!next?.dataset.tip) throw Error();
    if (next.dataset.tip !== section.dataset.tip) section.replaceWith(next);
    else section.querySelector('[role=status]').hidden = true;
  } catch {
    section.querySelector('small[role=status]').hidden = false;
  } finally { refreshingBlocks = false; }
}
setInterval(refreshBlocks, 30000);
document.addEventListener('visibilitychange', refreshBlocks);
