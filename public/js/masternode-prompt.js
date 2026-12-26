"use strict";
document.getElementById("copy-mn-prompt").addEventListener("click", async () => {
 const input=document.getElementById("mn-setup-prompt"),status=document.getElementById("prompt-copy-status");
 try { await navigator.clipboard.writeText(input.value); status.textContent="Prompt copied. Paste it into a new Codex chat."; }
 catch (_) { document.getElementById("prompt-details").open=true;input.focus();input.select();status.textContent="Select and copy the prompt below, then paste it into Codex."; }
});
