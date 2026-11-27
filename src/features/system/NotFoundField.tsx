"use client";

import { MatrixField } from "@/components/matrix/MatrixField";
import { formWord, shapeFrom } from "@/lib/matrix/forms";

const shape = shapeFrom(formWord("404"), (g) => ({ x: 2, y: 2, w: g.cols - 4, h: Math.floor(g.rows * 0.55) }));

export function NotFoundField() {
  return <MatrixField preset="hero" config={{ boot: { duration: 900, origin: "center" } }} shape={shape} transition={{ duration: 1600, order: "random" }} />;
}
