"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { balance, measure, NO_LIMIT, PEOPLE, START, STEPS } from "../../lib/line";
import FactoryScene from "../three/FactoryScene";

const one = (n: number) => (Math.round(n * 10) / 10).toFixed(1);
const span = (m: number) => (!Number.isFinite(m) ? "Never" : m < 60 ? `${Math.round(m)} min` : `${Math.floor(m / 60)} h ${String(Math.round(m) % 60).padStart(2, "0")} min`);

export default function Workshop() {
  const [crew, setCrew] = useState<number[]>(START);
  const [limit, setLimit] = useState(NO_LIMIT);
  const [speed, setSpeed] = useState(1);
  const [now, setNow] = useState({ waiting: STEPS.map(() => 0), finished: 0, minutes: 0 });
  const tags = useRef<HTMLDivElement>(null);
  const spare = PEOPLE - crew.reduce((a, b) => a + b, 0);
  const result = useMemo(() => measure(crew, limit), [crew, limit]);
  const first = useMemo(() => measure(START, NO_LIMIT), []);
  const best = useMemo(() => balance(), []);
  const tick = useCallback((waiting: number[], finished: number, minutes: number) => setNow({ waiting, finished, minutes }), []);
  const move = (step: number, by: number) => setCrew((c) => c.map((n, i) => (i === step ? n + by : n)));

  const slow = STEPS[result.slowest];
  const stopped = crew.some((n) => n === 0);
  const balanced = !stopped && result.pace <= Math.max(...best.map((n, i) => STEPS[i].minutes / n)) + 1e-9;
  const scale = 16;
  const advice = stopped
    ? `Nobody is at ${STEPS[crew.indexOf(0)].name}, so nothing gets finished.`
    : !balanced
      ? `${slow.name} sets the pace: one duct every ${one(result.pace)} minutes. Faster work anywhere else only makes the pile in front of it bigger.${spare ? ` ${spare} ${spare === 1 ? "person is" : "people are"} free.` : " Take someone from a step with idle people."}`
      : limit === NO_LIMIT
        ? `This is the best ten people can do. Now limit the ducts on the floor to about 12. Output hardly moves, but each duct gets through much sooner.`
        : result.perHour < (60 / result.pace) * 0.9
          ? "That limit is too tight. People now wait for ducts, so output falls. Allow a few more on the floor."
          : "Balanced, with little on the floor. The same ten people, without working any faster.";

  return (
    <div className="shop">
      <div className="shop__stage">
        <FactoryScene crew={crew} limit={limit} speed={speed} tags={tags} onTick={tick} label="3D model of a duct workshop. Sheet metal moves through six steps, and ducts pile up in front of the slowest one." />
        <div className="shop__tags" ref={tags} aria-hidden="true">
          {STEPS.map((s, i) => (
            <span key={s.name} className={i === result.slowest && !balanced ? "is-slow" : undefined}>
              {s.name}
              {i > 0 && now.waiting[i] > 0 && <small>{now.waiting[i]} waiting</small>}
            </span>
          ))}
        </div>
        <div className="shop__speed" role="group" aria-label="Speed">
          {[[0, "Pause"], [1, "Normal"], [5, "Fast"]].map(([v, t]) => (
            <button key={t} type="button" aria-pressed={speed === v} onClick={() => setSpeed(v as number)}>{t}</button>
          ))}
        </div>
      </div>

      <dl className="shop__figures" aria-live="polite">
        <div><dt>Ducts an hour</dt><dd>{one(result.perHour)}</dd><dd className="shop__was">{one(first.perHour)} at the start</dd></div>
        <div><dt>Time for one duct to get through</dt><dd>{span(result.lead)}</dd><dd className="shop__was">{span(first.lead)} at the start</dd></div>
        <div><dt>Ducts on the floor</dt><dd>{Math.round(result.wip)}</dd><dd className="shop__was">{Math.round(first.wip)} at the start</dd></div>
      </dl>
      <p className="shop__advice" role="status">{advice}</p>

      <div className="shop__balance">
        <h2>Who works where</h2>
        <p>Each bar is the minutes a step needs per duct with the people it has. The tallest bar is the pace of the whole workshop.</p>
        <ol className="shop__bars">
          {STEPS.map((s, i) => {
            const load = crew[i] ? s.minutes / crew[i] : Infinity;
            return (
              <li key={s.name} className={i === result.slowest ? "is-slow" : undefined}>
                <div className="shop__plot" aria-hidden="true">
                  <span className="shop__load">{crew[i] ? one(load) : "Stopped"}</span>
                  <i style={{ height: `${(Math.min(load, scale) / scale) * 100}%` }} />
                </div>
                <strong>{s.name}</strong>
                <div className="shop__crew" role="group" aria-label={`People at ${s.name}`}>
                  <button type="button" onClick={() => move(i, -1)} disabled={!crew[i]} aria-label={`Take one person from ${s.name}`}>−</button>
                  <output aria-label={`${crew[i]} people at ${s.name}`}>{crew[i]}</output>
                  <button type="button" onClick={() => move(i, 1)} disabled={!spare || crew[i] >= 4} aria-label={`Add one person to ${s.name}`}>+</button>
                </div>
              </li>
            );
          })}
        </ol>
        <div className="shop__foot">
          <p>{spare ? `${spare} of ${PEOPLE} people free to place` : `All ${PEOPLE} people are placed. Take one away to move them.`}</p>
          <label>
            <span>Ducts allowed on the floor: <b>{limit === NO_LIMIT ? "no limit" : limit}</b></span>
            <input type="range" min={4} max={NO_LIMIT} step={1} value={limit} onChange={(e) => setLimit(+e.target.value)} aria-valuetext={limit === NO_LIMIT ? "No limit" : `${limit} ducts`} />
          </label>
          <div className="shop__buttons">
            <button type="button" onClick={() => setCrew(best)} disabled={balanced}>Balance it for me</button>
            <button type="button" onClick={() => { setCrew(START); setLimit(NO_LIMIT); }}>Start again</button>
          </div>
        </div>
      </div>
    </div>
  );
}
