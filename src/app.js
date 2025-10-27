import express from 'express';
import compression from 'compression';
import logger from '#config/logger.js';
import helmet from 'helmet';
import morgan from 'morgan';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import authRoutes from '#routes/auth.routes.js';
import securityMiddleware from '#middlewares/security.middleware.js';
import { errorHandler, notFoundHandler } from '#middlewares/error_handler.js';

const app = express();

// Security and performance middlewares
app.use(helmet());
app.use(compression());
app.use(
  cors({
    origin: process.env.ALLOWED_ORIGINS?.split(',') || [
      'http://localhost:3000',
    ],
    credentials: true,
  })
);
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use(cookieParser());

// Security middleware (rate limiting, bot detection, etc.)
app.use(securityMiddleware);

// Logging middleware - only in non-production for performance
if (process.env.NODE_ENV !== 'production') {
  app.use(
    morgan('dev', {
      stream: { write: message => logger.info(message.trim()) },
    })
  );
} else {
  app.use(
    morgan('combined', {
      skip: (req, res) => res.statusCode < 400,
      stream: { write: message => logger.warn(message.trim()) },
    })
  );
}

// Health check endpoint (no rate limiting)
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    environment: process.env.NODE_ENV || 'development',
  });
});

// API status endpoint
app.get('/api', (req, res) => {
  res.status(200).json({
    message: 'Acquisitions API is running',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// Root endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    message: 'Welcome to Acquisitions API',
    documentation: '/api/docs',
    health: '/health',
    version: '1.0.0',
  });
});

app.use('/api/auth', authRoutes);

// Error handling middlewares (must be last)
app.use(notFoundHandler);
app.use(errorHandler);

export default app;
