"use client";

import { useEffect, useState } from "react";
import { coil, moisture, pipes, pressure, WATER, type Air } from "../../lib/hvac";
import { Answer, Choice, download, Facts, Field, num, Rows, show, useSaved } from "./parts";

const Warn = ({ children }: { children: string }) => <p className="tl-warn">{children}</p>;

/* ---------- Supply air and coil ---------- */

const COIL = { sensible: "10", latent: "2", roomT: "24", roomRh: "50", supplyT: "13", outT: "35", outRh: "40", outdoor: "100" };
const COIL_FIELDS: [keyof typeof COIL, string, string][] = [
  ["sensible", "Room sensible load", "kW"],
  ["latent", "Room latent load", "kW"],
  ["roomT", "Room temperature", "°C"],
  ["roomRh", "Room humidity", "%"],
  ["supplyT", "Supply air temperature", "°C"],
  ["outdoor", "Outdoor air", "L/s"],
  ["outT", "Outdoor temperature", "°C"],
  ["outRh", "Outdoor humidity", "%"],
];

function Chart({ room, out, mixed, supply }: Record<"room" | "out" | "mixed" | "supply", Air>) {
  const hi = Math.max(40, Math.ceil(out.t / 5) * 5);
  const top = Math.max(20, Math.ceil((Math.max(out.w, room.w) * 1000) / 5) * 5 + 2);
  const x = (t: number) => 20 + (t / hi) * 540;
  const y = (w: number) => 330 - ((w * 1000) / top) * 310;
  const curve = (rh: number) => {
    const p: string[] = [];
    for (let t = 0; t <= hi; t += 0.5) {
      const w = moisture(t, rh);
      if (w * 1000 > top) break;
      p.push(`${x(t).toFixed(1)} ${y(w).toFixed(1)}`);
    }
    return `M${p.join("L")}`;
  };
  const line = (a: Air, b: Air) => `M${x(a.t)} ${y(a.w)}L${x(b.t)} ${y(b.w)}`;
  const dots: [string, Air, number, number][] = [["Outdoor", out, 0, -12], ["Mixed", mixed, 10, 18], ["Room", room, -8, -12], ["Supply", supply, -2, 22]];
  return (
    <svg className="tl-chart" viewBox="0 0 620 366" role="img" aria-label={`Psychrometric chart. Air is cooled from ${show(mixed.t, 1)} to ${show(supply.t, 1)} degrees and warms to ${show(room.t, 1)} in the room.`}>
      {Array.from({ length: hi / 5 + 1 }, (_, i) => i * 5).map((t) => (
        <g key={t}>
          <path className="tl-chart__grid" d={`M${x(t)} 20V330`} />
          <text x={x(t)} y="347" textAnchor="middle">
            {t}
          </text>
        </g>
      ))}
      {Array.from({ length: Math.floor(top / 5) + 1 }, (_, i) => i * 5).map((g) => (
        <g key={g}>
          <path className="tl-chart__grid" d={`M20 ${y(g / 1000)}H560`} />
          <text x="568" y={y(g / 1000) + 4}>
            {g}
          </text>
        </g>
      ))}
      <text x="290" y="363" textAnchor="middle">
        Dry bulb, °C
      </text>
      <text x="612" y="175" textAnchor="middle" transform="rotate(90 600 175)">
        Moisture, g/kg
      </text>
      {[20, 40, 60, 80].map((rh) => (
        <path key={rh} className="tl-chart__rh" d={curve(rh)} />
      ))}
      <path className="tl-chart__sat" d={curve(100)} />
      <path className="tl-chart__mix" d={line(out, room)} />
      <path className="tl-chart__coil" d={line(mixed, supply)} />
      <path className="tl-chart__room" d={line(supply, room)} />
      {dots.map(([name, a, dx, dy]) => (
        <g key={name}>
          <circle cx={x(a.t)} cy={y(a.w)} r="5" />
          <text className="tl-chart__name" x={x(a.t) + dx} y={y(a.w) + dy} textAnchor={dx > 0 ? "start" : dx < -5 ? "end" : "middle"}>
            {name}
          </text>
        </g>
      ))}
    </svg>
  );
}

