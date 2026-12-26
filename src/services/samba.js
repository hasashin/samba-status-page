import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);
const EXCLUDED_SHARES = new Set(['global', 'homes', 'printers', 'ipc$', 'print$']);
const DISPLAY_RULES = [
  ['Allowed users', 'valid users'],
  ['Denied users', 'invalid users'],
  ['Read-only users', 'read list'],
  ['Read/write users', 'write list'],
  ['Share administrators', 'admin users']
];

function stripInlineComment(value) {
  let quote = null;
  for (let index = 0; index < value.length; index += 1) {
    const character = value[index];
    if ((character === '"' || character === "'") && value[index - 1] !== '\\') {
      quote = quote === character ? null : quote ?? character;
    } else if (!quote && (character === '#' || character === ';')) {
      return value.slice(0, index).trim();
    }
  }
  return value.trim();
}

function unquote(value) {
  const trimmed = value.trim();
  if (trimmed.length >= 2 && ((trimmed[0] === '"' && trimmed.at(-1) === '"') || (trimmed[0] === "'" && trimmed.at(-1) === "'"))) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

export function parseSambaConfig(text) {
  const sections = [];
  let current = null;
  let pending = '';

  for (const rawLine of text.split(/\r?\n/)) {
    const line = pending ? `${pending}${rawLine.trimStart()}` : rawLine.trim();
    if (/\\\s*$/.test(line)) {
      pending = line.replace(/\\\s*$/, ' ');
      continue;
    }
    pending = '';

    const sectionMatch = line.match(/^\[([^\]]+)\]\s*(?:[#;].*)?$/);
    if (sectionMatch) {
      current = { name: sectionMatch[1].trim(), settings: new Map() };
      sections.push(current);
      continue;
    }
    if (!current || !line || line.startsWith('#') || line.startsWith(';')) continue;

    const settingMatch = line.match(/^([\w\s-]+?)\s*=\s*(.*)$/);
    if (!settingMatch) continue;
    const key = settingMatch[1].trim().toLowerCase().replace(/\s+/g, ' ');
    current.settings.set(key, unquote(stripInlineComment(settingMatch[2])));
  }

  return sections
    .filter(({ name, settings }) => {
      const lowerName = name.toLowerCase();
      const path = settings.get('path');
      const printable = settings.get('printable')?.toLowerCase() === 'yes' || settings.get('print ok')?.toLowerCase() === 'yes';
      return !EXCLUDED_SHARES.has(lowerName) && Boolean(path) && path.startsWith('/') && !path.includes('%') && !printable;
    })
    .map(({ name, settings }) => {
      const rules = DISPLAY_RULES
        .map(([label, key]) => ({ label, value: settings.get(key) }))
        .filter(({ value }) => Boolean(value));
      const readOnlySetting = settings.get('read only')?.toLowerCase();
      const writableSetting = settings.get('writable')?.toLowerCase();
      const explicitReadOnly = readOnlySetting ?? (writableSetting ? (writableSetting === 'yes' ? 'no' : 'yes') : null);
      const browseable = settings.get('browseable') ?? settings.get('browsable') ?? null;
      return {
        name,
        path: settings.get('path'),
        browseable,
        guestOk: settings.get('guest ok') ?? settings.get('public') ?? null,
        readOnly: explicitReadOnly,
        rules
      };
    });
}

export async function collectSambaShares({ binary = 'testparm', timeoutMs = 5000 } = {}) {
  const { stdout } = await execFileAsync(binary, ['-s', '-v'], {
    timeout: timeoutMs,
    maxBuffer: 2 * 1024 * 1024,
    windowsHide: true,
    encoding: 'utf8'
  });
  return parseSambaConfig(stdout);
}
