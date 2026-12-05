"use client";

import { useMemo, useSyncExternalStore } from "react";
import { OWIND_STEPS_KEY, owindSteps } from "../../data/owind";

// Ticks live in localStorage on this device only. If storage is blocked, they last for this visit.
let memory = "[]";
const listeners = new Set<() => void>();

function read() {
  try {
    return window.localStorage.getItem(OWIND_STEPS_KEY) ?? memory;
  } catch {
    return memory;
  }
}

function write(value: string) {
  memory = value;
  try {
    window.localStorage.setItem(OWIND_STEPS_KEY, value);
  } catch {}
  listeners.forEach((listener) => listener());
}

function subscribe(onChange: () => void) {
  listeners.add(onChange);
  window.addEventListener("storage", onChange);
  return () => {
    listeners.delete(onChange);
    window.removeEventListener("storage", onChange);
  };
}

function parse(raw: string): boolean[] {
  try {
    const value: unknown = JSON.parse(raw);
    return Array.isArray(value) ? value.map(Boolean) : [];
  } catch {
    return [];
  }
}

export default function JoinSteps() {
  const raw = useSyncExternalStore(subscribe, read, () => "[]");
  const done = useMemo(() => parse(raw), [raw]);
  const count = owindSteps.filter((_, index) => done[index]).length;

  const toggle = (index: number, checked: boolean) => {
    const next = owindSteps.map((_, i) => (i === index ? checked : Boolean(done[i])));
    write(JSON.stringify(next));
  };

  return (
    <section className="owind__panel" aria-labelledby="owind-join-title">
      <h2 id="owind-join-title" className="owind__title">
        Join the simulation run
      </h2>
      <p className="owind__intro">
        About 20 minutes of setup, then the laptop does the work. Tick each step when done; your ticks stay on this
        device.
      </p>

      <div className="owind-progress">
        <div
          className="owind-progress__track"
          role="progressbar"
          aria-label="Setup progress"
          aria-valuemin={0}
          aria-valuemax={owindSteps.length}
          aria-valuenow={count}
        >
          <span style={{ width: `${(count / owindSteps.length) * 100}%` }} />
        </div>
        <p className="mono owind-progress__text" aria-live="polite">
          {count} of {owindSteps.length} steps done
        </p>
      </div>

      <ol className="owind-steps">
        {owindSteps.map((step, index) => {
          const checked = Boolean(done[index]);
          return (
            <li key={step.title} className={`owind-step grid${checked ? " is-done" : ""}`}>
              <p className="owind-step__num mono">{String(index + 1).padStart(2, "0")}</p>
              <div className="owind-step__main">
                <h3 className="owind-step__title">{step.title}</h3>
                <p className="owind-step__body">{step.body}</p>
                {step.tip && <p className="owind-step__tip">{step.tip}</p>}
                <label className="owind-step__check mono">
                  <input type="checkbox" checked={checked} onChange={(event) => toggle(index, event.target.checked)} />
                  Done
                </label>
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
