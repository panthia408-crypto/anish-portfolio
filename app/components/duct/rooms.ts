import { roundFor, sizeMain } from "../../lib/duct";
import type { DuctModel } from "../three/ductModel";
import type { Tag } from "../three/DuctScene";

export type Room = { id: number; x: number; side: "up" | "down"; flow: number };

/** Positions are in drawing units. 1 unit is 35 mm of building. */
export const ROOMS: Room[] = [
  { id: 1, x: 175, side: "up", flow: 180 },
  { id: 2, x: 235, side: "down", flow: 120 },
  { id: 3, x: 300, side: "up", flow: 150 },
  { id: 4, x: 360, side: "down", flow: 240 },
  { id: 5, x: 425, side: "up", flow: 150 },
  { id: 6, x: 485, side: "down", flow: 120 },
  { id: 7, x: 550, side: "up", flow: 200 },
];
export const START = 110;
const UNIT = 0.035;

/** Branches use round duct, made in these diameters (mm). */
const ROUND = [100, 125, 150, 200, 250, 300, 350, 400];
export const branchFor = (flow: number, target: number) => {
  const needed = roundFor(flow, target);
  return ROUND.find((d) => d >= needed) ?? ROUND[ROUND.length - 1];
};

/** The sized layout in metres, for the 3D view. */
export function layout(rooms: Room[], depth: number, target: number): DuctModel {
  const at = (x: number) => (x - START) * UNIT - 0.6;
  return {
    length: at(640),
    depth: 9,
    main: sizeMain(
      rooms.map((r) => ({ at: r.x, flow: r.flow })),
      START,
      depth,
      target,
    ).map((s) => ({ from: at(s.from), to: at(s.to), width: s.width / 1000, height: s.height / 1000, speed: s.speed })),
    rooms: rooms.map((r) => ({ id: r.id, x: at(r.x) - 0.25, z: r.side === "up" ? -2.9 : 2.9, dia: branchFor(r.flow, target) / 1000, flow: r.flow })),
  };
}

/** Size tags for the 3D view: each length of main, and the room being changed. */
export function tags(model: DuctModel, picked: number): Tag[] {
  const mm = (m: number) => Math.round(m * 1000);
  const room = model.rooms.find((r) => r.id === picked);
  return [
    ...model.main.map((p, i): Tag => ({ key: `main-${i}`, at: [(p.from + p.to) / 2, 3.25 + p.height / 2, 0], text: `${mm(p.width)} × ${mm(p.height)}` })),
    ...(room ? [{ key: "room", at: [room.x, 3.1, room.z], text: `Room ${room.id}: ${room.flow ? `${room.flow} L/s, Ø${mm(room.dia)}` : "closed"}`, strong: true } satisfies Tag] : []),
  ];
}
