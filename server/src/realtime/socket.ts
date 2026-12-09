import type { Server as HttpServer } from 'node:http';
import { Server } from 'socket.io';
import { env } from '../config/env.js';
import { ACCESS_COOKIE } from '../modules/auth/auth.cookies.js';
import { verifyAccessToken } from '../modules/auth/auth.jwt.js';
import { User } from '../modules/auth/user.model.js';

let realtime: Server | null = null;

function accessToken(header = '') {
  const entry = header.split(';').map((part) => part.trim()).find((part) => part.startsWith(`${ACCESS_COOKIE}=`));
  return entry ? decodeURIComponent(entry.slice(ACCESS_COOKIE.length + 1)) : '';
}

export function attachRealtime(server: HttpServer) {
  realtime = new Server(server, { path: '/api/socket.io', cors: { origin: env.CLIENT_ORIGIN, credentials: true } });
  realtime.use(async (socket, next) => {
    try {
      const token = accessToken(socket.request.headers.cookie);
      if (!token) throw new Error('AUTH_REQUIRED');
      const payload = verifyAccessToken(token);
      const user = await User.findById(payload.sub).select('fullName role isActive authVersion');
      if (!user || !user.isActive || payload.authVersion !== user.authVersion) throw new Error('AUTH_REQUIRED');
      socket.data.userId = String(user._id);
      socket.data.authVersion = user.authVersion;
      socket.data.expiresAt = payload.exp;
      socket.join(`user:${user._id}`);
      next();
    } catch { next(new Error('AUTH_REQUIRED')); }
  });
  realtime.on('connection', (socket) => {
    const expireIn = Math.max(0, Number(socket.data.expiresAt) * 1000 - Date.now());
    const expiryTimer = setTimeout(() => socket.disconnect(true), expireIn);
    const sessionTimer = setInterval(async () => {
      try {
        const user = await User.findById(socket.data.userId).select('isActive authVersion').lean();
        if (!user || !user.isActive || user.authVersion !== socket.data.authVersion) return socket.disconnect(true);
        const payload = verifyAccessToken(accessToken(socket.request.headers.cookie));
        if (payload.authVersion !== user.authVersion) socket.disconnect(true);
      } catch { socket.disconnect(true); }
    }, 60_000);
    socket.on('disconnect', () => { clearTimeout(expiryTimer); clearInterval(sessionTimer); });
  });
  return realtime;
}

export function emitNotification(userId: string, notification: Record<string, unknown>) {
  realtime?.to(`user:${userId}`).emit('notification:new', notification);
}

export function closeRealtime() {
  return new Promise<void>((resolve) => {
    if (!realtime) return resolve();
    realtime.close(() => { realtime = null; resolve(); });
  });
}
