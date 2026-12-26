import test from 'node:test';
import assert from 'node:assert/strict';
import { getFilesystemUsage, parseDfOutput } from '../src/services/filesystem.js';

const dfOutput = `Filesystem 1B-blocks Used Available Use% Mounted on
/dev/zvol/tank/media 10737418240 3221225472 7516192768 30% /shares/media
`;

test('parses byte-precise capacity for a separately mounted share', () => {
  assert.deepEqual(parseDfOutput(dfOutput), {
    totalBytes: 10737418240,
    usedBytes: 3221225472,
    availableBytes: 7516192768
  });
});

test('rejects malformed or empty df output', () => {
  assert.throws(() => parseDfOutput('Filesystem 1B-blocks Used Available Use% Mounted on\n'), /no filesystem row/);
  assert.throws(() => parseDfOutput(''), /no filesystem row/);
});

test('keeps independently mounted datasets distinct when queried by share path', () => {
  const firstMount = parseDfOutput('Filesystem 1B-blocks Used Available Use% Mounted on\ntank/photos 1000 300 700 30% /shares/photos\n');
  const secondMount = parseDfOutput('Filesystem 1B-blocks Used Available Use% Mounted on\ntank/backups 5000 2000 3000 40% /shares/backups\n');
  assert.notEqual(firstMount.totalBytes, secondMount.totalBytes);
  assert.equal(firstMount.availableBytes, 700);
  assert.equal(secondMount.availableBytes, 3000);
});

test('reads the current Linux mount through df', async () => {
  const usage = await getFilesystemUsage(process.cwd());
  assert.ok(usage.totalBytes > 0);
  assert.ok(usage.usedBytes >= 0);
  assert.ok(usage.availableBytes >= 0);
});
