"use client";

import { useMemo } from "react";
import { MatrixField } from "@/components/matrix/MatrixField";
import { pipelineForms, shapeFrom, type PipelineFormId } from "@/lib/matrix/forms";

/** Pré-visualização de uma forma da biblioteca da malha. */
export function FormPreview({ form }: { form: PipelineFormId }) {
  const shape = useMemo(() => shapeFrom(pipelineForms[form], (g) => ({ x: 1, y: 1, w: g.cols - 2, h: g.rows - 2 })), [form]);
  return (
    <MatrixField
      preset="still"
      config={{ cell: 6, gap: 2, breakpoints: undefined }}
      shape={shape}
      transition={{ duration: 1200, order: "sweep-x" }}
    />
  );
}
