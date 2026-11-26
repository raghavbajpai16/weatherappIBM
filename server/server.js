import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { connectDB, disconnectDB } from './config/db.js';
import { createApp } from './app.js';
import { getProviderMode } from './services/weatherService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.join(__dirname, '.env') });

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  try {
    const dbInfo = await connectDB();
    const app = createApp();

    const server = app.listen(PORT, () => {
      console.log(`[SkyCast] Server listening on http://localhost:${PORT}`);
      console.log(`[SkyCast] Database mode: ${dbInfo.mode}`);
      console.log(`[SkyCast] Weather provider mode: ${getProviderMode()}`);
    });

    const shutdown = async () => {
      console.log('\n[SkyCast] Shutting down gracefully...');
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
  } catch (err) {
    console.error('[SkyCast] Failed to start server:', err.message);
    process.exit(1);
  }
}

startServer();
