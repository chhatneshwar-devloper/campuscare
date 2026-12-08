import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServerInstance = null;

export async function connectDB() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }

  if (env.useMemoryDb) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    const localCacheDir = path.resolve(process.cwd(), 'node_modules', '.cache', 'mongodb-memory-server');
    const opts = fs.existsSync(localCacheDir) ? { binary: { downloadDir: localCacheDir } } : {};
    memoryServerInstance = await MongoMemoryServer.create(opts);
    const uri = memoryServerInstance.getUri();
    await mongoose.connect(uri);
    console.log('[DB] Connected to in-memory MongoDB (USE_MEMORY_DB=true)');
    return mongoose.connection;
  }

  try {
    await mongoose.connect(env.mongodbUri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[DB] Connected to MongoDB: ${env.mongodbUri}`);
    return mongoose.connection;
  } catch (err) {
    if (env.nodeEnv !== 'production') {
      console.warn(`[DB] Could not connect to ${env.mongodbUri}: ${err.message}`);
    }
    throw err;
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServerInstance) {
    await memoryServerInstance.stop();
    memoryServerInstance = null;
  }
}
