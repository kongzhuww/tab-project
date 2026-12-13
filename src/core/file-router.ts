// Ephemeral dispatch only: a route never grants storage access or commits an import.
export interface FileReaderRoute<T> {
  extensions: readonly string[];
  maxBytes: number;
  read(file: File, signal: AbortSignal): Promise<T>;
}
export function createFileRouter<T>(routes: readonly FileReaderRoute<T>[]) {
  const readers = new Map<string, FileReaderRoute<T>>();
  for (const route of routes) for (const extension of route.extensions) {
    if (!/^\.[a-z0-9]+$/.test(extension) || readers.has(extension) || !Number.isSafeInteger(route.maxBytes) || route.maxBytes <= 0) throw new Error(`无效或重复的文件路由：${extension}`);
    readers.set(extension, route);
  }
  return {
    accept: [...readers.keys()].join(','),
    async preview(file: File, signal = new AbortController().signal) {
      signal.throwIfAborted();
      const reader = readers.get(file.name.slice(file.name.lastIndexOf('.')).toLowerCase());
      if (!reader) throw new Error('不支持该文件类型');
      if (file.size > reader.maxBytes) throw new Error(`文件超过 ${reader.maxBytes / 1048576} MB，未导入`);
      const result = await reader.read(file, signal);
      signal.throwIfAborted();
      return result;
    }
  };
}
