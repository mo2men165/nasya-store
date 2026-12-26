import mongoose from "mongoose";

const g = globalThis as unknown as { _mongo?: Promise<typeof mongoose> };

export function db() {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw new Error("MONGODB_URI is not set. Copy .env.example to .env.local.");
  g._mongo ??= mongoose.connect(uri, { maxPoolSize: 10 }).catch((e) => {
    g._mongo = undefined;
    throw e;
  });
  return g._mongo;
}
