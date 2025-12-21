import config from './config/index.js';
import connectDB from './config/db.js';
import createApp from './app.js';

/**
 * Server entry point.
 * Connects to MongoDB and starts the Express server.
 */
const startServer = async () => {
  try {
    // Connect to MongoDB
    await connectDB();

    // Create Express app
    const app = createApp();

    // Start listening
    app.listen(config.port, () => {
      console.log(`[Server] Running in ${config.nodeEnv} mode`);
      console.log(`[Server] Listening on http://localhost:${config.port}`);
      console.log(`[Server] API docs available at http://localhost:${config.port}/docs`);
    });
  } catch (error) {
    console.error('[Server] Failed to start:', error.message);
    process.exit(1);
  }
};

// Start the server
startServer();
