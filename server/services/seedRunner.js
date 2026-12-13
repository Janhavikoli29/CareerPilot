import { connectDB, disconnectDB } from '../config/db.js';
import { SeedService } from './seedService.js';
import dotenv from 'dotenv';

dotenv.config();

const run = async () => {
  try {
    await connectDB();
    await SeedService.seedAll();
    await disconnectDB();
    console.log('Seed runner completed cleanly.');
    process.exit(0);
  } catch (err) {
    console.error('Seed runner failed:', err);
    process.exit(1);
  }
};

run();
