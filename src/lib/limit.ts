import "server-only";
import { headers } from "next/headers";
import { db } from "./db";
import { HitModel } from "./models";

/** Fixed-window limiter in Mongo. Returns true while the caller is within the limit. */
export async function allow(key: string, max: number, seconds: number) {
  await db();
  const window = Math.floor(Date.now() / (seconds * 1000));
  const doc = await HitModel.findOneAndUpdate(
    { _id: `${key}:${window}` },
    { $inc: { count: 1 }, $setOnInsert: { expiresAt: new Date((window + 1) * seconds * 1000) } },
    { upsert: true, returnDocument: "after" },
  );
  return doc.count <= max;
}

export async function clientIp() {
  return (await headers()).get("x-forwarded-for")?.split(",")[0].trim() || "local";
}
