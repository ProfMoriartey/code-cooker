"use client";

import { useEffect, useId, useState } from "react";
import { useInView, usePrefersReducedMotion } from "~/components/landing/motion";
import { FileText, Instagram, Layers } from "lucide-react";
import { QrCode } from "~/components/qr/qr-code";
import { site } from "~/lib/site";
import { cn } from "~/lib/utils";

// Board coordinates. HTML pieces are placed in percentages of these.
const W = 600;
const H = 440;
const ORIGIN = { x: 184, y: 120 };

const destinations = [
  {
    id: "menu",
    name: "Menu PDF",
    url: "cafe.example/menu.pdf",
    icon: FileText,
    stop: { x: 396, y: 64 },
    path: "M184 120 H290 L346 64 H396",
  },
  {
    id: "instagram",
    name: "Instagram",
    url: "instagram.com/cafe",
    icon: Instagram,
    stop: { x: 396, y: 212 },
    path: "M184 120 H262 L354 212 H396",
  },
  {
    id: "page",
    name: "Link page",
    url: "/m/cafe",
    icon: Layers,
    stop: { x: 396, y: 356 },
    path: "M184 120 H220 L300 200 V300 L356 356 H396",
  },
] as const;

type DestId = (typeof destinations)[number]["id"];

const pct = (v: number, of: number) => `${(v / of) * 100}%`;

/** How long each destination shows before the demo moves on by itself. */
const STEP_MS = 3000;

/**
 * The landing page's one interactive moment: a printed code on the left,
 * three places it could send people on the right. Choosing a destination
 * redraws the route; the code itself never changes. It moves on to the next
 * destination every few seconds while it's on screen.
 */
export function RouteDemo() {
  const [active, setActive] = useState<DestId>("menu");
  const [origin, setOrigin] = useState("");
  // Bumped on every manual choice, so the timer starts over even on the same stop.
  const [round, setRound] = useState(0);
  const groupId = useId();
  const [ref, inView] = useInView<HTMLElement>(0.3);
  const reduceMotion = usePrefersReducedMotion();
  const autoplay = inView && !reduceMotion;

  useEffect(() => setOrigin(window.location.origin), []);

  useEffect(() => {
    if (!autoplay) return;
    const timer = setTimeout(() => {
      const i = destinations.findIndex((d) => d.id === active);
      setActive(destinations[(i + 1) % destinations.length]!.id);
    }, STEP_MS);
    return () => clearTimeout(timer);
  }, [active, round, autoplay]);

  const choose = (id: DestId) => {
    setActive(id);
    setRound((r) => r + 1);
  };

  const current = destinations.find((d) => d.id === active)!;

  return (
    <figure ref={ref} className="w-full">
      <div
        className="@container relative w-full overflow-hidden rounded-[20px] border border-line bg-surface"
        style={{ aspectRatio: `${W} / ${H}` }}
      >
        {/* Map texture: a faint module grid, the same unit as a QR code. */}
        <svg
          className="absolute inset-0 h-full w-full text-sunk"
          viewBox={`0 0 ${W} ${H}`}
          aria-hidden="true"
        >
          <defs>
            <pattern id={`${groupId}-grid`} width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M20 0H0V20" fill="none" stroke="currentColor" strokeWidth="1" />
            </pattern>
          </defs>
          <rect width={W} height={H} fill={`url(#${groupId}-grid)`} />

          {destinations.map((d) =>
            d.id === active ? null : (
              <path
                key={d.id}
                d={d.path}
                fill="none"
                stroke="var(--color-line-strong)"
                strokeWidth="3"
                strokeDasharray="2 8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ),
          )}

          <path
            key={current.id}
            className="route-path"
            style={{ ["--route-length" as string]: 420 }}
            d={current.path}
            fill="none"
            stroke="var(--color-route)"
            strokeWidth="7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* A scan travelling to the destination, once the route has drawn. */}
          <path
            key={`${current.id}-dot`}
            className="route-dot"
            d={current.path}
            pathLength={100}
            fill="none"
            stroke="var(--color-signal)"
            strokeWidth="9"
            strokeLinecap="round"
          />

          <circle cx={ORIGIN.x} cy={ORIGIN.y} r="7" fill="var(--color-route)" />

          {destinations.map((d) => {
            const on = d.id === active;
            return (
              <g key={d.id} className={on ? "route-stop" : undefined}>
                <circle
                  cx={d.stop.x}
                  cy={d.stop.y}
                  r={on ? 11 : 7}
                  fill="#fff"
                  stroke={on ? "var(--color-route)" : "var(--color-line-strong)"}
                  strokeWidth={on ? 5 : 3}
                />
                {on && <circle cx={d.stop.x} cy={d.stop.y} r="4" fill="var(--color-signal)" />}
              </g>
            );
          })}
        </svg>

        {/* The printed code: identical whichever destination is chosen. */}
        <div
          className="qr-tile absolute overflow-hidden p-2"
          style={{ left: pct(24, W), top: pct(40, H), width: pct(160, W) }}
        >
          <span key={`${current.id}-${round}`} className="scan-sweep" aria-hidden="true" />
          <QrCode
            value={origin || "https://example.com"}
            foreground="#102019"
            label={`Example QR code. It opens the ${site.name} home page.`}
          />
        </div>

        {/* Stop labels, wide screens only. Phones use the buttons below. */}
        {destinations.map((d) => {
          const on = d.id === active;
          return (
            <button
              key={d.id}
              type="button"
              tabIndex={-1}
              aria-hidden="true"
              onClick={() => choose(d.id)}
              className={cn(
                "absolute hidden -translate-y-1/2 flex-col items-start rounded-lg px-2.5 py-1.5 text-left transition-colors sm:flex",
                on ? "bg-route-wash" : "hover:bg-paper",
              )}
              style={{ left: pct(d.stop.x + 20, W), top: pct(d.stop.y, H), width: pct(168, W) }}
            >
              <span className={cn("text-sm font-semibold", on ? "text-route-deep" : "text-ink-2")}>
                {d.name}
              </span>
              <span className="hidden max-w-full truncate font-mono text-[11px] text-ink-3 @[34rem]:block">{d.url}</span>
            </button>
          );
        })}
      </div>

      <div className="mt-4 flex flex-col gap-3">
        <div
          role="radiogroup"
          aria-label="Where the code sends people"
          className="grid w-full grid-cols-3 gap-1 rounded-xl border border-line bg-surface p-1"
        >
          {destinations.map((d) => {
            const on = d.id === active;
            const Icon = d.icon;
            return (
              <button
                key={d.id}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => choose(d.id)}
                className={cn(
                  "relative flex min-w-0 items-center justify-center gap-1.5 overflow-hidden rounded-lg px-1.5 py-2 text-sm font-medium whitespace-nowrap transition-colors sm:px-3",
                  on ? "bg-route text-on-route" : "text-ink-2 hover:bg-paper hover:text-ink",
                )}
              >
                <Icon className="hidden size-4 shrink-0 min-[360px]:block" aria-hidden="true" />
                {d.name}
                {on && autoplay && (
                  <span
                    key={round}
                    className="step-timer"
                    style={{ animationDuration: `${STEP_MS}ms` }}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </div>
        <figcaption className="text-sm text-ink-2">
          Example. The destination changes and the printed code stays the same.
        </figcaption>
      </div>
    </figure>
  );
}
