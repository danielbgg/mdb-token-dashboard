import express from "express";
import cors from "cors";
import { dashboardRouter } from "./routes/dashboard.js";
import { env } from "./lib/config.js";

const app = express();

app.use(cors({ origin: env.CORS_ORIGIN }));
app.use(express.json());

app.get("/health", (_req, res) => {
  res.json({ ok: true, service: "healthpass-api" });
});

app.use("/api", dashboardRouter);

app.listen(env.API_PORT, () => {
  console.log(`HealthPass API running on port ${env.API_PORT}`);
});
