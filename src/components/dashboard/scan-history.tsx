"use client";

import { useMemo, useState } from "react";
import { ScanLine } from "lucide-react";
import type { ScanBucket, ScanHistory } from "~/server/scans/history";
import { cn } from "~/lib/utils";

const RANGES = [7, 30, 90] as const;
type Range = (typeof RANGES)[number];

const DAY = 24 * 60 * 60 * 1000;
const dayKey = (d: Date) => d.toLocaleDateString("en-CA"); // YYYY-MM-DD in the viewer's time zone
const deviceLabel = { phone: "Phone", tablet: "Tablet", computer: "Computer" } as const;
const regionNames = typeof Intl !== "undefined" ? new Intl.DisplayNames(["en"], { type: "region" }) : null;
const countryLabel = (c: string | null) => (c ? (regionNames?.of(c) ?? c) : "Unknown");
const fmtDay = (d: Date, opts: Intl.DateTimeFormatOptions = { month: "short", day: "numeric" }) =>
  d.toLocaleDateString("en-US", opts);
const plural = (n: number, word: string) => `${n.toLocaleString()} ${word}${n === 1 ? "" : "s"}`;

function relativeTime(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const min = Math.round(diff / 60000);
  if (min < 1) return "Just now";
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} ${h === 1 ? "hour" : "hours"} ago`;
  const d = Math.round(h / 24);
  if (d < 7) return d === 1 ? "Yesterday" : `${d} days ago`;
  return fmtDay(new Date(iso), { month: "short", day: "numeric", year: "numeric" });
}

/** Days ending today in the viewer's time zone, oldest first. */
function lastDays(n: number) {
  const today = new Date();
  today.setHours(12, 0, 0, 0);
  return Array.from({ length: n }, (_, i) => new Date(today.getTime() - (n - 1 - i) * DAY));
}

function tally<K extends string>(buckets: ScanBucket[], key: (b: ScanBucket) => K) {
  const m = new Map<K, number>();
  for (const b of buckets) m.set(key(b), (m.get(key(b)) ?? 0) + b.count);
  // Biggest first; "unknown" always goes last, since it isn't a category people compare.
  const unknown = (k: string) => (k === "" || k === "unknown" ? 1 : 0);
  return [...m.entries()].sort((a, b) => unknown(a[0]) - unknown(b[0]) || b[1] - a[1]);
}

/** A round axis top: 1, 2, 5, 10, 20, 50... */
function niceMax(v: number) {
  if (v <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(v));
  return ([1, 2, 5, 10].map((m) => m * p).find((x) => x >= v) ?? 10 * p);
}

export function ScanHistoryView({ history }: { history: ScanHistory }) {
  const [range, setRange] = useState<Range>(30);
  const [active, setActive] = useState<number | null>(null);

  const { days, inRange, total, previous } = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const b of history.buckets) {
      const k = dayKey(new Date(b.hour));
      byDay.set(k, (byDay.get(k) ?? 0) + b.count);
    }
    const days = lastDays(range).map((date) => ({ date, count: byDay.get(dayKey(date)) ?? 0 }));
    const start = new Date(days[0]!.date);
    start.setHours(0, 0, 0, 0);
    const prevStart = new Date(start.getTime() - range * DAY);
    const inRange = history.buckets.filter((b) => new Date(b.hour) >= start);
    const previous =
      range * 2 <= 90
        ? history.buckets
            .filter((b) => new Date(b.hour) >= prevStart && new Date(b.hour) < start)
            .reduce((n, b) => n + b.count, 0)
        : null;
    return { days, inRange, total: days.reduce((n, d) => n + d.count, 0), previous };
  }, [history.buckets, range]);

  const busiest = days.reduce<(typeof days)[number] | null>((best, d) => (d.count > (best?.count ?? 0) ? d : best), null);
  const devices = tally(inRange, (b) => b.device ?? "unknown");
  const countries = tally(inRange, (b) => b.country ?? "");
  const known = countries.filter(([k]) => k);
  const unknownCountries = countries.filter(([k]) => !k);
  const topCountries =
    known.length > 6
      ? [...known.slice(0, 5), ["other", known.slice(5).reduce((n, [, c]) => n + c, 0)] as [string, number], ...unknownCountries]
      : countries;

  const untracked = history.code.scanCount - history.recorded;
  const delta = previous === null ? null : total - previous;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="radiogroup" aria-label="Time range" className="inline-flex rounded-lg border border-line bg-surface p-1">
          {RANGES.map((r) => (
            <button
              key={r}
              type="button"
              role="radio"
              aria-checked={range === r}
              onClick={() => {
                setRange(r);
                setActive(null);
              }}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
                range === r ? "bg-ink text-on-ink" : "text-ink-2 hover:text-ink",
              )}
            >
              {r} days
            </button>
          ))}
        </div>
        <p className="text-sm text-ink-3">Link previews and bots aren&apos;t counted.</p>
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Stat label={`Last ${range} days`} value={total.toLocaleString()}>
          {delta !== null &&
            (delta === 0
              ? `Same as the ${range} days before`
              : `${delta > 0 ? "Up" : "Down"} ${Math.abs(delta).toLocaleString()} from the ${range} days before`)}
        </Stat>
        <Stat label="All time" value={history.code.scanCount.toLocaleString()} />
        <Stat
          label="Busiest day"
          value={busiest ? fmtDay(busiest.date) : "None yet"}
          valueClass={busiest ? undefined : "text-ink-3"}
        >
          {busiest && plural(busiest.count, "scan")}
        </Stat>
        <Stat
          label="Last scan"
          value={history.lastScanAt ? relativeTime(history.lastScanAt) : "None yet"}
          valueClass={history.lastScanAt ? undefined : "text-ink-3"}
        />
      </dl>

      <section aria-labelledby="per-day" className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
        <h2 id="per-day" className="font-semibold">Scans per day</h2>
        <p className="mt-0.5 text-sm text-ink-2">
          {fmtDay(days[0]!.date)} to {fmtDay(days[days.length - 1]!.date)}, in your time zone.
        </p>
        {history.recorded === 0 ? (
          <div className="mt-6 grid h-[200px] place-items-center rounded-xl bg-paper px-6 text-center">
            <div>
              <ScanLine className="mx-auto size-6 text-route" aria-hidden="true" />
              <p className="mt-3 font-medium">No scans recorded yet</p>
              <p className="mt-1 text-sm text-ink-2">Each scan from now on shows up here with the day, device and country.</p>
            </div>
          </div>
        ) : (
          <DayChart days={days} active={active} setActive={setActive} />
        )}
        <details className="mt-5 text-sm">
          <summary className="cursor-pointer text-ink-2 hover:text-ink">Show as a table</summary>
          <div className="mt-3 max-h-72 overflow-y-auto rounded-lg border border-line">
            <table className="w-full text-left">
              <thead className="sticky top-0 bg-paper text-ink-3">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">Day</th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">Scans</th>
                </tr>
              </thead>
              <tbody>
                {[...days].reverse().map((d) => (
                  <tr key={d.date.toISOString()} className="border-t border-line">
                    <td className="px-3 py-1.5">{fmtDay(d.date, { weekday: "short", month: "short", day: "numeric" })}</td>
                    <td className="px-3 py-1.5 text-right font-mono tabular-nums">{d.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <Breakdown
          title="Devices"
          rows={devices.map(([k, n]) => ({ key: k, label: k === "unknown" ? "Unknown" : deviceLabel[k], count: n }))}
        />
        <Breakdown
          title="Countries"
          note="Shown when the site runs on Vercel."
          rows={topCountries.map(([k, n]) => ({ key: k || "unknown", label: k === "other" ? "Other countries" : countryLabel(k || null), count: n }))}
        />
      </div>

      {untracked > 0 && (
        <p className="rounded-xl bg-signal-wash px-4 py-3 text-sm text-ink-2">
          {plural(untracked, "scan")} happened before scan history started
          {history.firstRecordedAt ? ` on ${fmtDay(new Date(history.firstRecordedAt), { month: "long", day: "numeric", year: "numeric" })}` : ""}
          . They count toward the all-time total, but have no day, device or country.
        </p>
      )}
    </div>
  );
}

function Stat({
  label,
  value,
  valueClass,
  children,
}: {
  label: string;
  value: string;
  valueClass?: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className={cn("mt-1 text-2xl font-bold tracking-[-0.02em] tabular-nums", valueClass)}>{value}</dd>
      {children && <dd className="mt-1 text-xs text-ink-3">{children}</dd>}
    </div>
  );
}

function DayChart({
  days,
  active,
  setActive,
}: {
  days: { date: Date; count: number }[];
  active: number | null;
  setActive: (i: number | null) => void;
}) {
  const max = niceMax(Math.max(...days.map((d) => d.count)));
  const ticks = [max, max / 2, 0];
  const current = active === null ? null : days[active];
  const labelIdx = [0, Math.floor((days.length - 1) / 2), days.length - 1];

  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
      e.preventDefault();
      const step = e.key === "ArrowRight" ? 1 : -1;
      setActive(Math.min(days.length - 1, Math.max(0, (active ?? days.length - 1) + (active === null ? 0 : step))));
    } else if (e.key === "Escape") setActive(null);
  };

  return (
    <div className="mt-10 flex gap-3">
      <div className="relative h-[200px] w-8 shrink-0 font-mono text-[11px] text-ink-3" aria-hidden="true">
        {ticks.map((t) => (
          <span key={t} className="absolute right-0 -translate-y-1/2 tabular-nums" style={{ top: `${(1 - t / max) * 100}%` }}>
            {t}
          </span>
        ))}
      </div>
      <div className="min-w-0 flex-1">
        <div
          role="group"
          tabIndex={0}
          aria-label="Scans per day chart. Use the left and right arrow keys to read each day."
          onKeyDown={onKey}
          onBlur={() => setActive(null)}
          onPointerLeave={() => setActive(null)}
          className="relative h-[200px] rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-route"
        >
          {ticks.map((t) => (
            <div
              key={t}
              aria-hidden="true"
              className={cn("absolute inset-x-0 border-t", t === 0 ? "border-line-strong" : "border-line")}
              style={{ top: `${(1 - t / max) * 100}%` }}
            />
          ))}
          <div className="absolute inset-0 flex items-end gap-[2px]">
            {days.map((d, i) => (
              <div
                key={d.date.toISOString()}
                onPointerEnter={() => setActive(i)}
                className="flex h-full min-w-0 flex-1 items-end justify-center"
              >
                <div
                  className={cn(
                    "w-full max-w-6 rounded-t-[4px] transition-colors",
                    active === i ? "bg-route-deep" : "bg-route",
                  )}
                  style={{ height: d.count ? `max(2px, ${(d.count / max) * 100}%)` : 0 }}
                />
              </div>
            ))}
          </div>
          {current && (
            <div
              role="status"
              className="pointer-events-none absolute z-10 -translate-x-1/2 rounded-lg bg-ink px-2.5 py-1.5 text-xs whitespace-nowrap text-on-ink shadow-lg"
              style={{
                left: `clamp(64px, ${((active! + 0.5) / days.length) * 100}%, calc(100% - 64px))`,
                bottom: `calc(${(current.count / max) * 100}% + 8px)`,
              }}
            >
              <strong className="font-mono text-sm tabular-nums">{current.count}</strong>{" "}
              <span className="text-on-ink/70">
                {current.count === 1 ? "scan" : "scans"} · {fmtDay(current.date, { weekday: "short", month: "short", day: "numeric" })}
              </span>
            </div>
          )}
        </div>
        <div className="relative mt-2 h-4 text-xs text-ink-3" aria-hidden="true">
          {labelIdx.map((i, n) => (
            <span
              key={i}
              className={cn("absolute", n === 0 ? "left-0" : n === 2 ? "right-0" : "-translate-x-1/2")}
              style={n === 1 ? { left: `${((i + 0.5) / days.length) * 100}%` } : undefined}
            >
              {fmtDay(days[i]!.date)}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

function Breakdown({
  title,
  note,
  rows,
}: {
  title: string;
  note?: string;
  rows: { key: string; label: string; count: number }[];
}) {
  const total = rows.reduce((n, r) => n + r.count, 0);
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <section className="rounded-2xl border border-line bg-surface p-5 sm:p-6">
      <h2 className="font-semibold">{title}</h2>
      {note && <p className="mt-0.5 text-sm text-ink-2">{note}</p>}
      {rows.length === 0 ? (
        <p className="mt-4 text-sm text-ink-3">No scans in this range.</p>
      ) : (
        <ul className="mt-4 flex flex-col gap-3">
          {rows.map((r) => (
            <li key={r.key} className="grid grid-cols-[minmax(0,7.5rem)_1fr_auto] items-center gap-3 text-sm">
              <span className="truncate">{r.label}</span>
              <span className="h-2.5 rounded-r-[4px] bg-route" style={{ width: `max(2px, ${(r.count / max) * 100}%)` }} aria-hidden="true" />
              <span className="text-right font-mono tabular-nums" title={`${Math.round((r.count / total) * 100)}% of scans`}>
                {r.count.toLocaleString()}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
