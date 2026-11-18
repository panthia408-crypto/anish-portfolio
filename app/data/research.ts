// Final year project. Content follows the research brief (November 2026).
// Images live in public/o wind photos/. An image without a src draws a hatched placeholder in its place.

/** The folder of project images in public/. Spaces are encoded so the paths work as URLs. */
const PHOTOS = "/o%20wind%20photos";

export type ResearchImage = {
  src?: string;
  width?: number;
  height?: number;
  alt: string;
  /** Shown in the hatched frame until the image exists. */
  placeholder: string;
  caption: string;
};

export const research = {
  title: "How vent area and vent ratio change an omnidirectional wind turbine's power",
  summary:
    "My final-year project at Thapathali Campus, IOE, supervised by Asst. Prof. Suman Acharya. A four-blade turbine that turns with wind from any direction. Now in design and CFD simulation; fabricated and documented by 15 Mangsir.",

  timeline: [
    { when: "6th semester, 2025", label: "Idea & scoping", state: "done" },
    { when: "Now", label: "CAD design & CFD simulation", state: "now" },
    { when: "Next", label: "Vent study & fabrication", state: "next" },
    { when: "By 15 Mangsir", label: "Testing & documentation", state: "next" },
  ] as const,

  hero: {
    src: `${PHOTOS}/v_1/hero_CAD_v1.png`,
    alt: "SolidWorks model of the v1 turbine: four curved blades meeting at ball joints, with fin ladders visible inside the blade channels",
    width: 872,
    height: 670,
    placeholder: "[ CAD render, full turbine ]",
    caption:
      "Parametric SolidWorks model (v1): four blades forming a tetrahedron, 334 mm across, with fixed inlet fins, variable vent fins and a lens opening into the hollow core.",
  } satisfies ResearchImage,

  specs: [
    { term: "My role", value: "3D design & CFD setup" },
    { term: "Supervisor", value: "Asst. Prof. Suman Acharya" },
    { term: "Measuring", value: "Torque, and from it power and Cp" },
    { term: "Method", value: "CAD → CFD → fabrication → testing" },
    { term: "Tools", value: "SolidWorks, Ansys Fluent" },
    { term: "Model", value: "4-blade tetrahedron, Ø 334 mm" },
    { term: "Status", value: "Baseline simulated, vent study next" },
  ],

  question: [
    "What happens to an omnidirectional wind turbine's torque, and so its power, when the area of its vents and the ratio of inlet to outlet vent area change?",
    "The original O-Wind design is patented. It narrows each air channel from inlet to outlet at a fixed 2:1 ratio, but its makers have published no power data. As far as we know, no one has tested how that ratio changes performance. That's what we're measuring.",
  ],

  role: [
    "I build the turbine in SolidWorks as a fully parametric model. One set of variables drives the size, the wall thickness and every vent, so each variant we test is a number change rather than a redesign.",
    "I also set up the simulation: the rotating air domain in Ansys SpaceClaim, a 520,000-cell mesh sized to fit the student licence, and a rotating-frame CFD model in Fluent that reports the torque on the turbine at different speeds.",
  ],

  pipeline: [
    { tool: "SolidWorks", step: "Parametric model", note: "one variable set" },
    { tool: "SpaceClaim", step: "Rotating air domain", note: "cylinder in a box" },
    { tool: "Fluent Meshing", step: "520,000 cells", note: "student licence" },
    { tool: "Fluent", step: "Rotating frame", note: "torque per speed" },
    { tool: "Result", step: "Torque → power, Cp", note: "per vent variant" },
  ],

  status: [
    "The first full model (v1) is simulated. Held still in a 7 m/s wind, it produces a small starting torque. Spinning, its torque reverses, so this baseline would only turn slowly.",
    "Comparing it with the original patent pointed to two likely causes, mirrored blade pairs and closed narrowing channels, and those now shape the vent study.",
  ],

  causes: ["Mirrored blade pairs", "Closed narrowing channels"],

  // Three slots. They show the v1 blade for now; once the vent variants exist, switch figuresTitle
  // to "Vent variants" and swap the images (and add the v1 mesh and mid-plane velocity plot).
  figuresTitle: "Inside one blade",
  figures: [
    {
      src: `${PHOTOS}/v_1/blade_section.png`,
      width: 875,
      height: 694,
      alt: "Section through one v1 blade: a triangular guide sheet with a ladder of fins across it",
      placeholder: "[ One blade, cut-away ]",
      caption: "One v1 blade in section: the guide sheet and its ladder of fins.",
    },
    {
      src: `${PHOTOS}/v_1/fixed%20fins.png`,
      width: 1158,
      height: 583,
      alt: "One blade channel with the fixed inlet fins highlighted in blue",
      placeholder: "[ Fixed fins ]",
      caption: "Fixed inlet fins, highlighted, inside one blade channel.",
    },
    {
      src: `${PHOTOS}/v_1/variable%20fins.png`,
      width: 481,
      height: 594,
      alt: "One blade with the variable vent fins highlighted in blue",
      placeholder: "[ Variable fins ]",
      caption: "Variable vent fins, highlighted: the vents the study resizes.",
    },
  ] as ResearchImage[],

  hvac: "Sizing an opening to move air efficiently is the same problem as sizing grilles, diffusers and duct sections. In this project I learned to model it end to end: geometry, mesh, airflow and the force it produces.",
};
