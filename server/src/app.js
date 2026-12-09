import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import path from 'path';
import { fileURLToPath } from 'url';

import env from './config/env.js';
import apiRouter from './routes/index.js';
import { apiLimiter } from './middleware/rateLimitMiddleware.js';
import { notFoundHandler } from './middleware/notFoundHandler.js';
import { errorHandler } from './middleware/errorHandler.js';
import { sendSuccess } from './utils/apiResponse.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

// Security HTTP Headers
app.use(helmet());

// CORS Whitelisting
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (mobile apps, curl, server-to-server)
      if (!origin) return callback(null, true);
      const allowedOrigins = [env.CLIENT_URL, 'http://localhost:5173', 'http://127.0.0.1:5173'];
      if (
        allowedOrigins.includes(origin) ||
        origin.endsWith('.vercel.app') ||
        origin.endsWith('.onrender.com') ||
        env.isDevelopment
      ) {
        return callback(null, true);
      }
      return callback(new Error(`CORS Policy: Request from unauthorized origin [${origin}] blocked.`));
    },
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  })
);

// HTTP Request Logging
if (env.isDevelopment) {
  app.use(morgan('dev'));
} else {
  app.use(morgan('combined'));
}

// Body Parsing Middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static Assets (Attachments / Uploads)
const uploadDirectory = path.resolve(__dirname, '..', env.UPLOAD_PATH);
app.use('/uploads', express.static(uploadDirectory));

// Root Welcome Route
app.get('/', (req, res) => {
  sendSuccess(res, 200, 'Campus Helpdesk & Support Ticket Management System API', {
    version: '1.0.0',
    environment: env.NODE_ENV,
    healthCheck: '/api/health',
  });
});

// Master API Routes with General Rate Limiter
app.use('/api', apiLimiter, apiRouter);

// 404 Route Handler
app.use(notFoundHandler);

// Centralized Error Handling Middleware
app.use(errorHandler);

export default app;
