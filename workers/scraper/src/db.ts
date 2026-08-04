import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI;

export async function connectDB(): Promise<typeof mongoose> {
  if (mongoose.connection.readyState === 1) return mongoose;
  if (!MONGODB_URI) {
    throw new Error("MONGODB_URI is not set — check workers/scraper/.env against .env.example");
  }
  return mongoose.connect(MONGODB_URI);
}
