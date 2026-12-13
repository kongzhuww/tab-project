// Single-use workers cannot retain a previous file. No storage credentials or
// destination handles cross this boundary. Workers are bundled, trusted code.
export function runFileWorker<T>(spawn: () => Worker, job: unknown, transfer: Transferable[], signal: AbortSignal, timeout = 15000) {
  signal.throwIfAborted();
  const worker = spawn();
  let timer: ReturnType<typeof setTimeout>;
  let abort: () => void;
  return new Promise<T>((resolve, reject) => {
    abort = () => reject(signal.reason);
    signal.addEventListener('abort', abort, { once: true });
    timer = setTimeout(() => reject(new Error('文件转换超时，已停止')), timeout);
    worker.onerror = worker.onmessageerror = () => reject(new Error('无法运行本地文件转换器'));
    worker.onmessage = ({ data }) => {
      if (!data || !Object.hasOwn(data, 'result')) reject(new Error(data?.error || '转换器返回无效数据'));
      else resolve(data.result);
    };
    worker.postMessage(job, transfer);
  }).finally(() => {
    clearTimeout(timer); signal.removeEventListener('abort', abort); worker.terminate();
  });
}
