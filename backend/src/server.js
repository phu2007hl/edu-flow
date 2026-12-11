import app from './app.js';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';

async function startServer() {
  try {
    await prisma.$connect();
    app.listen(env.port, () => {
      console.log(`EduFlow API listening on http://localhost:${env.port}`);
    });
  } catch (err) {
    console.error('Failed to start EduFlow API:', err);
    process.exit(1);
  }
}

startServer();
