"use client";

import { useEffect, useState } from "react";

const formats = new Map<string, Intl.DateTimeFormat>();
const formatFor = (timeZone: string) => {
  let format = formats.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hour12: false });
    formats.set(timeZone, format);
  }
  return format;
};

/** The time somewhere, ticking. The server renders a blank so it never mismatches. Kathmandu (UTC+5:45) by default. */
export default function LocalTime({
  className = "",
  prefix = "KTM",
  timeZone = "Asia/Kathmandu",
  title = "Local time in Kathmandu, Nepal (UTC+5:45)",
}: {
  className?: string;
  prefix?: string;
  timeZone?: string;
  title?: string;
}) {
  const [time, setTime] = useState<string | null>(null);

  useEffect(() => {
    const tick = () => setTime(formatFor(timeZone).format(new Date()));
    tick();
    const id = window.setInterval(tick, 15_000);
    return () => window.clearInterval(id);
  }, [timeZone]);

  return (
    <span className={className} title={title}>
      <span className="local-time__dot" aria-hidden="true" />
      {prefix} <time suppressHydrationWarning>{time ?? "--:--"}</time>
    </span>
  );
}
