"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useEffect, useRef, useState, type ComponentProps } from "react";

const DuctScene = dynamic(() => import("../three/DuctScene"), { ssr: false });

/** Holds the space for the 3D duct model and fetches its code as it comes near the screen. A picture stands in without WebGL2. */
export default function DuctView({ onFail, ...props }: ComponentProps<typeof DuctScene>) {
  const ref = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const box = ref.current;
    if (!box) return;
    const io = new IntersectionObserver(([entry]) => entry.isIntersecting && setNear(true), { rootMargin: "500px" });
    io.observe(box);
    return () => io.disconnect();
  }, []);

  const still = <Image src="/images/duct-model.webp" alt={failed ? props.label : ""} fill sizes="(min-width: 64rem) 60vw, 100vw" className="duct3d-still" />;
  return (
    <div ref={ref} className="duct3d-box">
      {failed ? (
        still
      ) : (
        near && (
          <DuctScene
            {...props}
            onFail={() => {
              setFailed(true);
              onFail?.();
            }}
          />
        )
      )}
      <noscript>{still}</noscript>
    </div>
  );
}
