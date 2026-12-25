import {createHash} from 'node:crypto';

/** Pi reload 可能复用原生 ESM 依赖；内容寻址文件名让更新不依赖进程重启或全局缓存清理。 */
export function preparePiReadOnlyDeployment(indexSource, clientSource) {
  const original = '"../readonly-client/native-client.mjs"';
  if (indexSource.split(original).length !== 2) throw new Error('Expected exactly one maintained Native client import');
  const digest = createHash('sha256').update(clientSource).digest('hex').slice(0, 16);
  const clientFilename = `native-client.${digest}.mjs`;
  return {clientFilename, clientSource, indexSource:indexSource.replace(original, JSON.stringify('./'+clientFilename))};
}
