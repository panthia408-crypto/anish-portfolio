// O-Wind CFD study page (/owind). The team runs the vent-ratio cases in parallel; results land in a Google Sheet.
import type { ReactNode } from "react";

/** Google Apps Script web app that returns the results sheet as JSON. Fetched in the browser, never at build time. */
export const OWIND_SHEET =
  "https://script.google.com/macros/s/AKfycbxp2JCHTXlzolHpnrSYfj5RgdXMJW4yNIbzvcuvV1ZL1Y4-cAy8n76fkUtDzTR0Pp4U_g/exec";

/** localStorage key for the setup checklist. Kept from the old owind.html so existing ticks survive. */
export const OWIND_STEPS_KEY = "owind_steps";

export const owindStats = [
  { figure: "3+", label: "vent ratios tested" },
  { figure: "6", label: "rotor speeds each" },
  { figure: "7 m/s", label: "wind speed" },
  { figure: "~0.6 M", label: "mesh cells per case" },
];

export const owindProcess = [
  "The turbine for each vent ratio is built automatically in SolidWorks and dropped into a shared Google Drive folder.",
  "Team laptops each pick a free case, mesh it, put it in a virtual wind tunnel and spin it at 0–15 rad/s.",
  "Torque, power and efficiency (Cp) upload by themselves to the results table.",
  "The best vent ratio is then refined and also tested at 3 m/s, a typical city wind.",
];

function Out({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="text-link" href={href} target="_blank" rel="noopener noreferrer">
      {children}
    </a>
  );
}

export type OwindStep = { title: string; body: ReactNode; tip?: ReactNode };

export const owindSteps: OwindStep[] = [
  {
    title: "Check your laptop",
    body: (
      <>
        Press <kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>Esc</kbd> to open Task Manager → click <b>Performance</b>. You need{" "}
        <b>Memory 8 GB or more</b> and <b>Cores 4 or more</b> (under CPU). Also about 30 GB free on drive C.
      </>
    ),
    tip: "If you have fewer than 4 cores, tell Anish.",
  },
  {
    title: "Install Ansys Student (the simulator)",
    body: (
      <>
        Go to <Out href="https://www.ansys.com/academic/students">ansys.com/academic/students</Out> → download{" "}
        <b>Ansys Student 2026 R1</b> → run the installer and click <b>Next</b> on every screen (keep all defaults).
      </>
    ),
    tip: "It is a big download (about 20 GB) and takes up to an hour. Skip this step if Ansys Student 2026 is already installed.",
  },
  {
    title: "Install Python",
    body: (
      <>
        Go to <Out href="https://www.python.org/downloads/release/python-3119/">python.org</Out> → scroll down →{" "}
        <b>Windows installer (64-bit)</b> → open it. On the first screen, <b>tick “Add python.exe to PATH”</b> at the
        bottom, then click <b>Install Now</b>.
      </>
    ),
    tip: "The PATH tick box is the one thing that matters here. If you missed it, run the installer again → Modify → tick it.",
  },
  {
    title: "Install Google Drive for desktop",
    body: (
      <>
        Go to <Out href="https://www.google.com/drive/download/">google.com/drive/download</Out> →{" "}
        <b>Download Drive for desktop</b> → install → sign in with the <b>same Gmail</b> that Anish shared the folder
        with.
      </>
    ),
    tip: (
      <>
        After it finishes, File Explorer shows a new drive called <b>Google Drive (G:)</b>.
      </>
    ),
  },
  {
    title: "Add the shared folder to your Drive",
    body: (
      <>
        Open <Out href="https://drive.google.com/drive/shared-with-me">drive.google.com → Shared with me</Out> →
        right-click <b>OWind_runs</b> → <b>Organize</b> → <b>Add shortcut</b> → <b>My Drive</b> → Add.
      </>
    ),
    tip: "Wait a minute, then check: File Explorer → Google Drive (G:) → My Drive → OWind_runs should be there.",
  },
  {
    title: "Unzip the runner",
    body: (
      <>
        Save <b>OWind_runner_friends.zip</b> (Anish sent it) → right-click it → <b>Extract All…</b> → choose your{" "}
        <b>Desktop</b> → Extract.
      </>
    ),
    tip: "Put it on the Desktop, not inside Google Drive.",
  },
  {
    title: "Wait for Anish's “GO”",
    body: "Nothing to do until Anish messages that the test passed.",
  },
  {
    title: "Start it",
    body: (
      <>
        Plug in the charger. Open the <b>OWind_runner</b> folder on your Desktop → double-click <b>START.bat</b>. A
        black window opens; the first time it installs a few things (a few minutes).
      </>
    ),
    tip: (
      <>
        If a blue box says “Windows protected your PC”: click <b>More info</b> → <b>Run anyway</b>. If Windows Firewall
        asks about Fluent: click <b>Allow</b>.
      </>
    ),
  },
  {
    title: "Leave it running",
    body: "Do not close the black window. Keep the laptop plugged in and the lid open. The fans will be loud: that is normal. One case takes a few hours; when it is done the laptop takes the next free case by itself.",
    tip: (
      <>
        Check progress any time in the <b>Live results</b> tab, or in Google Drive → OWind_runs → results → your case →
        STATUS.txt.
      </>
    ),
  },
];
