// A duct workshop as a production line: six steps, a shared pool of people, and limited floor space between steps.
// Times are examples for learning, in minutes of work per duct, not measurements of a real workshop.

export const STEPS = [
  { name: "Cut", minutes: 4 },
  { name: "Fold", minutes: 6 },
  { name: "Seam", minutes: 8 },
  { name: "Flange", minutes: 12 },
  { name: "Insulate", minutes: 15 },
  { name: "Check", minutes: 5 },
] as const;

export const PEOPLE = 10;
/** Ducts that fit on the floor in front of each step. */
export const SPACE = 14;
export const START = [2, 2, 1, 1, 2, 2];
/** The end of the slider: no rule about unfinished ducts, only the space there is. */
export const NO_LIMIT = 40;

export type Piece = { id: number; step: number; state: "waiting" | "working" | "blocked"; slot: number; done: number; born: number };
type Job = { piece: Piece; total: number; left: number } | null;
export type Line = {
  time: number;
  crew: number[];
  limit: number;
  queues: Piece[][];
  jobs: Job[][];
  seed: number;
  next: number;
  finished: number;
  leadSum: number;
  leadCount: number;
};

export function createLine(crew: readonly number[], limit: number, seed = 7): Line {
  return { time: 0, crew: [...crew], limit, queues: STEPS.map(() => []), jobs: STEPS.map(() => []), seed, next: 1, finished: 0, leadSum: 0, leadCount: 0 };
}

function random(line: Line) {
  line.seed = (line.seed * 48271) % 2147483647;
  return line.seed / 2147483647;
}

/** No two ducts take the same time: 60% to 140% of the average, most often near it. */
const duration = (line: Line, step: number) => STEPS[step].minutes * (0.6 + 0.4 * (random(line) + random(line)));

export const inShop = (line: Line) => line.queues.reduce((n, q) => n + q.length, 0) + line.jobs.reduce((n, j) => n + j.filter(Boolean).length, 0);

/** Moves the line on by dt minutes. Returns the ducts that were finished. */
export function advance(line: Line, dt: number): Piece[] {
  line.time += dt;
  const out: Piece[] = [];
  // From the last step back to the first, so space freed ahead is used in the same moment.
  for (let s = STEPS.length - 1; s >= 0; s--) {
    const jobs = line.jobs[s];
    while (jobs.length < line.crew[s]) jobs.push(null);
    jobs.forEach((job, slot) => {
      if (!job) return;
      job.left -= dt;
      job.piece.done = Math.min(1, 1 - job.left / job.total);
      if (job.left > 0) return;
      if (s === STEPS.length - 1) {
        line.finished++;
        line.leadSum += line.time - job.piece.born;
        line.leadCount++;
        out.push(job.piece);
      } else if (line.queues[s + 1].length < SPACE) {
        Object.assign(job.piece, { step: s + 1, state: "waiting", slot: 0, done: 0 });
        line.queues[s + 1].push(job.piece);
      } else {
        job.piece.state = "blocked";
        return;
      }
      jobs[slot] = null;
    });
    // A person who was moved away finishes the duct in hand first.
    while (jobs.length > line.crew[s] && jobs.includes(null)) jobs.splice(jobs.indexOf(null), 1);
    for (let slot = 0; slot < Math.min(jobs.length, line.crew[s]); slot++) {
      if (jobs[slot]) continue;
      let piece: Piece | undefined;
      if (s > 0) piece = line.queues[s].shift();
      else if (line.limit >= NO_LIMIT || inShop(line) < line.limit) piece = { id: line.next++, step: 0, state: "working", slot, done: 0, born: line.time };
      if (!piece) break;
      const total = duration(line, s);
      Object.assign(piece, { state: "working", slot });
      jobs[slot] = { piece, total, left: total };
    }
  }
  return out;
}

export type Result = { perHour: number; lead: number; wip: number; busy: number[]; slowest: number; pace: number };

/** Runs ten shifts after two to settle, and reports what the line really does. */
export function measure(crew: readonly number[], limit: number): Result {
  const pace = Math.max(...STEPS.map((s, i) => (crew[i] ? s.minutes / crew[i] : Infinity)));
  const slowest = STEPS.findIndex((s, i) => (crew[i] ? s.minutes / crew[i] : Infinity) === pace);
  if (!Number.isFinite(pace)) return { perHour: 0, lead: Infinity, wip: 0, busy: crew.map(() => 0), slowest, pace };
  const line = createLine(crew, limit);
  const dt = 0.25;
  const settle = 960 / dt;
  const run = 4800 / dt;
  for (let i = 0; i < settle; i++) advance(line, dt);
  Object.assign(line, { finished: 0, leadSum: 0, leadCount: 0 });
  let wip = 0;
  const busy = STEPS.map(() => 0);
  for (let i = 0; i < run; i++) {
    advance(line, dt);
    wip += inShop(line);
    line.jobs.forEach((jobs, s) => jobs.forEach((j) => { if (j?.piece.state === "working") busy[s] += 1 / crew[s]; }));
  }
  return { perHour: line.finished / 80, lead: line.leadSum / Math.max(1, line.leadCount), wip: wip / run, busy: busy.map((b) => b / run), slowest, pace };
}

/** Every way to share the people out, keeping the one with the best pace and then the most even load. */
export function balance(people = PEOPLE): number[] {
  let best = STEPS.map(() => 1);
  let score: [number, number] = [Infinity, Infinity];
  const walk = (at: number, left: number, crew: number[]) => {
    if (at === STEPS.length - 1) {
      const full = [...crew, left];
      const loads = full.map((n, i) => STEPS[i].minutes / n);
      const s: [number, number] = [Math.max(...loads), loads.reduce((a, b) => a + b * b, 0)];
      if (s[0] < score[0] - 1e-9 || (Math.abs(s[0] - score[0]) < 1e-9 && s[1] < score[1])) [best, score] = [full, s];
      return;
    }
    for (let n = 1; n <= left - (STEPS.length - 1 - at); n++) walk(at + 1, left - n, [...crew, n]);
  };
  walk(0, people, []);
  return best;
}
