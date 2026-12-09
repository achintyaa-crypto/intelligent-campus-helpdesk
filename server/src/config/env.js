import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env from server root directory
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const INSECURE_DEFAULT_SECRET = 'dev_jwt_secret_key_change_in_production_32char_min';

/**
 * Structured Environment Configuration
 */
export const env = {
  // Application & Runtime
  NODE_ENV: process.env.NODE_ENV || 'development',
  PORT: parseInt(process.env.PORT || '5000', 10),
  CLIENT_URL: process.env.CLIENT_URL || 'http://localhost:5173',

  // Database Connection
  MONGODB_URI: process.env.MONGODB_URI || 'mongodb://localhost:27017/smart_support_tickets',

  // JWT Security
  JWT_SECRET: process.env.JWT_SECRET || INSECURE_DEFAULT_SECRET,
  JWT_EXPIRE: process.env.JWT_EXPIRE || '7d',

  // Hugging Face AI / Automated Triage
  HUGGINGFACE_API_KEY: process.env.HUGGINGFACE_API_KEY || '',
  HUGGINGFACE_MODEL_URL:
    process.env.HUGGINGFACE_MODEL_URL ||
    'https://router.huggingface.co/hf-inference/models/facebook/bart-large-mnli',

  // Cloudinary Object Storage
  CLOUDINARY_CLOUD_NAME: process.env.CLOUDINARY_CLOUD_NAME || '',
  CLOUDINARY_API_KEY: process.env.CLOUDINARY_API_KEY || '',
  CLOUDINARY_API_SECRET: process.env.CLOUDINARY_API_SECRET || '',

  // SMTP Email Configuration
  SMTP_HOST: process.env.SMTP_HOST || 'smtp.gmail.com',
  SMTP_PORT: parseInt(process.env.SMTP_PORT || '587', 10),
  SMTP_USER: process.env.SMTP_USER || '',
  SMTP_PASS: process.env.SMTP_PASS || '',
  EMAIL_FROM: process.env.EMAIL_FROM || 'Campus Helpdesk <no-reply@campushelpdesk.edu>',

  // File Upload Limits
  MAX_FILE_SIZE: parseInt(process.env.MAX_FILE_SIZE || '10485760', 10), // 10MB default
  UPLOAD_PATH: process.env.UPLOAD_PATH || 'uploads',

  // Helper flags
  isProduction: process.env.NODE_ENV === 'production',
  isDevelopment: process.env.NODE_ENV !== 'production',
};

/**
 * Validates environment variables on application startup.
 * Throws a fatal error and terminates process in production if required variables are missing or insecure.
 */
export function validateEnv() {
  const errors = [];
  const warnings = [];

  if (env.isProduction) {
    // 1. Production JWT Secret must be custom and >= 32 characters
    if (!process.env.JWT_SECRET || process.env.JWT_SECRET === INSECURE_DEFAULT_SECRET) {
      errors.push('CRITICAL: JWT_SECRET must be set to a secure, custom 32+ character key in production.');
    } else if (process.env.JWT_SECRET.length < 32) {
      errors.push('CRITICAL: JWT_SECRET must be at least 32 characters long for cryptographic security.');
    }

    // 2. Production Database URI must be specified
    if (!process.env.MONGODB_URI) {
      errors.push('CRITICAL: MONGODB_URI must be provided for production database connection (e.g. MongoDB Atlas).');
    }

    // 3. Production Frontend URL must be specified
    if (!process.env.CLIENT_URL || process.env.CLIENT_URL.includes('localhost')) {
      warnings.push('NOTICE: CLIENT_URL is pointed to localhost or not explicitly set for production CORS.');
    }
  } else {
    // Development Mode Diagnostics
    if (!env.HUGGINGFACE_API_KEY) {
      warnings.push('HUGGINGFACE_API_KEY is not set. Rule-based heuristic NLP fallback will triage incoming tickets.');
    }
    if (!env.SMTP_USER || !env.SMTP_PASS) {
      warnings.push('SMTP credentials not provided. Email dispatches will log notifications to console.');
    }
    if (!env.CLOUDINARY_CLOUD_NAME) {
      warnings.push('CLOUDINARY credentials not set. Ticket attachments will use local server disk storage.');
    }
  }

  // Print warnings
  warnings.forEach((warn) => {
    console.warn(`\x1b[33m[CONFIG WARNING]\x1b[0m ${warn}`);
  });

  // Fail fast on fatal errors in production
  if (errors.length > 0) {
    console.error('\n\x1b[41m\x1b[37m FATAL CONFIGURATION ERROR \x1b[0m');
    errors.forEach((err) => {
      console.error(`\x1b[31m  ✖ ${err}\x1b[0m`);
    });
    console.error('\nPlease configure required environment variables in your server environment before starting.\n');
    process.exit(1);
  }
}

export default env;
