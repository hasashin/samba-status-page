import { collectSambaShares } from './samba.js';
import { getFilesystemUsage } from './filesystem.js';

function unavailable(error) {
  return { available: false, message: error?.code === 'ENOENT' ? 'Required system utility is not installed or accessible.' : 'Data source could not be read.' };
}

export function createStatusService({
  sambaCollector = collectSambaShares,
  filesystemCollector = getFilesystemUsage,
  smbHostname = null,
  cacheMs = 15000,
  commandTimeoutMs = 5000,
  dfBin = 'df',
  testparmBin = 'testparm',
} = {}) {
  let cached = null;
  let cachedAt = 0;
  let pending = null;

  async function collect() {
    const collectedAt = new Date().toISOString();
    let shares;
    let sambaError = null;

    try {
      shares = await sambaCollector({ binary: testparmBin, timeoutMs: commandTimeoutMs });
    } catch (error) {
      sambaError = unavailable(error);
      shares = [];
      console.warn(`Samba configuration unavailable (${error?.code ?? 'error'}).`);
    }

    const results = await Promise.all(shares.map(async (share) => {
      const filesystem = await filesystemCollector(share.path, { binary: dfBin, timeoutMs: commandTimeoutMs })
        .then((value) => ({ available: true, ...value })).catch((error) => {
          console.warn(`Filesystem metric unavailable for share ${JSON.stringify(share.name)} (${error?.code ?? 'error'}).`);
          return unavailable(error);
        });

      return {
        name: share.name,
        browseable: share.browseable,
        guestOk: share.guestOk,
        readOnly: share.readOnly,
        rules: share.rules,
        filesystem
      };
    }));

    return {
      collectedAt,
      smbHostname,
      shares: results,
      samba: sambaError ?? { available: true }
    };
  }

  return async function getStatus({ force = false } = {}) {
    if (!force && cached && Date.now() - cachedAt < cacheMs) return cached;
    if (!pending) {
      pending = collect().then((value) => {
        cached = value;
        cachedAt = Date.now();
        return value;
      }).finally(() => { pending = null; });
    }
    return pending;
  };
}
