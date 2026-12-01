import "server-only";
import { MongoClient } from "mongodb";

/** One client per process (survives dev hot reloads). */
const globalRef = globalThis;

/** @returns {MongoClient | null} */
export function getMongoClient() {
  const uri = process.env.MONGODB_URI;
  if (!uri) return null;
  if (!globalRef.__campuspodMongo) {
    globalRef.__campuspodMongo = new MongoClient(uri, {
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
      appName: "campus-pod",
    });
  }
  return globalRef.__campuspodMongo;
}

/** @returns {import("mongodb").Db | null} null when MONGODB_URI is not configured. */
export function getDb() {
  const client = getMongoClient();
  if (!client) return null;
  return client.db(process.env.MONGODB_DB || undefined);
}
