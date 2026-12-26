import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export function parseDfOutput(output) {
  const rows = output.trim().split(/\r?\n/);
  if (rows.length < 2) throw new Error('df returned no filesystem row.');

  const fields = rows.at(-1).trim().split(/\s+/);
  const [totalBytes, usedBytes, availableBytes] = fields.slice(1, 4).map(Number);
  if (fields.length < 6 || ![totalBytes, usedBytes, availableBytes].every(Number.isSafeInteger)) {
    throw new Error('df returned an unexpected filesystem row.');
  }

  return { totalBytes, usedBytes, availableBytes };
}

export async function getFilesystemUsage(targetPath, { binary = 'df', timeoutMs = 5000 } = {}) {
  const { stdout } = await execFileAsync(binary, ['-P', '-B1', '--', targetPath], {
    timeout: timeoutMs,
    maxBuffer: 256 * 1024,
    windowsHide: true,
    encoding: 'utf8',
    env: { ...process.env, LC_ALL: 'C' }
  });
  return parseDfOutput(stdout);
}
