import http from 'node:http';
import app from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { initSocket } from './socket.js';
import { processMeetingReminders } from './modules/messaging/meetings.routes.js';

async function startServer() {
  try {
    await prisma.$connect();
    const httpServer = http.createServer(app);
    initSocket(httpServer);
    httpServer.listen(env.port, () => {
      console.log(`EduFlow API listening on http://localhost:${env.port}`);
    });
    if (env.nodeEnv !== 'test') {
      globalThis.setInterval(() => {
        processMeetingReminders().catch(() => {});
      }, 5 * 60 * 1000);
    }
  } catch (err) {
    console.error('Failed to start EduFlow API:', err);
    process.exit(1);
  }
}

startServer();
