import { Db, MongoClient } from "mongodb";
import { env } from "./config.js";

let client: MongoClient | null = null;
let db: Db | null = null;

export async function getDb(): Promise<Db> {
  if (db) {
    return db;
  }

  if (!client) {
    client = new MongoClient(env.MONGODB_URI, {
      maxPoolSize: 20,
      minPoolSize: 2,
    });
  }

  await client.connect();
  db = client.db(env.MONGODB_DB_NAME);
  return db;
}
