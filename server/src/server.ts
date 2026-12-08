import { createServer } from 'node:http';
import { app } from './app.js';
import { connectDatabase } from './config/database.js';
import { env } from './config/env.js';
import { attachRealtime, closeRealtime } from './realtime/socket.js';

const server = createServer(app);
attachRealtime(server);
server.listen(env.PORT, () => {
  console.info(`API listening on http://localhost:${env.PORT}`);
});

connectDatabase().catch((error: unknown) => {
  console.error('MongoDB connection failed; API health will report degraded.', error);
});

function shutdown(): void {
  void closeRealtime().finally(() => process.exit(0));
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
