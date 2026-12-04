// Keep the caller's GLB bytes available if the worker transport fails.
export async function decodeCityJson(bytes, {WorkerClass = globalThis.Worker, limit = 128 * 1024} = {}) {
  const parseLocal = () => JSON.parse(new TextDecoder().decode(bytes));
  if (bytes.byteLength < limit || !WorkerClass) return parseLocal();

  let worker, timeout, result;
  try {
    worker = new WorkerClass(new URL('./city-json-worker.js', import.meta.url), {type:'module'});
    const input = new Uint8Array(bytes);
    result = await new Promise((resolve, reject) => {
      timeout = setTimeout(() => reject(Error('City JSON worker timed out')), 30000);
      worker.onmessage = ({data}) => resolve(data);
      worker.onerror = worker.onmessageerror = () => reject(Error('City JSON worker unavailable'));
      worker.postMessage(input, [input.buffer]);
    });
  } catch {
    return parseLocal();
  } finally {
    clearTimeout(timeout);
    worker?.terminate();
  }
  if (result.error) throw Error(result.error);
  return result.value;
}
