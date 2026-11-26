import express from 'express';
import cors from 'cors';
import authRoutes from './routes/auth.js';
import weatherRoutes from './routes/weather.js';
import favoritesRoutes from './routes/favorites.js';
import historyRoutes from './routes/history.js';
import { getDbMode } from './config/db.js';
import { getProviderMode } from './services/weatherService.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  const allowedOrigins = (
    process.env.CLIENT_ORIGIN || 'http://localhost:5173,http://127.0.0.1:5173'
  )
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);

  app.use(
    cors({
      origin(origin, callback) {
        if (!origin || allowedOrigins.includes(origin) || allowedOrigins.includes('*')) {
          return callback(null, true);
        }
        return callback(new Error('CORS origin not allowed'));
      },
      credentials: true,
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.status(200).json({
      success: true,
      status: 'ok',
      service: 'SkyCast API',
      databaseMode: getDbMode(),
      weatherProviderMode: getProviderMode(),
      timestamp: new Date().toISOString(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/weather', weatherRoutes);
  app.use('/api/favorites', favoritesRoutes);
  app.use('/api/history', historyRoutes);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
