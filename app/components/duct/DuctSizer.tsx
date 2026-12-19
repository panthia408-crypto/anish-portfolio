"use client";

import { useCallback, useId, useMemo, useState, type CSSProperties } from "react";
import { roundFor, sizeDuct, sizeMain } from "../../lib/duct";
import DuctView from "./DuctView";
import { branchFor, layout, ROOMS, START, tags, type Room } from "./rooms";

// The same layout as Fig. 01 on the home page, but every duct is sized from the air it carries.
const AXIS = 200;
const TOP = 62;
const BOTTOM = 338;
const DEPTH = 300;
const FRICTION = 1;
/** Rules of thumb for an office main, not code limits. */
const FAST = 7.5;
const FLAT = 4;

/** Dashes move at the speed of the air: 1 m/s is 12 drawing units a second, one dash cycle is 28. */
const pace = (speed: number) => ({ animationDuration: `${(28 / Math.max(6, speed * 12)).toFixed(2)}s` });

type SliderProps = { label: string; value: number; unit: string; min: number; max: number; step: number; hint?: string; onChange: (value: number) => void };

function Slider({ label, value, unit, min, max, step, hint, onChange }: SliderProps) {
  const id = useId();
  return (
    <div className="dsz__slider">
      <label htmlFor={id}>{label}</label>
      <output htmlFor={id}>
        {value} {unit}
      </output>
      <input
        id={id}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-valuetext={`${value} ${unit}`}
        aria-describedby={hint ? `${id}-hint` : undefined}
        onChange={(event) => onChange(Number(event.target.value))}
        style={{ "--fill": `${((value - min) / (max - min)) * 100}%` } as CSSProperties}
      />
      {hint && <p id={`${id}-hint`}>{hint}</p>}
    </div>
  );
}

