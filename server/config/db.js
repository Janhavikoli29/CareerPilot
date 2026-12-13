import mongoose from 'mongoose';
import fs from 'fs';

const localMongo = 'C:\\Program Files\\MongoDB\\Server\\8.2\\bin\\mongod.exe';
if (process.env.VERCEL !== '1' && fs.existsSync(localMongo) && !process.env.MONGOMS_SYSTEM_BINARY) {
  process.env.MONGOMS_SYSTEM_BINARY = localMongo;
}

if (!globalThis.__careerpilotMongoose) {
  globalThis.__careerpilotMongoose = { conn: null, promise: null, memoryServer: null };
}

const cached = globalThis.__careerpilotMongoose;

export const connectDB = async () => {
  // Reuse active connection across serverless invocations
  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (cached.promise) {
    cached.conn = await cached.promise;
    return cached.conn;
  }

  const isProdOrVercel =
    process.env.NODE_ENV === 'production' || process.env.VERCEL === '1';
  const uri = process.env.MONGODB_URI || (!isProdOrVercel ? 'mongodb://localhost:27017/careerpilot' : '');

  if (isProdOrVercel) {
    if (!uri) {
      throw new Error('MONGODB_URI environment variable must be set in production/Vercel');
    }
    if (/localhost|127\.0\.0\.1/i.test(uri)) {
      throw new Error('MONGODB_URI cannot point to localhost in production/Vercel');
    }
  }

  cached.promise = (async () => {
    try {
      const conn = await mongoose.connect(uri, {
        serverSelectionTimeoutMS: isProdOrVercel ? 5000 : 3000,
        socketTimeoutMS: 45000,
        maxPoolSize: 10
      });
      console.log(`[Database] MongoDB Connected: ${conn.connection.host}`);
      return conn;
    } catch (err) {
      console.warn(`[Database] Standard MongoDB connection failed: ${err.message}`);

      if (!isProdOrVercel) {
        try {
          console.log('[Database] Starting in-memory MongoDB fallback instance...');
          const memPkg = 'mongodb-memory-server';
          const { MongoMemoryServer } = await import(memPkg);
          cached.memoryServer = await MongoMemoryServer.create();
          const memUri = cached.memoryServer.getUri();
          const conn = await mongoose.connect(memUri);
          console.log(`[Database] In-memory MongoDB Connected at: ${memUri}`);
          return conn;
        } catch (memErr) {
          console.error(`[Database] Failed to start in-memory Mongo: ${memErr.message}`);
          throw memErr;
        }
      }
      throw err;
    }
  })();

  try {
    cached.conn = await cached.promise;
    return cached.conn;
  } catch (err) {
    cached.promise = null;
    cached.conn = null;
    throw err;
  }
};

export const disconnectDB = async () => {
  try {
    await mongoose.disconnect();
    cached.conn = null;
    cached.promise = null;
    if (cached.memoryServer) {
      await cached.memoryServer.stop();
      cached.memoryServer = null;
    }
  } catch (err) {
    console.error('Error disconnecting database:', err);
  }
};
