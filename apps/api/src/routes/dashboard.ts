import { Router } from "express";
import { getDb } from "../lib/db.js";
import { getDateRange } from "../lib/date-range.js";

export const dashboardRouter = Router();

dashboardRouter.get("/overview", async (req, res) => {
  const db = await getDb();
  const { start, end } = getDateRange(req.query as Record<string, unknown>);

  const [generatedTokens, approvals, rejections, avgValidationResult] = await Promise.all([
    db.collection("tokens").countDocuments({ createdAt: { $gte: start, $lte: end } }),
    db.collection("tokenValidations").countDocuments({
      requestedAt: { $gte: start, $lte: end },
      decision: "approved",
    }),
    db.collection("tokenValidations").countDocuments({
      requestedAt: { $gte: start, $lte: end },
      decision: "rejected",
    }),
    db
      .collection("tokenValidations")
      .aggregate([
        {
          $match: {
            requestedAt: { $gte: start, $lte: end },
          },
        },
        {
          $project: {
            durationMinutes: {
              $divide: [{ $subtract: ["$validatedAt", "$requestedAt"] }, 1000 * 60],
            },
          },
        },
        {
          $group: {
            _id: null,
            avgValidationMinutes: { $avg: "$durationMinutes" },
          },
        },
      ])
      .toArray(),
  ]);

  const approvalRate = generatedTokens === 0 ? 0 : approvals / Math.max(approvals + rejections, 1);

  res.json({
    generatedTokens,
    approvals,
    rejections,
    approvalRate,
    avgValidationMinutes: avgValidationResult[0]?.avgValidationMinutes ?? 0,
  });
});

dashboardRouter.get("/tokens/timeseries", async (req, res) => {
  const db = await getDb();
  const { start, end } = getDateRange(req.query as Record<string, unknown>);

  const data = await db
    .collection("tokenUsageEvents")
    .aggregate([
      {
        $match: {
          eventAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: {
            day: { $dateToString: { format: "%Y-%m-%d", date: "$eventAt" } },
            eventType: "$eventType",
          },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: "$_id.day",
          generated: {
            $sum: {
              $cond: [{ $eq: ["$_id.eventType", "generated"] }, "$count", 0],
            },
          },
          used: {
            $sum: {
              $cond: [{ $eq: ["$_id.eventType", "used"] }, "$count", 0],
            },
          },
          validated: {
            $sum: {
              $cond: [{ $eq: ["$_id.eventType", "validated"] }, "$count", 0],
            },
          },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          day: "$_id",
          generated: 1,
          used: 1,
          validated: 1,
        },
      },
    ])
    .toArray();

  res.json(data);
});

dashboardRouter.get("/validations/by-procedure", async (req, res) => {
  const db = await getDb();
  const { start, end } = getDateRange(req.query as Record<string, unknown>);

  const data = await db
    .collection("tokenValidations")
    .aggregate([
      {
        $match: {
          requestedAt: { $gte: start, $lte: end },
        },
      },
      {
        $group: {
          _id: {
            procedureCode: "$procedureCode",
            decision: "$decision",
          },
          count: { $sum: 1 },
        },
      },
      {
        $group: {
          _id: "$_id.procedureCode",
          approved: {
            $sum: {
              $cond: [{ $eq: ["$_id.decision", "approved"] }, "$count", 0],
            },
          },
          rejected: {
            $sum: {
              $cond: [{ $eq: ["$_id.decision", "rejected"] }, "$count", 0],
            },
          },
        },
      },
      { $sort: { approved: -1 } },
      { $limit: 8 },
      {
        $project: {
          _id: 0,
          procedureCode: "$_id",
          approved: 1,
          rejected: 1,
        },
      },
    ])
    .toArray();

  res.json(data);
});

dashboardRouter.get("/validations/rejection-reasons", async (req, res) => {
  const db = await getDb();
  const { start, end } = getDateRange(req.query as Record<string, unknown>);

  const data = await db
    .collection("tokenValidations")
    .aggregate([
      {
        $match: {
          requestedAt: { $gte: start, $lte: end },
          decision: "rejected",
        },
      },
      {
        $group: {
          _id: "$rejectionReason",
          count: { $sum: 1 },
        },
      },
      { $sort: { count: -1 } },
      { $limit: 6 },
      {
        $project: {
          _id: 0,
          reason: { $ifNull: ["$_id", "Not provided"] },
          count: 1,
        },
      },
    ])
    .toArray();

  res.json(data);
});

dashboardRouter.get("/events/channel-distribution", async (req, res) => {
  const db = await getDb();
  const { start, end } = getDateRange(req.query as Record<string, unknown>);

  const data = await db
    .collection("tokenUsageEvents")
    .aggregate([
      {
        $match: {
          eventAt: { $gte: start, $lte: end },
          eventType: "used",
        },
      },
      {
        $group: {
          _id: "$channel",
          count: { $sum: 1 },
        },
      },
      {
        $project: {
          _id: 0,
          channel: "$_id",
          count: 1,
        },
      },
    ])
    .toArray();

  res.json(data);
});
