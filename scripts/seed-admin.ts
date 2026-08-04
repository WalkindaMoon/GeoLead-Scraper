import { config } from "dotenv";
config({ path: ".env.local" });

import { connectDB } from "../lib/db";
import User from "../models/User";
import { hashPassword } from "../lib/auth/password";
import mongoose from "mongoose";

async function main() {
  const email = process.env.SEED_ADMIN_EMAIL;
  const password = process.env.SEED_ADMIN_PASSWORD;

  if (!email || !password) {
    console.error(
      "Set SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD in .env.local before running this script."
    );
    process.exit(1);
  }

  await connectDB();

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    console.log(`User ${email} already exists (role: ${existing.role}) — nothing to do.`);
    await mongoose.disconnect();
    process.exit(0);
  }

  const passwordHash = await hashPassword(password);
  const admin = await User.create({
    email: email.toLowerCase(),
    passwordHash,
    role: "admin",
    status: "active",
    name: "Admin",
  });

  console.log(`Created admin user: ${admin.email} (${admin.id})`);
  await mongoose.disconnect();
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
