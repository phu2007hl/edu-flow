import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';

let ioInstance = null;

export function initSocket(httpServer) {
  const allowedOrigins = new Set(
    env.frontendUrl
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean)
  );

  ioInstance = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin || allowedOrigins.has(origin)) {
          return callback(null, true);
        }
        return callback(new Error('Not allowed by CORS'));
      },
      credentials: true,
    },
  });

  ioInstance.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        return next(new Error('Unauthorized'));
      }
      const payload = jwt.verify(token, env.jwtAccessSecret);
      const user = await prisma.user.findUnique({
        where: { id: payload.sub },
        select: { id: true, status: true },
      });
      if (user?.status !== 'ACTIVE') {
        return next(new Error('Unauthorized'));
      }
      socket.userId = user.id;
      return next();
    } catch {
      return next(new Error('Unauthorized'));
    }
  });

  ioInstance.on('connection', (socket) => {
    void socket.join(`user:${socket.userId}`);
    socket.activeConversationId = null;

    socket.on('room:focus', (conversationId) => {
      socket.activeConversationId =
        typeof conversationId === 'string' ? conversationId : null;
    });
  });

  return ioInstance;
}

export function getIO() {
  return ioInstance;
}
