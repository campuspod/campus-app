// Read-only lookups in the ISOLATED E2E database: ids the UI/API create but never return,
// such as hackathon round ids. Refuses any other database. Specs never write through this.
import { MongoClient, ObjectId } from "mongodb";
import { MONGODB_DB, MONGODB_URI, assertIsolated } from "../../e2e-env/config.mjs";

let client;
async function db() {
  assertIsolated(MONGODB_URI);
  client ||= await MongoClient.connect(MONGODB_URI);
  return client.db(MONGODB_DB);
}

export async function findOne(collection, filter, projection) {
  return (await db()).collection(collection).findOne(filter, projection ? { projection } : undefined);
}

export async function count(collection, filter = {}) {
  return (await db()).collection(collection).countDocuments(filter);
}

export const oid = (id) => new ObjectId(String(id));

export async function closeDb() {
  await client?.close();
  client = undefined;
}