function Coil() {
  const [v, set, reset] = useSaved("coil", COIL);
  const r = coil(Object.fromEntries(Object.entries(v).map(([k, t]) => [k, num(t)])) as Parameters<typeof coil>[0]);
  return (
    <div className="tl">
      <div className="tl__in">
        <div className="tl-grid">
          {COIL_FIELDS.map(([key, label, unit]) => (
            <Field key={key} label={label} unit={unit} value={v[key]} onChange={(text) => set({ [key]: text })} />
          ))}
        </div>
        <button type="button" className="tl-link" onClick={reset}>
          Back to the example
        </button>
      </div>
      <div className="tl__out">
        {"error" in r && r.error ? (
          <Warn>{r.error}</Warn>
        ) : (
          r.supplyFlow && (
            <>
              <Answer note={`Outdoor air is ${show(r.share)}% of it. Condensate is about ${show(r.water, 1)} L an hour.`}>
                Supply <em>{show(r.supplyFlow)} L/s</em>. The coil does <em>{show(r.total, 1)} kW</em>.
              </Answer>
              <Chart room={r.room} out={r.out} mixed={r.mixed} supply={r.supply} />
              <Facts
                items={[
                  ["Coil sensible", `${show(r.sensible, 1)} kW`],
                  ["Sensible heat ratio", show(r.shr, 2)],
                  ["Air onto the coil", `${show(r.mixed.t, 1)} °C, ${show(r.mixed.rh)}%`],
                  ["Air off the coil", `${show(r.supply.t, 1)} °C, ${show(r.supply.rh)}%`],
                ]}
              />
              <p className="tl-small">Sea-level air. Fan heat and duct gains are not included, so add them to the coil load.</p>
            </>
          )
        )}
      </div>
    </div>
  );
}

/* ---------- Outdoor air ---------- */

type Room = { name: string; area: string; density: string; perPerson: string; exhaust: string };
const ROOMS: Room[] = [
  { name: "Open office", area: "180", density: "10", perPerson: "10", exhaust: "0" },
  { name: "Meeting room", area: "24", density: "2", perPerson: "10", exhaust: "0" },
];
const people = (r: Room) => (num(r.density) > 0 ? Math.ceil(num(r.area) / num(r.density) - 1e-9) : 0);
const fresh = (r: Room) => people(r) * num(r.perPerson);

function Outdoor() {
  const [v, set, reset] = useSaved("outdoor", { rooms: ROOMS });
  const good = v.rooms.filter((r) => Number.isFinite(fresh(r)));
  const total = good.reduce((sum, r) => sum + fresh(r), 0);
  const exhaust = good.reduce((sum, r) => sum + (num(r.exhaust) || 0), 0);
  return (
    <div className="tl tl--full">
      <Answer note={`${good.reduce((sum, r) => sum + people(r), 0)} people. Exhaust is ${show(exhaust)} L/s, so ${total >= exhaust ? `${show(total - exhaust)} L/s is left to keep the space at a slight positive pressure` : `${show(exhaust - total)} L/s more make-up air is needed`}.`}>
        Bring in <em>{show(total)} L/s</em> of outdoor air.
      </Answer>
      <Rows
        columns={[
          { key: "name", label: "Room", wide: true },
          { key: "area", label: "Area, m²" },
          { key: "density", label: "m² per person" },
          { key: "perPerson", label: "L/s per person" },
          { key: "exhaust", label: "Exhaust, L/s" },
        ]}
        rows={v.rooms}
        blank={{ name: "", area: "", density: "10", perPerson: "10", exhaust: "0" }}
        result={{ label: "Outdoor air", of: (r) => (Number.isFinite(fresh(r)) ? `${show(fresh(r))} L/s` : "") }}
        add="Add a room"
        onChange={(rooms) => set({ rooms })}
      />
      <div className="tl-actions">
        <button type="button" className="tl-link" onClick={() => download("outdoor-air.csv", [["Room", "Area m2", "m2 per person", "People", "L/s per person", "Outdoor air L/s", "Exhaust L/s"], ...good.map((r) => [r.name, r.area, r.density, people(r), r.perPerson, fresh(r), r.exhaust])])}>
          Download as CSV
        </button>
        <button type="button" className="tl-link" onClick={reset}>
          Back to the example
        </button>
      </div>
      <p className="tl-small">
        The rates are yours to set, and the numbers shown are only an example. Take the rate, the occupancy and any
        floor-area minimum for your room type from the edition of AS 1668.2 your project uses. For homes,{" "}
        <a className="text-link" href="https://ncc.abcb.gov.au/editions/ncc-2022/adopted/housing-provisions/10-health-and-amenity/part-108-condensation-management">
          NCC 2022 clause 10.8.2
        </a>{" "}
        asks for exhaust of at least 25 L/s from a bathroom or toilet and 40 L/s from a kitchen or laundry.
      </p>
    </div>
  );
}

