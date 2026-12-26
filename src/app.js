import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createStatusService } from './services/status.js';
import { formatBytes, formatPercent, connectionStrings } from './format.js';

const currentDirectory = path.dirname(fileURLToPath(import.meta.url));

export function createApp({ statusService = createStatusService() } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('view engine', 'ejs');
  app.set('views', path.resolve(currentDirectory, '../views'));
  app.use('/assets', express.static(path.resolve(currentDirectory, '../public'), {
    etag: true,
    maxAge: '1h',
    fallthrough: false
  }));

  app.use((_request, response, next) => {
    response.set({
      'Cache-Control': 'no-store',
      'Content-Security-Policy': "default-src 'self'; style-src 'self'; img-src 'self' data:; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
      'Referrer-Policy': 'no-referrer',
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY'
    });
    next();
  });

  app.get('/', async (_request, response) => {
    try {
      const status = await statusService();
      response.render('index', { status, refreshSeconds: 30, formatBytes, formatPercent, connectionStrings });
    } catch {
      response.status(500).render('error', { message: 'The status page could not collect system information. Check the service logs.' });
    }
  });

  app.use((error, _request, response, _next) => {
    if (response.headersSent) return;
    response.status(404).send('Not found');
  });
  return app;
}
