const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 });
const compact = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 1 });

export const formatCurrency = (n: number) => currency.format(n);
export const formatCompactCurrency = (n: number) => compact.format(n);

export function formatDate(iso: string): string {
  // Date-only strings are parsed as UTC; pin to local midnight to avoid off-by-one.
  const d = iso.length === 10 ? new Date(`${iso}T00:00:00`) : new Date(iso);
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
}

export function formatRelative(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.round(diff / 60_000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.round(hours / 24);
  if (days < 7) return `${days}d ago`;
  return formatDate(iso);
}

const aed = new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED', maximumFractionDigits: 0 });
const aedCompact = new Intl.NumberFormat('en-AE', { style: 'currency', currency: 'AED', notation: 'compact', maximumFractionDigits: 1 });
/** The UAE dirham sign (U+20C3). The app ships a one-glyph web font for it (public/fonts/dirham-official.woff2), since few fonts have it yet. */
export const DIRHAM = '\u20C3';
const toSign = (s: string) => s.replace(/AED\s*/, `${DIRHAM}\u202F`);
/** Amounts on screen: the dirham sign, e.g. "⃃ 5,510" */
export const formatAED = (n: number) => toSign(aed.format(n));
export const formatAEDCompact = (n: number) => toSign(aedCompact.format(n));
/** Amounts in plain text that leaves the app (PDF, emails, AI prompts): "AED 5,510" */
export const formatAEDText = (n: number) => aed.format(n);

/** "in 3 days", "today", "2 days overdue" */
export function formatDue(iso: string): string {
  const d = Math.round((new Date(iso).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86400_000);
  if (d === 0) return 'Due today';
  if (d === 1) return 'Due tomorrow';
  if (d > 1) return `Due in ${d} days`;
  return `${-d} day${d === -1 ? '' : 's'} overdue`;
}
