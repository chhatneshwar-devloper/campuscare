import http from 'http';
import { Server as SocketIOServer } from 'socket.io';
import jwt from 'jsonwebtoken';
import app from './app.js';
import { connectDB } from './config/db.js';
import { env, getIntegrationStatus } from './config/env.js';
import { setSocketIO } from './services/notificationService.js';
import { startEscalationCronJob } from './jobs/escalationJob.js';
import User from './models/User.js';

async function bootstrap() {
  if (!env.jwtSecret) {
    throw new Error('JWT_SECRET environment variable must be set in production.');
  }

  await connectDB();

  if (env.useMemoryDb || process.env.AUTO_SEED_ON_EMPTY === 'true') {
    const existingUsers = await User.countDocuments();
    if (existingUsers === 0) {
      const { seedDatabase } = await import('./scripts/seed.js');
      await seedDatabase({ closeAfter: false });
    }
  }

  const httpServer = http.createServer(app);
  const io = new SocketIOServer(httpServer, {
    cors: {
      origin: env.nodeEnv === 'production' ? env.clientUrl : true,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next();
      const decoded = jwt.verify(token, env.jwtSecret);
      const user = await User.findById(decoded.sub).select('_id role isActive');
      if (user && user.isActive) {
        socket.userId = String(user._id);
        socket.userRole = user.role;
      }
    } catch {
      // Allow public socket connection without private room join
    }
    next();
  });

  io.on('connection', (socket) => {
    if (socket.userId) {
      socket.join(`user:${socket.userId}`);
      socket.join(`role:${socket.userRole}`);
    }
  });

  setSocketIO(io);
  startEscalationCronJob();

  httpServer.listen(env.port, () => {
    console.log(`[CampusCare Server] Listening on http://localhost:${env.port}`);
    console.log('[Integrations]', getIntegrationStatus());
  });
}

bootstrap().catch((err) => {
  console.error('[Startup Error]', err);
  process.exit(1);
});
