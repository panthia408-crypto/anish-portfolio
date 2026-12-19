"use client";

import DuctView from "./DuctView";
import { layout, ROOMS } from "./rooms";

const model = layout(ROOMS, 300, 1);

/** The default duct layout in 3D, for the home page. */
export default function DuctModelView() {
  return <DuctView model={model} label="3D model of an office floor with its air-conditioning ducts, and cool air moving to seven rooms. Arrow keys turn it." />;
}
