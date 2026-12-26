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
