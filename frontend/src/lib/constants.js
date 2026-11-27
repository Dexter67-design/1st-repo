export const REPORT_STATUSES = Object.freeze([
  { value: 'Reported', label: 'Reported', description: 'Awaiting review', color: '#f2aa43', badgeClass: 'bg-amber-50 text-amber-700 ring-amber-200' },
  { value: 'Ongoing', label: 'Ongoing', description: 'Work in progress', color: '#5792ea', badgeClass: 'bg-blue-50 text-blue-700 ring-blue-200' },
  { value: 'Resolved', label: 'Resolved', description: 'Issue fixed', color: '#37ad79', badgeClass: 'bg-emerald-50 text-emerald-700 ring-emerald-200' }
]);

export const REPORT_STATUS_VALUES = Object.freeze(REPORT_STATUSES.map(({ value }) => value));
export const REPORT_STATUS_COUNT_KEYS = Object.freeze({ Reported: 'reported_count', Ongoing: 'ongoing_count', Resolved: 'resolved_count' });
export const PRIORITIES = Object.freeze(['High', 'Medium', 'Low']);

export function buildMonthlySeries(rows = [], now = new Date(), monthCount = 12) {
  if (!Array.isArray(rows) || rows.length === 0 || monthCount < 1) return [];
  const keyed = new Map(rows.map((row) => [String(row.month).slice(0, 7), row]));
  const start = new Date(now.getFullYear(), now.getMonth() - monthCount + 1, 1);
  return Array.from({ length: monthCount }, (_, index) => {
    const date = new Date(start.getFullYear(), start.getMonth() + index, 1);
    const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const row = keyed.get(key) || {};
    return {
      monthKey: key,
      month: new Intl.DateTimeFormat('en', { month: 'short', year: '2-digit' }).format(date),
      total_submitted: Number(row.total_submitted) || 0,
      resolved: Number(row.resolved) || 0,
      unresolved: Number(row.unresolved) || 0
    };
  });
}

export function filterAndPaginate(items = [], query = '', fields = [], page = 1, pageSize = 10) {
  const needle = String(query).trim().toLocaleLowerCase();
  const filtered = items.filter((item) => !needle || fields.some((field) => String(item[field] ?? '').toLocaleLowerCase().includes(needle)));
  const safePageSize = Math.max(1, Number(pageSize) || 10);
  const totalPages = Math.max(1, Math.ceil(filtered.length / safePageSize));
  const currentPage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const start = (currentPage - 1) * safePageSize;
  return { rows: filtered.slice(start, start + safePageSize), filteredCount: filtered.length, page: currentPage, pageSize: safePageSize, totalPages };
}

export function makeNiceTicks(maxValue, targetTickCount = 5) {
  const max = Math.max(0, Number(maxValue) || 0);
  if (max === 0) return [0, 1];
  const roughStep = max / Math.max(1, targetTickCount - 1);
  const magnitude = 10 ** Math.floor(Math.log10(roughStep));
  const fraction = roughStep / magnitude;
  const niceFraction = fraction <= 1 ? 1 : fraction <= 2 ? 2 : fraction <= 5 ? 5 : 10;
  const step = niceFraction * magnitude;
  const top = Math.ceil(max / step) * step;
  const ticks = [];
  for (let tick = 0; tick <= top + step * 1e-9; tick += step) ticks.push(Number(tick.toPrecision(12)));
  return ticks;
}

export function getDisplayName(fullName) {
  const name = String(fullName || '').trim().split(/\s+/)[0];
  if (!name || ['system', 'user', 'unknown', 'classroom'].includes(name.toLocaleLowerCase())) return '';
  return name;
}
