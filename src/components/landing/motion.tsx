"use client";

import { useEffect, useRef, useState } from "react";
import { LinkPageView, type LinkPageColors, type LinkPageLink } from "~/components/link-page/link-page-view";
import { QrCode } from "~/components/qr/qr-code";
import { cn } from "~/lib/utils";

/** True while the element is at least `threshold` on screen. */
export function useInView<T extends Element>(threshold = 0.2) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([entry]) => setInView(Boolean(entry?.isIntersecting)), { threshold });
    io.observe(el);
    return () => io.disconnect();
  }, [threshold]);
  return [ref, inView] as const;
}

export function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReduce(mq.matches);
    const onChange = () => setReduce(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduce;
}

/** Runs `step` every `ms` while `active` is true. */
function useTicker(active: boolean, ms: number, step: () => void) {
  const saved = useRef(step);
  saved.current = step;
  useEffect(() => {
    if (!active) return;
    const id = setInterval(() => saved.current(), ms);
    return () => clearInterval(id);
  }, [active, ms]);
}

/**
 * Fades and lifts its children in the first time they scroll into view.
 * `delay` staggers siblings.
 */
export function Reveal({
  children,
  delay = 0,
  className,
  as: Tag = "div",
}: {
  children: React.ReactNode;
  delay?: number;
  className?: string;
  as?: "div" | "li" | "span";
}) {
  const [ref, inView] = useInView<HTMLElement>(0.15);
  const [shown, setShown] = useState(false);
  useEffect(() => {
    if (inView) setShown(true);
  }, [inView]);
  return (
    <Tag
      // A union of element refs; each Tag accepts an HTMLElement ref.
      ref={ref as React.Ref<never>}
      data-shown={shown}
      className={cn("reveal", className)}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {children}
    </Tag>
  );
}

type Sticker = { fg: string; bg: string; value: string };

// Where each of the three stickers sits: left, middle (raised, on top), right.
const slots = [
  { x: 0, y: 1, rotate: -4, z: 1 },
  { x: 1, y: 0, rotate: 3, z: 3 },
  { x: 2, y: 1, rotate: -1, z: 2 },
];

/**
 * Three printed stickers that swap places every few seconds while on screen,
 * like someone shuffling them on a table.
 */
export function StickerShuffle({ stickers }: { stickers: Sticker[] }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.3);
  const reduce = usePrefersReducedMotion();
  // order[i] is the slot sticker i sits in.
  const [order, setOrder] = useState(() => stickers.map((_, i) => i));
  useTicker(inView && !reduce, 2600, () => setOrder((o) => o.map((slot) => (slot + 1) % slots.length)));

  return (
    <div
      ref={ref}
      className="relative"
      style={
        {
          "--s": "min(30vw, 170px)",
          "--step": "calc(var(--s) - 1.25rem)",
          width: "calc(var(--s) * 3 - 2.5rem)",
          height: "calc(var(--s) + 2.5rem)",
        } as React.CSSProperties
      }
    >
      {stickers.map((s, i) => {
        const slot = slots[order[i]!]!;
        return (
          <div
            key={s.value}
            className="qr-tile sticker absolute w-[var(--s)] p-2"
            style={{
              left: `calc(var(--step) * ${slot.x})`,
              top: `calc(2.5rem * ${slot.y})`,
              rotate: `${slot.rotate}deg`,
              zIndex: slot.z,
              background: s.bg,
            }}
          >
            <QrCode value={s.value} foreground={s.fg} background={s.bg} />
          </div>
        );
      })}
    </div>
  );
}

/** The example link page, with a visitor "tapping" through its links. */
export function LinkPageDemo(props: { title: string; links: LinkPageLink[]; colors: LinkPageColors }) {
  const [ref, inView] = useInView<HTMLDivElement>(0.4);
  const reduce = usePrefersReducedMotion();
  const [tap, setTap] = useState<number | null>(null);
  useTicker(inView && !reduce, 1400, () => setTap((t) => (t === null ? 0 : (t + 1) % props.links.length)));
  useEffect(() => {
    if (!inView) setTap(null);
  }, [inView]);

  return (
    <div ref={ref} className="h-full">
      <LinkPageView {...props} compact interactive={false} highlight={tap} />
    </div>
  );
}