/* ---------- Duct run ---------- */

type Part = { name: string; flow: string; width: string; height: string; length: string; k: string; fixed: string };
const RUN: Part[] = [
  { name: "Filter and coil", flow: "", width: "", height: "", length: "", k: "", fixed: "180" },
  { name: "Main duct", flow: "1160", width: "650", height: "300", length: "12", k: "", fixed: "" },
  { name: "Radius bend", flow: "1160", width: "650", height: "300", length: "", k: "0.25", fixed: "" },
  { name: "Branch take-off", flow: "240", width: "300", height: "200", length: "", k: "0.8", fixed: "" },
  { name: "Branch duct", flow: "240", width: "300", height: "200", length: "6", k: "", fixed: "" },
  { name: "Diffuser and flex", flow: "", width: "", height: "", length: "", k: "", fixed: "40" },
];
const z = (t: string) => num(t) || 0;
const loss = (p: Part) => pressure({ name: p.name, flow: z(p.flow), width: z(p.width), height: z(p.height), length: z(p.length), k: z(p.k), fixed: z(p.fixed) });

function Run() {
  const [v, set, reset] = useSaved("run", { parts: RUN, margin: "10", efficiency: "55" });
  const sum = v.parts.reduce((s, p) => s + loss(p).loss, 0);
  const total = sum * (1 + z(v.margin) / 100);
  const flow = Math.max(0, ...v.parts.map((p) => z(p.flow)));
  const power = num(v.efficiency) > 0 ? (flow / 1000) * (total / (num(v.efficiency) / 100)) : NaN;
  const worst = v.parts.reduce((a, p) => (loss(p).loss > loss(a).loss ? p : a), v.parts[0] ?? RUN[0]);
  return (
    <div className="tl tl--full">
      <Answer note={`${worst.name || "One item"} takes the most, ${show(loss(worst).loss)} Pa.${Number.isFinite(power) ? ` At ${show(flow)} L/s the fan draws about ${show(power)} W.` : ""}`}>
        The fan needs <em>{show(total)} Pa</em>.
      </Answer>
      <div className="tl-bars" aria-hidden="true">
        {v.parts.map((p, i) => (
          <span key={i} style={{ flexGrow: Math.max(0.001, loss(p).loss) }} title={`${p.name}: ${show(loss(p).loss)} Pa`} />
        ))}
      </div>
      <Rows
        columns={[
          { key: "name", label: "Item along the longest run", wide: true },
          { key: "flow", label: "L/s" },
          { key: "width", label: "W, mm" },
          { key: "height", label: "H, mm" },
          { key: "length", label: "Length, m" },
          { key: "k", label: "K" },
          { key: "fixed", label: "Fixed, Pa" },
        ]}
        rows={v.parts}
        blank={{ name: "", flow: "", width: "", height: "", length: "", k: "", fixed: "" }}
        result={{ label: "Loss", of: (p) => `${show(loss(p).loss)} Pa` }}
        add="Add an item"
        onChange={(parts) => set({ parts })}
      />
      <div className="tl-grid tl-grid--short">
        <Field label="Safety margin" unit="%" value={v.margin} onChange={(margin) => set({ margin })} />
        <Field label="Fan and motor efficiency" unit="%" value={v.efficiency} onChange={(efficiency) => set({ efficiency })} />
      </div>
      <div className="tl-actions">
        <button type="button" className="tl-link" onClick={() => download("duct-run.csv", [["Item", "L/s", "W mm", "H mm", "Length m", "K", "Fixed Pa", "Speed m/s", "Loss Pa"], ...v.parts.map((p) => [p.name, p.flow, p.width, p.height, p.length, p.k, p.fixed, loss(p).speed.toFixed(2), loss(p).loss.toFixed(1)]), ["Total with margin", "", "", "", "", "", "", "", total.toFixed(1)]])}>
          Download as CSV
        </button>
        <button type="button" className="tl-link" onClick={reset}>
          Back to the example
        </button>
      </div>
      <p className="tl-small">
        K values here are typical examples. Use the fitting tables or the maker&apos;s data for the real ones. For the longest run,{" "}
        <a className="text-link" href="https://ncc.abcb.gov.au/editions/ncc-2022/adopted/volume-one/j-energy-efficiency/part-j6-air-conditioning-and-ventilation">
          NCC 2022 clause J6D5
        </a>{" "}
        limits straight duct to an average of 1 Pa/m, flexible duct to 6 m, and most components to a set pressure.
      </p>
    </div>
  );
}

