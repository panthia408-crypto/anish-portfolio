"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import JoinSteps from "./JoinSteps";
import LiveResults from "./LiveResults";

const TABS = [
  { id: "about", label: "The project" },
  { id: "join", label: "Join the simulation run" },
  { id: "live", label: "Live results" },
] as const;

type TabId = (typeof TABS)[number]["id"];

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

function readTab(): TabId {
  const hash = window.location.hash.slice(1);
  return hash === "join" || hash === "live" ? hash : "about";
}

/** Three views of the study. #join and #live in the URL open those views directly. */
export default function OwindTabs({ about }: { about: ReactNode }) {
  const active = useSyncExternalStore(subscribe, readTab, () => "about" as TabId);

  const select = (id: TabId) => {
    const url = id === "about" ? window.location.pathname + window.location.search : `#${id}`;
    window.history.replaceState(window.history.state, "", url);
    window.dispatchEvent(new HashChangeEvent("hashchange"));
  };

  return (
    <div className="owind container">
      <div className="entries__filters owind__tabs" role="tablist" aria-label="O-Wind study">
        {TABS.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            id={`owind-tab-${tab.id}`}
            aria-controls={`owind-panel-${tab.id}`}
            aria-selected={active === tab.id}
            className="entries__filter owind__tab"
            onClick={() => select(tab.id)}
          >
            {tab.label}
          </button>
        ))}
      </div>

      <div role="tabpanel" id="owind-panel-about" aria-labelledby="owind-tab-about" hidden={active !== "about"}>
        {about}
      </div>
      <div role="tabpanel" id="owind-panel-join" aria-labelledby="owind-tab-join" hidden={active !== "join"}>
        <JoinSteps />
      </div>
      <div role="tabpanel" id="owind-panel-live" aria-labelledby="owind-tab-live" hidden={active !== "live"}>
        <LiveResults active={active === "live"} />
      </div>
    </div>
  );
}
