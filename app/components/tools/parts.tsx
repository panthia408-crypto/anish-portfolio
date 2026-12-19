"use client";

import { useEffect, useId, useState, type ReactNode } from "react";

/** State that survives a reload, kept only in this browser. Anything stored in an unexpected shape is ignored. */
export function useSaved<T extends object>(key: string, start: T): [T, (patch: Partial<T>) => void, () => void] {
  const [value, setValue] = useState(start);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let saved: Partial<T> | null = null;
    try {
      saved = JSON.parse(localStorage.getItem(`tools-${key}`) ?? "null");
    } catch {
      // Storage is off or the value is damaged: keep the example.
    }
    const same = (a: unknown, b: unknown) => typeof a === typeof b && Array.isArray(a) === Array.isArray(b);
    const good = saved && typeof saved === "object" && Object.entries(saved).every(([k, v]) => k in start && same(v, start[k as keyof T]));
    queueMicrotask(() => {
      if (good) setValue((now) => ({ ...now, ...saved }));
      setReady(true);
    });
    // The starting value never changes for a given tool.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(`tools-${key}`, JSON.stringify(value));
    } catch {
      // Storage is off: the tool still works, it just won't remember.
    }
  }, [key, ready, value]);
  return [value, (patch) => setValue((now) => ({ ...now, ...patch })), () => setValue(start)];
}

/** Text to number. Empty and unfinished input is NaN, so a tool can say what is missing. */
export const num = (text: string) => (text.trim() === "" ? NaN : Number(text.replace(",", ".")));
export const show = (n: number, digits = 0) => n.toLocaleString("en-AU", { maximumFractionDigits: digits, minimumFractionDigits: digits });

export function Field({ label, unit, value, onChange }: { label: string; unit?: string; value: string; onChange: (value: string) => void }) {
  const id = useId();
  return (
    <div className="tl-field">
      <label htmlFor={id}>{label}</label>
      <span className="tl-field__box">
        <input id={id} inputMode="decimal" autoComplete="off" value={value} onChange={(event) => onChange(event.target.value)} aria-invalid={!Number.isFinite(num(value))} />
        {unit && <span>{unit}</span>}
      </span>
    </div>
  );
}

export function Choice<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly (readonly [T, string])[]; onChange: (value: T) => void }) {
  return (
    <div className="tl-choice" role="group" aria-label={label}>
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={key === value} onClick={() => onChange(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}

export const Answer = ({ children, note }: { children: ReactNode; note?: ReactNode }) => (
  <div className="tl-answer" aria-live="polite">
    <p className="tl-answer__main">{children}</p>
    {note && <p className="tl-answer__note">{note}</p>}
  </div>
);

export const Facts = ({ items }: { items: [string, string][] }) => (
  <dl className="tl-facts">
    {items.map(([term, value]) => (
      <div key={term}>
        <dt>{term}</dt>
        <dd>{value}</dd>
      </div>
    ))}
  </dl>
);

type Column<R> = { key: keyof R & string; label: string; wide?: boolean };
/** An editable list of rows with one worked-out column at the end. */
export function Rows<R extends Record<string, string>>({ columns, rows, blank, result, add, onChange }: { columns: Column<R>[]; rows: R[]; blank: R; result: { label: string; of: (row: R) => string }; add: string; onChange: (rows: R[]) => void }) {
  return (
    <div className="tl-rows">
      <div className="tl-rows__scroll">
        <table>
          <thead>
            <tr>
              {columns.map((c) => (
                <th key={c.key} scope="col">
                  {c.label}
                </th>
              ))}
              <th scope="col">{result.label}</th>
              <th>
                <span className="sr-only">Remove</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {columns.map((c) => (
                  <td key={c.key} className={c.wide ? "is-wide" : undefined}>
                    <input
                      aria-label={`${c.label}, row ${i + 1}`}
                      inputMode={c.wide ? "text" : "decimal"}
                      value={String(row[c.key] ?? "")}
                      onChange={(event) => onChange(rows.map((r, j) => (j === i ? { ...r, [c.key]: event.target.value } : r)))}
                    />
                  </td>
                ))}
                <td className="tl-rows__out">{result.of(row)}</td>
                <td>
                  <button type="button" aria-label={`Remove row ${i + 1}`} onClick={() => onChange(rows.filter((_, j) => j !== i))}>
                    ×
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <button type="button" className="tl-link" onClick={() => onChange([...rows, blank])}>
        {add}
      </button>
    </div>
  );
}

export function download(name: string, rows: (string | number)[][]) {
  // A leading = + - or @ would run as a formula when the file opens in Excel.
  const cell = (v: string | number) => {
    const s = typeof v === "string" && /^[=+\-@\t]/.test(v) ? `'${v}` : String(v);
    return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const url = URL.createObjectURL(new Blob(["\ufeff" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
