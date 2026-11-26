import mongoose from 'mongoose';

let memoryServer = null;
let activeMode = 'unconnected';

/**
 * Connects Mongoose to MongoDB.
 * Supports direct MONGO_URI connection and automatic fallback to mongodb-memory-server
 * when USE_IN_MEMORY_DB=auto (and local MongoDB is unavailable) or USE_IN_MEMORY_DB=true.
 */
export async function connectDB(uriOverride = null) {
  if (mongoose.connection.readyState === 1) {
    return { mode: activeMode, uri: mongoose.connection.client?.s?.url || '' };
  }

  const useMemory = (process.env.USE_IN_MEMORY_DB || 'auto').toLowerCase();
  const mongoUri = uriOverride || process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/skycast';

  if (useMemory === 'true') {
    return await connectInMemory();
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 3000,
    });
    activeMode = 'mongodb';
    return { mode: activeMode, uri: mongoUri };
  } catch (err) {
    if (useMemory === 'auto') {
      console.warn(
        `[DB] Could not connect to ${mongoUri} (${err.message}). Starting in-memory MongoDB for local/demo execution.`
      );
      return await connectInMemory();
    }
    throw err;
  }
}

async function connectInMemory() {
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  if (!memoryServer) {
    memoryServer = await MongoMemoryServer.create();
  }
  const memUri = memoryServer.getUri('skycast');
  await mongoose.connect(memUri);
  activeMode = 'mongodb-memory-server';
  return { mode: activeMode, uri: memUri };
}

export function getDbMode() {
  return activeMode;
}

export async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
  activeMode = 'unconnected';
}
