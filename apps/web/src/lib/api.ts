export type OverviewResponse = {
  generatedTokens: number;
  approvals: number;
  rejections: number;
  approvalRate: number;
  avgValidationMinutes: number;
};

export type TimeseriesPoint = {
  day: string;
  generated: number;
  used: number;
  validated: number;
};

export type ProcedureBreakdown = {
  procedureCode: string;
  approved: number;
  rejected: number;
};

export type RejectionReason = {
  reason: string;
  count: number;
};

export type ChannelDistribution = {
  channel: string;
  count: number;
};

export type DashboardResponse = {
  overview: OverviewResponse;
  timeseries: TimeseriesPoint[];
  procedures: ProcedureBreakdown[];
  rejectionReasons: RejectionReason[];
  channelDistribution: ChannelDistribution[];
};

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:4000";

async function fetchFromApi<T>(path: string, start: string, end: string): Promise<T> {
  const params = new URLSearchParams({ start, end });
  const response = await fetch(`${API_BASE_URL}${path}?${params.toString()}`);

  if (!response.ok) {
    throw new Error(`Failed to fetch ${path}`);
  }

  return (await response.json()) as T;
}

export function fetchOverview(start: string, end: string): Promise<OverviewResponse> {
  return fetchFromApi<OverviewResponse>("/api/overview", start, end);
}

export function fetchTimeseries(start: string, end: string): Promise<TimeseriesPoint[]> {
  return fetchFromApi<TimeseriesPoint[]>("/api/tokens/timeseries", start, end);
}

export function fetchValidationsByProcedure(start: string, end: string): Promise<ProcedureBreakdown[]> {
  return fetchFromApi<ProcedureBreakdown[]>("/api/validations/by-procedure", start, end);
}

export function fetchRejectionReasons(start: string, end: string): Promise<RejectionReason[]> {
  return fetchFromApi<RejectionReason[]>("/api/validations/rejection-reasons", start, end);
}

export function fetchChannelDistribution(start: string, end: string): Promise<ChannelDistribution[]> {
  return fetchFromApi<ChannelDistribution[]>("/api/events/channel-distribution", start, end);
}
