import type { Metadata } from "next";
import type { AreaId } from "@/types/forge";
import { getArea } from "./areas";

/** Metadados de página derivados do registro de áreas. */
export function areaMetadata(id: AreaId): Metadata {
  const area = getArea(id);
  return {
    title: area.title,
    description: area.summary,
    alternates: { canonical: area.href },
  };
}
