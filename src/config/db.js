import mongoose from 'mongoose';
import config from './index.js';

/**
 * MongoDB connection with retry logic.
 * Attempts to connect up to MAX_RETRIES times with a delay between attempts.
 */
const MAX_RETRIES = 5;
const RETRY_DELAY_MS = 5000;

/**
 * Connects to MongoDB with automatic retry on failure.
 * @returns {Promise<void>}
 */
const connectDB = async () => {
  let retries = 0;

  while (retries < MAX_RETRIES) {
    try {
      console.log(`[DB] Attempting to connect to MongoDB... (attempt ${retries + 1}/${MAX_RETRIES})`);

      await mongoose.connect(config.mongoUri);

      console.log('[DB] MongoDB connected successfully');
      return;
    } catch (error) {
      retries += 1;
      console.error(`[DB] Connection failed: ${error.message}`);

      if (retries >= MAX_RETRIES) {
        console.error('[DB] Max retries reached. Exiting...');
        process.exit(1);
      }

      console.log(`[DB] Retrying in ${RETRY_DELAY_MS / 1000} seconds...`);
      await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
    }
  }
};

// Handle connection events for logging
mongoose.connection.on('disconnected', () => {
  console.log('[DB] MongoDB disconnected');
});

mongoose.connection.on('error', (err) => {
  console.error(`[DB] MongoDB error: ${err.message}`);
});

export default connectDB;
