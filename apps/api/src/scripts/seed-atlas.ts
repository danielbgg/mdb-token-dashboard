import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";
import { loadEnv } from "../lib/load-env.js";

loadEnv();

const MONGODB_URI = process.env.MONGODB_URI;
const MONGODB_DB_NAME = process.env.MONGODB_DB_NAME;

if (!MONGODB_URI || !MONGODB_DB_NAME) {
  console.error("MONGODB_URI and MONGODB_DB_NAME are required to seed Atlas data.");
  process.exit(1);
}

const atlasUri = MONGODB_URI;
const atlasDbName = MONGODB_DB_NAME;

const procedures = [
  "CONSULTA_CLINICA",
  "EXAME_SANGUE",
  "ULTRASSOM",
  "FISIOTERAPIA",
  "CARDIOLOGIA",
  "DERMATOLOGIA",
  "ORTOPEDIA",
  "ODONTOLOGIA",
];

const rejectionReasons = [
  "Coverage limit exceeded",
  "Incomplete beneficiary data",
  "Expired token",
  "Provider not authorized",
  "Pending prior authorization",
];

const channels = ["web", "mobile", "api"] as const;

function randomInt(max: number): number {
  return Math.floor(Math.random() * max);
}

function weightedDecision(procedureCode: string): "approved" | "rejected" {
  const highApproval = new Set(["CONSULTA_CLINICA", "EXAME_SANGUE", "FISIOTERAPIA"]);
  const threshold = highApproval.has(procedureCode) ? 0.88 : 0.74;
  return Math.random() < threshold ? "approved" : "rejected";
}

function randomDateInLast30Days(): Date {
  const now = new Date();
  const past = new Date(now);
  past.setDate(now.getDate() - 30);

  const t = past.getTime() + Math.random() * (now.getTime() - past.getTime());
  const d = new Date(t);

  // Bias toward business hours for realism.
  if (Math.random() < 0.65) {
    d.setHours(8 + randomInt(11), randomInt(60), randomInt(60), 0);
  }

  return d;
}

async function run(): Promise<void> {
  const client = new MongoClient(atlasUri, { maxPoolSize: 20 });
  await client.connect();

  try {
    const db = client.db(atlasDbName);
    const tokensCollection = db.collection("tokens");
    const validationsCollection = db.collection("tokenValidations");
    const eventsCollection = db.collection("tokenUsageEvents");

    await Promise.all([
      tokensCollection.deleteMany({}),
      validationsCollection.deleteMany({}),
      eventsCollection.deleteMany({}),
    ]);

    const totalEvents = 5000;
    const tokenDocs: Array<Record<string, unknown>> = [];
    const validationDocs: Array<Record<string, unknown>> = [];
    const eventDocs: Array<Record<string, unknown>> = [];

    for (let i = 0; i < totalEvents; i += 1) {
      const tokenId = randomUUID();
      const createdAt = randomDateInLast30Days();
      const usedAt = new Date(createdAt.getTime() + (5 + randomInt(360)) * 60 * 1000);
      const validatedAt = new Date(usedAt.getTime() + (1 + randomInt(20)) * 60 * 1000);
      const procedureCode = procedures[randomInt(procedures.length)];
      const decision = weightedDecision(procedureCode);
      const rejectionReason = decision === "rejected" ? rejectionReasons[randomInt(rejectionReasons.length)] : null;
      const channel = channels[randomInt(channels.length)];

      tokenDocs.push({
        tokenId,
        beneficiaryId: `BEN-${100000 + randomInt(900000)}`,
        createdAt,
        expiresAt: new Date(createdAt.getTime() + 24 * 60 * 60 * 1000),
        status: decision === "approved" ? "validated" : "rejected",
      });

      validationDocs.push({
        tokenId,
        procedureCode,
        requestedAt: usedAt,
        validatedAt,
        decision,
        rejectionReason,
      });

      eventDocs.push(
        {
          tokenId,
          channel,
          eventType: "generated",
          eventAt: createdAt,
          metadata: { source: "demo-seed" },
        },
        {
          tokenId,
          channel,
          eventType: "used",
          eventAt: usedAt,
          metadata: { source: "demo-seed" },
        },
        {
          tokenId,
          channel,
          eventType: "validated",
          eventAt: validatedAt,
          metadata: { source: "demo-seed", decision },
        },
      );
    }

    await Promise.all([
      tokensCollection.insertMany(tokenDocs),
      validationsCollection.insertMany(validationDocs),
      eventsCollection.insertMany(eventDocs),
    ]);

    await Promise.all([
      tokensCollection.createIndex({ createdAt: 1 }),
      tokensCollection.createIndex({ status: 1 }),
      validationsCollection.createIndex({ requestedAt: 1 }),
      validationsCollection.createIndex({ decision: 1 }),
      validationsCollection.createIndex({ procedureCode: 1 }),
      eventsCollection.createIndex({ eventAt: 1 }),
      eventsCollection.createIndex({ channel: 1 }),
      eventsCollection.createIndex({ eventType: 1 }),
    ]);

    console.log(`Seed completed for Atlas database ${atlasDbName}`);
    console.log(`Inserted ${tokenDocs.length} tokens, ${validationDocs.length} validations, ${eventDocs.length} usage events`);
  } finally {
    await client.close();
  }
}

run().catch((error) => {
  console.error("Seed failed", error);
  process.exit(1);
});
