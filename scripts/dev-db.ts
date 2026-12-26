/** Local MongoDB with no install: downloads a binary once and keeps its data in .data/. */
import { mkdirSync } from "node:fs";
import { MongoMemoryReplSet } from "mongodb-memory-server";

async function main() {
  mkdirSync(".data", { recursive: true });
  const server = await MongoMemoryReplSet.create({
    replSet: { name: "rs0", count: 1, storageEngine: "wiredTiger" },
    instanceOpts: [{ port: 27027, dbPath: ".data", storageEngine: "wiredTiger" }],
  });
  console.log("MongoDB ready on mongodb://127.0.0.1:27027/nasya?replicaSet=rs0  (Ctrl+C to stop)");
  const stop = async () => { await server.stop({ doCleanup: false }); process.exit(0); };
  process.on("SIGINT", stop);
  process.on("SIGTERM", stop);
}
main().catch((e) => { console.error(e); process.exit(1); });
