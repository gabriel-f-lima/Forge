"use client";

import dynamic from "next/dynamic";
import type { DemoPoint } from "./data";

// o Leaflet usa window: o mapa só existe no navegador
const DemoMap = dynamic(() => import("./DemoMap"), {
  ssr: false,
  loading: () => <div className="size-full animate-pulse bg-void" />,
});

export function DemoStage(props: { mapKey: string | null; center: [number, number]; radius: number; points: DemoPoint[]; label: string }) {
  return <DemoMap {...props} />;
}
