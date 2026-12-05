"use client";

import { useEffect, useState } from "react";
import { OWIND_SHEET } from "../../data/owind";

type Row = {
  tag: string;
  status: string;
  best_cp_percent: number | string;
  best_omega: number | string;
  standstill_torque: number | string;
  runner: string;
  hours: number | string;
};

type State =
  | { kind: "loading" }
  | { kind: "error" }
  | { kind: "ready"; rows: Row[]; updated: string; stale: boolean };

const REFRESH_MS = 60_000;

function fmt(value: unknown, digits: number) {
  if (value === "" || value == null || Number.isNaN(Number(value))) return "–";
  return Number(value).toFixed(digits);
}

/** "VR0150" → "1.50". Other tags are shown as they are. */
function ratioLabel(tag: string) {
  return String(tag).replace(/^VR0*(\d)(\d\d)$/, "$1.$2");
}

export default function LiveResults({ active }: { active: boolean }) {
  const [state, setState] = useState<State>({ kind: "loading" });

  // Fetch in the browser only while this view is open, then every minute.
  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    let controller: AbortController | undefined;

    const load = async () => {
      controller?.abort();
      controller = new AbortController();
      try {
        const response = await fetch(OWIND_SHEET, { signal: controller.signal, cache: "no-store" });
        if (!response.ok) throw new Error(String(response.status));
        const json: unknown = await response.json();
        if (!Array.isArray(json)) throw new Error("Unexpected response");
        const rows = (json as Row[])
          .filter((row) => row && row.tag)
          .sort((a, b) => String(a.tag).localeCompare(String(b.tag)));
        if (!cancelled) setState({ kind: "ready", rows, updated: new Date().toLocaleTimeString(), stale: false });
      } catch (error) {
        if (cancelled || (error instanceof DOMException && error.name === "AbortError")) return;
        // Keep the last good table if a refresh fails; only show the error state when there is nothing to show.
        setState((previous) => (previous.kind === "ready" ? { ...previous, stale: true } : { kind: "error" }));
      }
    };

    load();
    const timer = window.setInterval(load, REFRESH_MS);
    return () => {
      cancelled = true;
      controller?.abort();
      window.clearInterval(timer);
    };
  }, [active]);

  const rows = state.kind === "ready" ? state.rows : [];
  const finished = rows.filter((row) => row.status === "Done" && row.best_cp_percent !== "" && row.best_cp_percent != null);
  const best = finished.reduce<Row | null>(
    (top, row) => (!top || Number(row.best_cp_percent) > Number(top.best_cp_percent) ? row : top),
    null,
  );
  const max = Math.max(...finished.map((row) => Number(row.best_cp_percent)), 0.0001);

  return (
    <section className="owind__panel" aria-labelledby="owind-live-title">
      <h2 id="owind-live-title" className="owind__title">
        Live results
      </h2>
      <p className="owind__intro">
        Each row appears when a laptop finishes a case.{" "}
        {state.kind === "ready" && (
          <span className="mono owind__updated">
            Updated {state.updated}
            {state.stale && " · last refresh failed, retrying"}
          </span>
        )}
      </p>

      {state.kind === "loading" && <p className="owind-note mono">Loading results…</p>}

      {state.kind === "error" && (
        <p className="owind-note owind-note--error" role="alert">
          Could not load results right now. Try again in a minute.
        </p>
      )}

      {state.kind === "ready" && (
        <>
          <figure className="owind-chart">
            <figcaption className="label owind-chart__title">Best efficiency (Cp %) per vent ratio</figcaption>
            {finished.length === 0 ? (
              <p className="owind-note mono">Bars appear when the first case finishes.</p>
            ) : (
              <div className="owind-chart__plot">
                {finished.map((row) => {
                  const value = Number(row.best_cp_percent);
                  const tip = `VR ${ratioLabel(row.tag)}: Cp ${fmt(value, 3)} % at ω ${fmt(row.best_omega, 0)} rad/s`;
                  return (
                    <div className="owind-chart__col" key={row.tag} tabIndex={0} aria-label={tip}>
                      <span className="owind-chart__value mono">{fmt(value, 2)}</span>
                      <span className="owind-chart__bar" style={{ height: `${Math.max(2, (value / max) * 100)}%` }} />
                      <span className="owind-chart__tip mono" role="tooltip">
                        {tip}
                      </span>
                      <span className="owind-chart__label mono">{ratioLabel(row.tag)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </figure>

          <div className="owind-table-wrap">
            <table className="owind-table">
              <caption className="sr-only">Results per case</caption>
              <thead>
                <tr className="label">
                  <th scope="col">Case</th>
                  <th scope="col">Status</th>
                  <th scope="col">Best Cp %</th>
                  <th scope="col">
                    at <span className="owind-nocase">ω</span> (rad/s)
                  </th>
                  <th scope="col">Standstill torque (N·m)</th>
                  <th scope="col">Laptop</th>
                  <th scope="col">Hours</th>
                </tr>
              </thead>
              <tbody className="mono">
                {rows.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="owind-table__empty">
                      No results yet. The first cases are running.
                    </td>
                  </tr>
                ) : (
                  rows.map((row) => (
                    <tr key={row.tag} className={row === best ? "is-best" : undefined}>
                      <th scope="row">
                        {row.tag}
                        {row === best && <span className="owind-table__best">Best</span>}
                      </th>
                      <td>
                        <span className="owind-status" data-status={row.status}>
                          {row.status}
                        </span>
                      </td>
                      <td>{fmt(row.best_cp_percent, 3)}</td>
                      <td>{fmt(row.best_omega, 0)}</td>
                      <td>{fmt(row.standstill_torque, 4)}</td>
                      <td>{row.runner || "–"}</td>
                      <td>{fmt(row.hours, 1)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}

      <p className="owind__foot">
        Cp = power from the turbine ÷ power in the wind passing through it. Torque is the turning force on the shaft.
      </p>
    </section>
  );
}
