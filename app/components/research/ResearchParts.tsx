import type { CSSProperties } from "react";
import { research } from "../../data/research";

const order = (index: number) => ({ "--i": index }) as CSSProperties;

/** Four stages on one ruler. The accent line is drawn up to the stage in progress, which pulses. */
export function Timeline() {
  const steps = research.timeline;
  const now = steps.findIndex((step) => step.state === "now");
  return (
    <div className="rtime" style={{ "--progress": (now + 0.5) / steps.length } as CSSProperties}>
      <span className="rtime__rule" aria-hidden="true">
        <span className="rtime__fill" />
        <span className="rtime__marker" />
      </span>
      <ol className="rtime__steps">
        {steps.map((step, index) => (
          <li key={step.label} className={`rtime__step is-${step.state}`} style={order(index)}>
            <span className="label">
              {String(index + 1).padStart(2, "0")} · {step.when}
            </span>
            <span className="rtime__label">{step.label}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** Fig. 03: the simulation chain. A pulse runs along it and each stage lights as it passes. */
export function Pipeline() {
  return (
    <figure className="figure pipe" data-animate="">
      <div className="pipe__body" style={{ "--count": research.pipeline.length } as CSSProperties}>
      <span className="pipe__track" aria-hidden="true">
        <span className="pipe__pulse" />
      </span>
      <ol className="pipe__steps">
        {research.pipeline.map((item, index) => (
          <li key={item.step} className="pipe__step" style={order(index)}>
            <span className="pipe__node" aria-hidden="true" />
            <span className="label">{item.tool}</span>
            <span className="pipe__name">{item.step}</span>
            <span className="pipe__note mono">{item.note}</span>
          </li>
        ))}
      </ol>
      </div>
      <figcaption className="figure__caption mono">
        <span className="figure__num">Fig. 03</span>
        <span>From model to torque. Each vent variant runs through the same chain.</span>
      </figcaption>
    </figure>
  );
}

/** The v1 baseline in signs only: a small push when held still, a reversed torque once spinning. */
export function TorqueSign() {
  return (
    <figure className="figure tsign" data-animate="">
      <div className="tsign__chart" role="img" aria-label="Torque sign for the v1 baseline at 7 m/s: small and positive when held still, reversed when spinning. Not to scale.">
        <div className="tsign__row">
          <span className="label">Held still</span>
          <span className="tsign__track">
            <span className="tsign__bar tsign__bar--pos" />
          </span>
          <span className="tsign__value mono">+ small</span>
        </div>
        <div className="tsign__row">
          <span className="label">Spinning</span>
          <span className="tsign__track">
            <span className="tsign__bar tsign__bar--neg" />
          </span>
          <span className="tsign__value mono">reverses</span>
        </div>
      </div>
      <figcaption className="figure__caption mono">
        <span className="figure__num">Fig. 04</span>
        <span>v1 baseline torque at 7 m/s, by sign only. Not to scale.</span>
      </figcaption>
    </figure>
  );
}

/** A small rotor at the head of the facts rail. It turns as the page scrolls, where the browser allows. */
export function ScrollRotor() {
  return (
    <div className="srotor" aria-hidden="true">
      <svg viewBox="-20 -20 40 40" className="srotor__svg">
        <circle r="17" className="srotor__shell" />
        <g className="srotor__blades">
          <path d="M0 0Q-4.1 -11.3 8 -13.9" />
          <path d="M0 0Q11.3 -4.1 13.9 8" />
          <path d="M0 0Q4.1 11.3 -8 13.9" />
          <path d="M0 0Q-11.3 4.1 -13.9 -8" />
        </g>
        <circle r="2.2" className="srotor__hub" />
      </svg>
      <span className="label">Scroll to turn</span>
    </div>
  );
}

/** A ceiling diffuser in section: supply air leaves through the slots and spreads along the ceiling. */
export function DiffuserGlyph() {
  return (
    <svg className="diffuser" viewBox="0 0 160 64" aria-hidden="true">
      <line x1="0" y1="8" x2="160" y2="8" className="diffuser__ceiling" />
      <rect x="62" y="0" width="36" height="8" className="diffuser__neck" />
      <path d="M58 12h44" className="diffuser__plate" />
      {[-1, 1].map((side) => (
        <g key={side} className="diffuser__air">
          {[0, 1, 2].map((k) => (
            <path
              key={k}
              d={
                side === 1
                  ? `M100 ${14 + k * 9}Q${124 + k * 8} ${16 + k * 12} 158 ${20 + k * 16}`
                  : `M60 ${14 + k * 9}Q${36 - k * 8} ${16 + k * 12} 2 ${20 + k * 16}`
              }
            />
          ))}
        </g>
      ))}
    </svg>
  );
}
