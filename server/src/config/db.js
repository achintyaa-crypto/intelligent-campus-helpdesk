import mongoose from 'mongoose';
import env from './env.js';
import seedDatabase from '../utils/seeder.js';
import logger from '../utils/logger.js';

let mongodInstance = null;

/**
 * Connect to MongoDB database with Mongoose & Memory Server dev fallback
 */
export const connectDB = async () => {
  let uri = env.MONGODB_URI;

  try {
    // Attempt standard connection first with 3s timeout
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 3000,
      autoIndex: env.isDevelopment,
    });

    logger.info(`✅ MongoDB Connected: ${conn.connection.host}/${conn.connection.name}`);
    await seedDatabase();
    return conn;
  } catch (error) {
    logger.warn(`⚠️ Standard MongoDB connection failed (${error.message}). Checking in-memory database fallback...`);

    // In development mode, spin up MongoDB Memory Server for immediate plug-and-play zero configuration
    if (env.isDevelopment) {
      try {
        const { MongoMemoryServer } = await import('mongodb-memory-server');
        mongodInstance = await MongoMemoryServer.create();
        uri = mongodInstance.getUri();

        logger.info(`✨ Starting In-Memory MongoDB Server at: ${uri}`);
        const conn = await mongoose.connect(uri, {
          autoIndex: true,
        });

        logger.info(`✅ In-Memory MongoDB Connected successfully!`);
        await seedDatabase();
        return conn;
      } catch (memError) {
        logger.error(`❌ In-Memory MongoDB startup failed: ${memError.message}`);
        if (env.isProduction) {
          process.exit(1);
        }
      }
    } else {
      logger.error(`❌ Production MongoDB connection failure: ${error.message}`);
      process.exit(1);
    }
  }
};

export default connectDB;
