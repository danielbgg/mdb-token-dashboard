import { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from "recharts";
import {
  fetchChannelDistribution,
  fetchOverview,
  fetchRejectionReasons,
  fetchTimeseries,
  fetchValidationsByProcedure,
} from "./lib/api";
import type { DashboardResponse } from "./lib/api";
import "./App.css";

const chartColors = ["#005f73", "#bb3e03", "#0a9396", "#ca6702"];

function formatPercent(value: number): string {
  return `${(value * 100).toFixed(1)}%`;
}

function App() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [days, setDays] = useState(30);

  const atlasEmbedUrl = import.meta.env.VITE_ATLAS_CHART_EMBED_URL as string | undefined;

  useEffect(() => {
    async function loadDashboard(): Promise<void> {
      setLoading(true);
      setError(null);
      const end = new Date();
      const start = new Date(end);
      start.setDate(end.getDate() - days);

      const startIso = start.toISOString();
      const endIso = end.toISOString();

      try {
        const [overview, timeseries, procedures, rejectionReasons, channelDistribution] = await Promise.all([
          fetchOverview(startIso, endIso),
          fetchTimeseries(startIso, endIso),
          fetchValidationsByProcedure(startIso, endIso),
          fetchRejectionReasons(startIso, endIso),
          fetchChannelDistribution(startIso, endIso),
        ]);

        setData({ overview, timeseries, procedures, rejectionReasons, channelDistribution });
      } catch (loadError) {
        const message = loadError instanceof Error ? loadError.message : "Could not load dashboard";
        setError(message);
      } finally {
        setLoading(false);
      }
    }

    void loadDashboard();
  }, [days]);

  const summaryCards = useMemo(() => {
    if (!data) {
      return [];
    }

    return [
      { label: "Generated Tokens", value: data.overview.generatedTokens.toLocaleString() },
      { label: "Approvals", value: data.overview.approvals.toLocaleString() },
      { label: "Rejections", value: data.overview.rejections.toLocaleString() },
      { label: "Approval Rate", value: formatPercent(data.overview.approvalRate) },
      {
        label: "Avg Validation Time",
        value: `${data.overview.avgValidationMinutes.toFixed(1)} min`,
      },
    ];
  }, [data]);

  return (
    <main className="dashboard-root">
      <header className="topbar">
        <div>
          <p className="eyebrow">HealthPass Demo</p>
          <h1>Token Generation and Utilization Dashboard</h1>
          <p className="subtitle">Synthetic data for operational validation flows using MongoDB Atlas</p>
        </div>

        <label className="filter-pill" htmlFor="period">
          Time window
          <select
            id="period"
            value={days}
            onChange={(event) => setDays(Number(event.target.value))}
            aria-label="Select dashboard period"
          >
            <option value={7}>Last 7 days</option>
            <option value={14}>Last 14 days</option>
            <option value={30}>Last 30 days</option>
          </select>
        </label>
      </header>

      {loading && <section className="state-panel">Loading dashboard metrics...</section>}
      {error && <section className="state-panel error">{error}</section>}

      {!loading && !error && data && (
        <>
          <section className="cards-grid">
            {summaryCards.map((card) => (
              <article className="metric-card" key={card.label}>
                <h2>{card.label}</h2>
                <strong>{card.value}</strong>
              </article>
            ))}
          </section>

          <section className="grid-2">
            <article className="panel">
              <h3>Token Lifecycle by Day</h3>
              <ResponsiveContainer width="100%" height={280}>
                <LineChart data={data.timeseries}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="day" />
                  <YAxis />
                  <Tooltip />
                  <Line type="monotone" dataKey="generated" stroke="#005f73" strokeWidth={2} />
                  <Line type="monotone" dataKey="used" stroke="#0a9396" strokeWidth={2} />
                  <Line type="monotone" dataKey="validated" stroke="#bb3e03" strokeWidth={2} />
                </LineChart>
              </ResponsiveContainer>
            </article>

            <article className="panel">
              <h3>Usage by Channel</h3>
              <ResponsiveContainer width="100%" height={280}>
                <PieChart>
                  <Pie data={data.channelDistribution} dataKey="count" nameKey="channel" outerRadius={96}>
                    {data.channelDistribution.map((entry, index) => (
                      <Cell key={entry.channel} fill={chartColors[index % chartColors.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </article>
          </section>

          <section className="grid-2">
            <article className="panel">
              <h3>Approvals by Procedure</h3>
              <ResponsiveContainer width="100%" height={300}>
                <BarChart data={data.procedures}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis dataKey="procedureCode" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="approved" fill="#0a9396" />
                  <Bar dataKey="rejected" fill="#bb3e03" />
                </BarChart>
              </ResponsiveContainer>
            </article>

            <article className="panel">
              <h3>Rejection Reasons</h3>
              <ul className="reason-list">
                {data.rejectionReasons.length === 0 && <li>No rejections in selected period</li>}
                {data.rejectionReasons.map((reason) => (
                  <li key={reason.reason}>
                    <span>{reason.reason}</span>
                    <strong>{reason.count}</strong>
                  </li>
                ))}
              </ul>
            </article>
          </section>

          <section className="panel atlas-panel">
            <h3>Atlas Charts Embedded View</h3>
            {!atlasEmbedUrl && (
              <p>
                Configure <code>VITE_ATLAS_CHART_EMBED_URL</code> in your environment to render Atlas Charts
                directly in this dashboard.
              </p>
            )}
            {atlasEmbedUrl && (
              <iframe
                title="HealthPass Atlas Chart"
                src={atlasEmbedUrl}
                className="atlas-frame"
                loading="lazy"
              />
            )}
          </section>
        </>
      )}
    </main>
  );
}

export default App;
