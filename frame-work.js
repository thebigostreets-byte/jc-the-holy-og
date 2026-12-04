// Yield between small batches; no queue of pending background jobs is created.
export function createWorkBudget({now = () => performance.now(), yieldTask = () => globalThis.scheduler?.yield ? globalThis.scheduler.yield() : new Promise(resolve => setTimeout(resolve, 0)), milliseconds = 4, items = 16} = {}) {
  let started = now(), count = 0;
  return async function checkpoint() {
    if (++count < items && now() - started < milliseconds) return;
    await yieldTask(); count = 0; started = now();
  };
}
export function setTextIfChanged(node, value) {
  const text = String(value);
  if (node.textContent !== text) node.textContent = text;
}
