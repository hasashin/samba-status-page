import 'dotenv/config';

function positiveInteger(value, fallback) {
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

export const config = Object.freeze({
  host: process.env.HOST?.trim() || '127.0.0.1',
  port: positiveInteger(process.env.PORT, 3000),
  smbHostname: process.env.SMB_HOSTNAME?.trim() || null,
  testparmBin: process.env.TESTPARM_BIN?.trim() || 'testparm',
  dfBin: process.env.DF_BIN?.trim() || 'df',
  commandTimeoutMs: positiveInteger(process.env.COMMAND_TIMEOUT_MS, 5000),
  refreshIntervalMs: positiveInteger(process.env.REFRESH_INTERVAL_MS, 15000)
});
