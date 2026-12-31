"use strict";
// Monotonic browser clock anchored to server time, not the visitor's timezone.
window.NewYearClock = (() => {
  let state = JSON.parse(document.querySelector("#clock-data").textContent);
  let received = performance.now();
  let celebrating = state.celebrating;
  const listeners = new Set();
  function serverNow() { return state.server_ms + performance.now() - received; }
  function sync(data, sampleTime = performance.now()) {
    if (!Number.isFinite(data.server_ms) || !Number.isFinite(data.target_ms)) return;
    state = data; received = sampleTime;
    render();
  }
  function render() {
    const diff = state.target_ms - serverNow();
    const total = Math.max(0, Math.ceil(diff / 1000));
    const parts = [Math.floor(total/86400), Math.floor(total/3600)%24,
      Math.floor(total/60)%60, total%60];
    ["days","hours","minutes","seconds"].forEach((id,i)=>{
      document.getElementById(id).textContent = String(parts[i]).padStart(2,"0");
    });
    const next = diff <= 0;
    document.getElementById("hero-title").textContent = next ? "Happy New Year" : "Countdown to";
    document.getElementById("clock-label").textContent = next ? "THE NEW YEAR IS HERE · IST" : "1 JAN 2027 · 12:00 AM IST";
    document.body.classList.toggle("celebrating", next);
    if (next !== celebrating) {
      celebrating = next;
      listeners.forEach(fn=>fn(next));
    }
  }
  async function resync() {
    const start = performance.now();
    try {
      const response = await (window.NewYearAPI || fetch)("/api/time", {cache:"no-store"});
      if (!response.ok) return;
      const data = await response.json();
      sync(data, (start + performance.now()) / 2);
    } catch (_) { /* The last valid server sample continues to drive the timer. */ }
  }
  render();
  setInterval(render, 200);
  setInterval(resync, 30000);
  document.addEventListener("visibilitychange",()=>{if(!document.hidden)resync();});
  resync();
  return {sync, resync, isCelebrating:()=>celebrating, onChange:fn=>listeners.add(fn)};
})();
