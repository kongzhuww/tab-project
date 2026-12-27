export function pathKey(path: string) {
  const windows = /^[a-z]:[\\/]|^\\\\/i.test(path);
  const normalized = windows ? path.replaceAll('\\', '/').toLowerCase() : path;
  return normalized.replace(/\/+$/, '') || (path ? '/' : '');
}
