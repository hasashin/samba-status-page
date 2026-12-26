import test from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { createApp } from '../src/app.js';

 test('renders escaped, read-only status details and security headers', async (context) => {
  const app = createApp({ statusService: async () => ({
    collectedAt: '2026-12-26T12:00:00.000Z',
    smbHostname: 'nas.lan',
    samba: { available: true },
    shares: [{
      name: '<media>', browseable: 'yes', guestOk: 'no', readOnly: 'no',
      rules: [{ label: 'Allowed users', value: '<admin>' }],
      filesystem: { available: true, totalBytes: 1000, usedBytes: 500, availableBytes: 500 }
    }]
  }) });
  const server = createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  context.after(() => new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve())));

  const response = await fetch(`http://127.0.0.1:${server.address().port}/`);
  const html = await response.text();
  assert.equal(response.status, 200);
  assert.match(response.headers.get('content-security-policy'), /default-src 'self'/);
  assert.match(html, /&lt;media&gt;/);
  assert.match(html, /&lt;admin&gt;/);
  assert.match(html, /\\\\nas\.lan\\&lt;media&gt;/);
  assert.doesNotMatch(html, /\/srv\/|raw command output/i);
});
