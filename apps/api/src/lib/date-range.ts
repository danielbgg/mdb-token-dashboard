export function getDateRange(query: Record<string, unknown>): { start: Date; end: Date } {
  const end = typeof query.end === "string" ? new Date(query.end) : new Date();
  const defaultStart = new Date(end);
  defaultStart.setDate(defaultStart.getDate() - 30);

  const start = typeof query.start === "string" ? new Date(query.start) : defaultStart;

  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return { start: defaultStart, end: new Date() };
  }

  return { start, end };
}
