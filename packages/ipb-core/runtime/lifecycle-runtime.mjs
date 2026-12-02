let draining = false;
let active = 0;
const waiters = new Set();
export function snapshot() { return { state: draining ? 'draining' : 'accepting', activeRequests: active }; }
export function enterRequest() {
  if (draining) { const e = new Error('Service is draining'); e.code = 'BRIDGE_DRAINING'; throw e; }
  active++;
  let done = false;
  return () => { if (done) return; done = true; active--; if (!active) for (const w of [...waiters]) w(); };
}
export function setDraining(value) { draining = Boolean(value); return snapshot(); }
export async function waitForIdle(timeoutMs = 30000) {
  if (!Number.isFinite(timeoutMs) || timeoutMs < 0 || timeoutMs > 300000) throw new Error('timeoutMs must be 0..300000');
  if (!active) return { ...snapshot(), completed: true };
  let timer;
  let finish;
  const done = () => { waiters.delete(done); finish(true); };
  const completed = await Promise.race([
    new Promise(resolve => { finish = resolve; waiters.add(done); }),
    new Promise(resolve => { timer = setTimeout(() => resolve(false), timeoutMs); })
  ]);
  clearTimeout(timer);
  if (!completed) waiters.delete(done);
  return { ...snapshot(), completed };
}
