import { createApp } from './app.js';
import { config } from './config.js';
import { createStatusService } from './services/status.js';

const app = createApp({
  statusService: createStatusService({
    smbHostname: config.smbHostname,
    cacheMs: config.refreshIntervalMs,
    commandTimeoutMs: config.commandTimeoutMs,
    testparmBin: config.testparmBin,
    dfBin: config.dfBin
  })
});

app.listen(config.port, config.host, () => {
  console.info(`World Disk listening on ${config.host}:${config.port}`);
  if (!config.smbHostname) console.warn('SMB_HOSTNAME is not set; connection examples will be unavailable.');
});
