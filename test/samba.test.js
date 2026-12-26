import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { parseSambaConfig } from '../src/services/samba.js';

const effectiveConfig = `
# Global parameters
[global]
   workgroup = HOME

[homes]
   path = /home/%S

[IPC$]
   path = /tmp

[printer]
   path = /var/spool/samba
   printable = yes

[media]
   path = "/srv/media" ; Samba comment
   valid users = @media, alice
   invalid users = guest
   read list = viewer
   write list = @media
   admin users = root
   read only = no
   browseable = yes
   guest ok = no

[hidden]
   path = /srv/hidden
   browseable = no

[no-path]
   comment = Not a filesystem share
`;

test('parses effective file shares and configured access directives', () => {
  const shares = parseSambaConfig(effectiveConfig);
  assert.deepEqual(shares.map(({ name }) => name), ['media', 'hidden']);
  assert.equal(shares[0].path, '/srv/media');
  assert.equal(shares[0].readOnly, 'no');
  assert.equal(shares[0].guestOk, 'no');
  assert.deepEqual(shares[0].rules, [
    { label: 'Allowed users', value: '@media, alice' },
    { label: 'Denied users', value: 'guest' },
    { label: 'Read-only users', value: 'viewer' },
    { label: 'Read/write users', value: '@media' },
    { label: 'Share administrators', value: 'root' }
  ]);
  assert.equal(shares[1].browseable, 'no');
  assert.equal(shares[1].readOnly, null);
});

test('ignores dynamic macro paths rather than inspecting an unresolved path', () => {
  assert.deepEqual(parseSambaConfig('[dynamic]\npath = /srv/%U'), []);
});

test('parses a standalone Samba output fixture', () => {
   const fixture = readFileSync(new URL('./samba-output.fixture.ini', import.meta.url), 'utf8');
   const [share] = parseSambaConfig(fixture);
   assert.equal(share.name, 'Archive');
   assert.equal(share.readOnly, 'yes');
   assert.equal(share.rules[0].value, 'backup');
});
