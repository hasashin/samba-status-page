import test from 'node:test';
import assert from 'node:assert/strict';
import { connectionStrings, formatBytes, formatPercent } from '../src/format.js';

test('formats byte counts and capacity percentages', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(1024), '1 KB');
  assert.equal(formatPercent(30, 100), 30);
  assert.equal(formatPercent(120, 100), 100);
  assert.equal(formatPercent(1, 0), null);
});

test('builds credential-free SMB paths for all target operating systems', () => {
  assert.deepEqual(connectionStrings('nas.lan', 'team files'), {
    windows: '\\\\nas.lan\\team files',
    macos: 'smb://nas.lan/team%20files',
    linux: 'smb://nas.lan/team%20files'
  });
  assert.equal(connectionStrings(null, 'share'), null);
});
