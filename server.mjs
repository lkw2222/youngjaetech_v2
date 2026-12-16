// Local preview only. Production needs just the contents of dist/.
import express from 'express';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.static(fileURLToPath(new URL('./dist/', import.meta.url))));
  return app;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 3000);
  createApp().listen(port, '127.0.0.1', () => console.log('http://127.0.0.1:' + port));
}
