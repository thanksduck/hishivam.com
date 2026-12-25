const rtf = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const STEPS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 31_536_000],
  ["month", 2_592_000],
  ["week", 604_800],
  ["day", 86_400],
  ["hour", 3_600],
  ["minute", 60],
];

/** "3 minutes ago", "in 6 days". */
export function ago(d: Date | string | number) {
  const s = (new Date(d).getTime() - Date.now()) / 1000;
  for (const [unit, size] of STEPS)
    if (Math.abs(s) >= size) return rtf.format(Math.round(s / size), unit);
  return Math.abs(s) < 10 ? "just now" : rtf.format(Math.round(s), "second");
}

const dtf = new Intl.DateTimeFormat("en-IN", {
  dateStyle: "medium",
  timeStyle: "short",
});
export const dateTime = (d: Date | string | number) => dtf.format(new Date(d));

/** A date as the browser-local value of <input type="datetime-local">. */
export function localInput(d: Date | string | number) {
  const x = new Date(d);
  return new Date(x.getTime() - x.getTimezoneOffset() * 60_000)
    .toISOString()
    .slice(0, 16);
}

/** "20261215-190520" (UTC) → a local date. */
export function releaseDate(id: string) {
  const m = id.match(/^(\d{4})(\d{2})(\d{2})-(\d{2})(\d{2})(\d{2})/);
  return m
    ? dateTime(Date.UTC(+m[1]!, +m[2]! - 1, +m[3]!, +m[4]!, +m[5]!, +m[6]!))
    : id;
}

export const ms = (n?: number | null) =>
  n == null ? "–" : n < 1000 ? `${n} ms` : `${(n / 1000).toFixed(1)} s`;

export const fileSize = (bytes: number) =>
  bytes < 1000
    ? `${bytes} B`
    : bytes < 1_000_000
      ? `${Math.round(bytes / 1000)} KB`
      : `${(bytes / 1_000_000).toFixed(1)} MB`;

/** A friendly label for a stored user agent: "Chrome on macOS". */
export function device(ua: string | null) {
  if (!ua) return "Unknown device";
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /Firefox\//.test(ua)
        ? "Firefox"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Safari\//.test(ua)
            ? "Safari"
            : /curl|bun|node/i.test(ua)
              ? "Script"
              : "Browser";
  const os = /iPhone|iPad/.test(ua)
    ? "iOS"
    : /Android/.test(ua)
      ? "Android"
      : /Mac OS X/.test(ua)
        ? "macOS"
        : /Windows/.test(ua)
          ? "Windows"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  return os ? `${browser} on ${os}` : browser;
}
