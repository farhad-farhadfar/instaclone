export function uid(prefix: string): string {
  const t = Date.now().toString(36);
  const r = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${t}${r}`;
}

export function formatCount(n: number): string {
  if (!Number.isFinite(n) || n <= 0) return '0';
  if (n < 10_000) return Math.round(n).toLocaleString('en-US');
  if (n < 1_000_000) return `${trimZero((n / 1000).toFixed(1))}K`;
  return `${trimZero((n / 1_000_000).toFixed(1))}M`;
}

function trimZero(s: string): string {
  return s.endsWith('.0') ? s.slice(0, -2) : s;
}

export function timeAgo(ts: number, now: number = Date.now()): string {
  const s = Math.max(0, Math.floor((now - ts) / 1000));
  if (s < 45) return 'now';
  if (s < 3600) return `${Math.max(1, Math.floor(s / 60))}m`;
  if (s < 86_400) return `${Math.max(1, Math.floor(s / 3600))}h`;
  if (s < 7 * 86_400) return `${Math.max(1, Math.floor(s / 86_400))}d`;
  return `${Math.max(1, Math.floor(s / (7 * 86_400)))}w`;
}

export function formatDuration(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${r.toString().padStart(2, '0')}`;
}

export function extractHashtags(text: string): string[] {
  const out = new Set<string>();
  const re = /#([\p{L}\p{N}_]+)/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    out.add(m[1].toLowerCase());
  }
  return [...out];
}

export function extractMentions(text: string): string[] {
  const out = new Set<string>();
  const re = /@([a-z0-9._]+)/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    out.add(m[1].toLowerCase());
  }
  return [...out];
}

export function normalizeUsername(input: string): string {
  return input.trim().replace(/^@+/, '').toLowerCase();
}

export function validateUsername(username: string): boolean {
  return /^[a-z0-9._]{3,24}$/.test(username) && !username.includes('..');
}

export function validatePassword(password: string): boolean {
  return password.length >= 6;
}

export function isValidWebsite(url: string): boolean {
  const v = url.trim();
  if (!v) return true;
  return /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i.test(v.replace(/^https?:\/\//i, ''));
}

/** Truncates without cutting a surrogate pair in half. */
export function clampText(text: string, max: number): string {
  if (text.length <= max) return text;
  let out = text.slice(0, max);
  const last = out.charCodeAt(out.length - 1);
  if (last >= 0xd800 && last <= 0xdbff) out = out.slice(0, -1);
  return out;
}

export function pluralize(count: number, singular: string, plural = `${singular}s`): string {
  return count === 1 ? singular : plural;
}

export function countLabel(n: number, singular: string, plural = `${singular}s`): string {
  return `${formatCount(n)} ${pluralize(n, singular, plural)}`;
}

export function clampNumber(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

/** Splits a caption into plain text, hashtag and mention segments for rendering. */
export type TextToken =
  | { type: 'text'; value: string }
  | { type: 'hashtag'; value: string }
  | { type: 'mention'; value: string };

export function tokenizeCaption(text: string): TextToken[] {
  const tokens: TextToken[] = [];
  const re = /(#[^\s#@]+|@[a-z0-9._]+)/gi;
  let last = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > last) tokens.push({ type: 'text', value: text.slice(last, m.index) });
    const v = m[0];
    if (v.startsWith('#')) tokens.push({ type: 'hashtag', value: v.slice(1) });
    else tokens.push({ type: 'mention', value: v.slice(1) });
    last = m.index + v.length;
  }
  if (last < text.length) tokens.push({ type: 'text', value: text.slice(last) });
  return tokens;
}

export function dayGroup(ts: number, now: number = Date.now()): 'Today' | 'This week' | 'Earlier' {
  const startOfToday = new Date(now);
  startOfToday.setHours(0, 0, 0, 0);
  if (ts >= startOfToday.getTime()) return 'Today';
  if (now - ts < 7 * 86_400_000) return 'This week';
  return 'Earlier';
}
