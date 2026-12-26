export function formatBytes(value) {
  if (!Number.isFinite(value) || value < 0) return 'Unavailable';
  if (value === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];
  const exponent = Math.min(Math.floor(Math.log(value) / Math.log(1024)), units.length - 1);
  const amount = value / (1024 ** exponent);
  return `${amount.toLocaleString('en-US', { maximumFractionDigits: exponent === 0 ? 0 : 1 })} ${units[exponent]}`;
}

export function formatPercent(used, total) {
  if (!Number.isFinite(used) || !Number.isFinite(total) || total <= 0) return null;
  return Math.min(100, Math.max(0, Math.round((used / total) * 100)));
}

export function connectionStrings(hostname, shareName) {
  if (!hostname || !shareName) return null;
  const host = hostname.replace(/^\\\\|\/$/g, '');
  const encodedShare = encodeURIComponent(shareName).replaceAll('%2F', '/');
  return {
    windows: `\\\\${host}\\${shareName}`,
    macos: `smb://${host}/${encodedShare}`,
    linux: `smb://${host}/${encodedShare}`
  };
}