export default function DuctSizer() {
  const [rooms, setRooms] = useState(ROOMS);
  const [picked, setPicked] = useState(4);
  const [depth, setDepth] = useState(DEPTH);
  const [target, setTarget] = useState(FRICTION);
  const [solid, setSolid] = useState(true);
  const model = useMemo(() => layout(rooms, depth, target), [rooms, depth, target]);
  const names = useMemo(() => tags(model, picked), [model, picked]);
  const flat = useCallback(() => setSolid(false), []);

  const main = sizeMain(
    rooms.map((room) => ({ at: room.x, flow: room.flow })),
    START,
    depth,
    target,
  );
  const first = main[0];
  // One scale for the whole main, shrunk only when the widest duct would run into the rooms.
  const scale = Math.min(0.07, 92 / (first?.width ?? 1));
  const room = rooms.find((r) => r.id === picked)!;
  const runOf = (r: Room) => branchFor(r.flow, target);
  const speedIn = (flow: number, d: number) => flow / 1000 / ((Math.PI * (d / 1000) ** 2) / 4);
  const halfAt = (x: number) => ((main.find((s) => x > s.from && x <= s.to)?.width ?? 0) * scale) / 2;

  const setFlow = (id: number, flow: number) => setRooms((all) => all.map((r) => (r.id === id ? { ...r, flow } : r)));
  const changed = depth !== DEPTH || target !== FRICTION || rooms.some((r, i) => r.flow !== ROOMS[i].flow);

  const notes: string[] = [];
  if (first) {
    if (first.speed > FAST)
      notes.push(`Air leaves the unit at ${first.speed.toFixed(1)} m/s. Above about ${FAST} m/s, an office starts to hear it. Allow less friction to slow it down.`);
    if (first.aspect > FLAT) {
      const square = sizeDuct(first.flow, Math.ceil(roundFor(first.flow, target) / 50) * 50, target);
      const more = ((first.width + first.height) / (square.width + square.height) - 1) * 100;
      notes.push(
        `The main is ${first.aspect.toFixed(1)} times as wide as it is deep, so it takes about ${Math.round(more)}% more sheet metal than a near-square duct. A shallow ceiling has a price.`,
      );
    }
  }

  return (
    <div className="dsz">
      <figure className="dsz__figure">
        <div className="dsz__view" role="group" aria-label="View">
          <button type="button" aria-pressed={solid} onClick={() => setSolid(true)}>
            3D
          </button>
          <button type="button" aria-pressed={!solid} onClick={() => setSolid(false)}>
            Plan
          </button>
        </div>
        {solid ? (
          <DuctView model={model} picked={picked} tags={names} onPick={setPicked} onFail={flat} label="3D model of the duct layout, with air moving to each room. Arrow keys turn it." />
        ) : (
        <svg className="duct dsz__sheet" viewBox="0 0 640 400" role="group" aria-label="Supply-air plan. Choose a room to change its airflow.">
          <defs>
            <pattern id="dsz-grid" width="20" height="20" patternUnits="userSpaceOnUse">
              <path d="M20 0H0V20" className="duct__grid" />
            </pattern>
          </defs>
          <rect width="640" height="400" fill="url(#dsz-grid)" />
          <path className="duct__wall" d="M16 18H624V382H16Z" />

          {rooms.map((r) => {
            const up = r.side === "up";
            const d = r.flow > 0 ? runOf(r) : 0;
            const w = Math.max(5, d * scale);
            const edge = AXIS + (up ? -1 : 1) * halfAt(r.x);
            const face = up ? TOP + 16 : BOTTOM - 16;
            const cy = up ? TOP : BOTTOM;
            const cx = r.x - w / 2;
            return (
              <g key={r.id}>
                {d > 0 && (
                  <>
                    <rect className="duct__run" x={cx - w / 2} y={Math.min(edge, face)} width={w} height={Math.abs(edge - face)} />
                    <path className="duct__flow" d={`M${cx} ${edge}V${face}`} style={pace(speedIn(r.flow, d))} />
                    <text className="duct__tag" x={cx + w / 2 + 4} y={up ? 106 : 302}>
                      Ø{d}
                    </text>
                  </>
                )}
                <g
                  className={`dsz__room${r.id === picked ? " is-on" : ""}${d ? "" : " is-off"}`}
                  role="button"
                  tabIndex={0}
                  aria-pressed={r.id === picked}
                  aria-label={`Room ${r.id}, ${r.flow ? `${r.flow} litres a second` : "closed"}`}
                  onClick={() => setPicked(r.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      setPicked(r.id);
                    }
                  }}
                >
                  <rect className="dsz__hit" x={cx - 30} y={cy - 40} width="60" height="80" />
                  <rect className="duct__diff" x={cx - 16} y={cy - 16} width="32" height="32" />
                  <path className="duct__diff-x" d={`M${cx - 16} ${cy - 16}l32 32M${cx + 16} ${cy - 16}l-32 32`} />
                  <text className="duct__tag duct__tag--strong" x={cx} y={up ? cy - 24 : cy + 33} textAnchor="middle">
                    {r.flow ? `${r.flow} L/s` : "Closed"}
                  </text>
                </g>
              </g>
            );
          })}

          {main.map((s) => {
            const h = s.width * scale;
            return (
              <g key={s.to}>
                <rect className="duct__main" x={s.from} y={AXIS - h / 2} width={s.to - s.from} height={h} />
                <path className="duct__flow" d={`M${s.from} ${AXIS}H${s.to}`} style={pace(s.speed)} />
              </g>
            );
          })}

          <rect className="duct__ahu" x="36" y="150" width="74" height="100" />
          <path className="duct__ahu-fan" d="M73 182a18 18 0 1 0 0.01 0" />
          <path className="duct__ahu-blade" d="M73 200l13 -10M73 200l-13 10M73 200l10 13M73 200l-10 -13" />
          <text className="duct__tag duct__tag--strong" x="73" y="268" textAnchor="middle">
            AHU-01
          </text>
        </svg>
        )}
        <figcaption className="mono">
          <span className="dsz__fig">Fig. 01</span> {solid ? "Drag to turn it. Click a room to choose it. Ducts are drawn at true size." : "Duct widths are drawn to one scale. The dashes run faster where the air does."}
        </figcaption>
      </figure>

      <div className="dsz__panel">
        <p className="dsz__headline" aria-live="polite">
          {first ? (
            <>
              The main leaves the unit at{" "}
              <em>
                {first.width} × {first.height}
              </em>{" "}
              mm
            </>
          ) : (
            "Every room is closed"
          )}
        </p>
        <Slider label={`Air to room ${room.id}`} value={room.flow} unit="L/s" min={0} max={500} step={10} onChange={(v) => setFlow(room.id, v)} hint="Click a room in the drawing to choose another." />
        <div className="dsz__rooms" role="group" aria-label="Room">
          {rooms.map((r) => (
            <button key={r.id} type="button" aria-pressed={r.id === picked} aria-label={`Room ${r.id}`} onClick={() => setPicked(r.id)}>
              {r.id}
            </button>
          ))}
        </div>
        <Slider label="Duct depth the ceiling allows" value={depth} unit="mm" min={150} max={500} step={50} onChange={setDepth} />
        <Slider label="Friction allowed" value={target} unit="Pa/m" min={0.4} max={2} step={0.1} onChange={setTarget} hint="Lower needs bigger ducts and a smaller fan. Around 1 is a common choice." />
        {notes.map((note) => (
          <p key={note.slice(0, 12)} className="dsz__note">
            {note}
          </p>
        ))}
        {changed && (
          <button
            type="button"
            className="dsz__reset"
            onClick={() => {
              setRooms(ROOMS);
              setDepth(DEPTH);
              setTarget(FRICTION);
            }}
          >
            Start again
          </button>
        )}
      </div>

      {main.length > 0 && (
        <div className="dsz__table">
          <table>
            <caption className="label">Main duct, length by length</caption>
            <thead>
              <tr>
                <th scope="col">Up to</th>
                <th scope="col">Air</th>
                <th scope="col">Size</th>
                <th scope="col">Speed</th>
                <th scope="col">Friction</th>
              </tr>
            </thead>
            <tbody>
              {main.map((s) => (
                <tr key={s.to}>
                  <th scope="row">Room {rooms.find((r) => r.x === s.to)!.id}</th>
                  <td>{s.flow} L/s</td>
                  <td>
                    {s.width} × {s.height}
                  </td>
                  <td>{s.speed.toFixed(1)} m/s</td>
                  <td>{s.friction.toFixed(2)} Pa/m</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