/* ---------- Pipes ---------- */

function Pipe() {
  const [v, set] = useSaved("pipe", { kw: "50", dt: "6", drop: "400", speed: "1.5", water: "chilled" });
  const r = pipes(num(v.kw), num(v.dt), WATER[v.water === "heating" ? "heating" : "chilled"], num(v.drop), num(v.speed));
  return (
    <div className="tl">
      <div className="tl__in">
        <Choice label="Water" value={v.water as "chilled" | "heating"} options={[["chilled", "Chilled, 10 °C"], ["heating", "Heating, 60 °C"]]} onChange={(water) => set({ water })} />
        <div className="tl-grid">
          <Field label="Load" unit="kW" value={v.kw} onChange={(kw) => set({ kw })} />
          <Field label="Temperature difference" unit="K" value={v.dt} onChange={(dt) => set({ dt })} />
          <Field label="Most friction" unit="Pa/m" value={v.drop} onChange={(drop) => set({ drop })} />
          <Field label="Most speed" unit="m/s" value={v.speed} onChange={(speed) => set({ speed })} />
        </div>
      </div>
      <div className="tl__out">
        {!r ? (
          <Warn>Fill in all four numbers, each above zero.</Warn>
        ) : (
          <>
            <Answer note={r.pick ? `Friction is ${show(r.pick.drop)} Pa/m at ${show(r.pick.speed, 2)} m/s.` : "Split the load, use steel, or allow more friction."}>
              {r.pick ? (
                <>
                  <em>DN {r.pick.dn}</em> copper carries <em>{show(r.flow, 2)} L/s</em>.
                </>
              ) : (
                <>No copper size up to DN 100 carries {show(r.flow, 1)} L/s within these limits.</>
              )}
            </Answer>
            <table className="tl-table">
              <thead>
                <tr>
                  <th scope="col">Size</th>
                  <th scope="col">Bore</th>
                  <th scope="col">Speed</th>
                  <th scope="col">Friction</th>
                </tr>
              </thead>
              <tbody>
                {r.list
                  .filter((p) => p.speed < 6)
                  .slice(0, 6)
                  .map((p) => (
                    <tr key={p.dn} className={p === r.pick ? "is-pick" : p.ok ? undefined : "is-no"}>
                      <th scope="row">DN {p.dn}</th>
                      <td>{show(p.bore, 1)} mm</td>
                      <td>{show(p.speed, 2)} m/s</td>
                      <td>{show(p.drop)} Pa/m</td>
                    </tr>
                  ))}
              </tbody>
            </table>
            <p className="tl-small">
              Bores are for AS 1432 Type B copper, from{" "}
              <a className="text-link" href="https://australwright.com.au/products/copper-brass-bronze/copper-tubing">
                a supplier&apos;s size table
              </a>
              . Plain water, straight pipe. Check them against your supplier&apos;s.
            </p>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- Drawing scale ---------- */

const SCALES = [1, 5, 10, 20, 50, 100, 200, 500];
const SHEETS: [string, number, number][] = [["A0", 1189, 841], ["A1", 841, 594], ["A2", 594, 420], ["A3", 420, 297]];

function Scale() {
  const [v, set] = useSaved("scale", { scale: "100", text: "2.5", length: "18", width: "11" });
  const s = num(v.scale);
  const text = num(v.text);
  const [l, w] = [num(v.length) * 1000, num(v.width) * 1000];
  const ok = s > 0 && text > 0;
  const fits = (a: number, b: number) => (l / s <= a - 60 && w / s <= b - 60) || (w / s <= a - 60 && l / s <= b - 60);
  const sheet = [...SHEETS].reverse().find(([, a, b]) => fits(a, b));
  return (
    <div className="tl">
      <div className="tl__in">
        <Choice label="Scale" value={v.scale} options={SCALES.map((n) => [String(n), `1:${n}`] as const)} onChange={(scale) => set({ scale })} />
        <div className="tl-grid">
          <Field label="Text height on paper" unit="mm" value={v.text} onChange={(t) => set({ text: t })} />
          <Field label="Building length" unit="m" value={v.length} onChange={(length) => set({ length })} />
          <Field label="Building width" unit="m" value={v.width} onChange={(width) => set({ width })} />
        </div>
      </div>
      <div className="tl__out">
        {!ok ? (
          <Warn>Enter a text height above zero.</Warn>
        ) : (
          <>
            <Answer note={l > 0 && w > 0 ? (sheet ? `The building prints at ${show(l / s)} × ${show(w / s)} mm, so an ${sheet[0]} sheet holds it with 30 mm to spare on each side.` : `At this scale it prints at ${show(l / s)} × ${show(w / s)} mm, too big for A0. Split the plan or use a smaller scale.`) : undefined}>
              Draw text <em>{show(text * s, text * s < 10 ? 1 : 0)} mm</em> high in model space.
            </Answer>
            <Facts items={[["Viewport zoom", `1/${s}xp`], ["Dimension scale", String(s)], ["LTSCALE", "1"], ["1 m on paper", `${show(1000 / s, 1)} mm`]]} />
            <p className="tl-small">LTSCALE 1 is for PSLTSCALE and MSLTSCALE both at 1. In an older drawing with both at 0, use {s} instead.</p>
          </>
        )}
      </div>
    </div>
  );
}

/* ---------- The page ---------- */

const TOOLS = [
  ["coil", "Supply air and coil", Coil],
  ["outdoor", "Outdoor air", Outdoor],
  ["run", "Fan pressure", Run],
  ["pipe", "Pipe size", Pipe],
  ["scale", "Drawing scale", Scale],
] as const;
type Id = (typeof TOOLS)[number][0];

export default function Toolbox() {
  const [id, setId] = useState<Id>("coil");
  useEffect(() => {
    const read = () => {
      const want = window.location.hash.slice(1);
      if (TOOLS.some(([key]) => key === want)) setId(want as Id);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, []);
  const choose = (key: Id) => {
    setId(key);
    window.history.replaceState(null, "", `#${key}`);
  };
  const Tool = TOOLS.find(([key]) => key === id)![2];
  return (
    <div className="toolbox">
      <div className="toolbox__tabs" role="tablist" aria-label="Calculators">
        {TOOLS.map(([key, name], i) => (
          <button
            key={key}
            id={`tab-${key}`}
            type="button"
            role="tab"
            aria-selected={key === id}
            aria-controls="toolbox-panel"
            tabIndex={key === id ? 0 : -1}
            onClick={() => choose(key)}
            onKeyDown={(event) => {
              const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
              if (!step) return;
              const next = TOOLS[(i + step + TOOLS.length) % TOOLS.length][0];
              choose(next);
              document.getElementById(`tab-${next}`)?.focus();
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div id="toolbox-panel" role="tabpanel" aria-labelledby={`tab-${id}`}>
        <Tool key={id} />
      </div>
    </div>
  );
}
