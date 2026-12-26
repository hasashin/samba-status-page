import test from 'node:test';
import assert from 'node:assert/strict';
import { createStatusService } from '../src/services/status.js';

const shareFixture = [{
  name: 'media', path: '/srv/media', browseable: 'yes', guestOk: 'no', readOnly: 'no', rules: []
}];

test('collects mount quota figures per share while hiding filesystem paths', async () => {
  const queriedPaths = [];
  const getStatus = createStatusService({
    sambaCollector: async () => shareFixture,
    filesystemCollector: async (targetPath) => {
      queriedPaths.push(targetPath);
      return { totalBytes: 1000, availableBytes: 250, usedBytes: 750 };
    },
    smbHostname: 'nas.lan'
  });
  const result = await getStatus();
  assert.deepEqual(queriedPaths, ['/srv/media']);
  assert.equal(result.shares[0].filesystem.usedBytes, 750);
  assert.equal(result.shares[0].path, undefined);
  assert.equal(result.smbHostname, 'nas.lan');
});

test('reports Samba source failures without attempting filesystem collection', async () => {
  const getStatus = createStatusService({
    sambaCollector: async () => { throw Object.assign(new Error('missing'), { code: 'ENOENT' }); },
    filesystemCollector: async () => { throw new Error('not called'); }
  });
  const result = await getStatus();
  assert.equal(result.samba.available, false);
  assert.deepEqual(result.shares, []);
});

test('caches a successful collection until forced or expired', async () => {
  let calls = 0;
  const getStatus = createStatusService({
    sambaCollector: async () => { calls += 1; return []; },
    cacheMs: 60000
  });
  const first = await getStatus();
  const second = await getStatus();
  const third = await getStatus({ force: true });
  assert.equal(calls, 2);
  assert.equal(first, second);
  assert.notEqual(second, third);
});
