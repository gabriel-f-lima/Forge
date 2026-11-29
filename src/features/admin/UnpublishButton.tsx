"use client";

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { adminUnpublishAction } from "@/features/sites/actions";

export function UnpublishButton({ slug }: { slug: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(`Tirar /sites/${slug} do ar? O dono pode publicar de novo depois.`)) return;
        start(async () => {
          const res = await adminUnpublishAction(slug);
          if (res.ok) router.refresh();
          else window.alert(res.error);
        });
      }}
      className="text-[0.75rem] text-ink-400 transition-colors hover:text-danger disabled:opacity-50"
    >
      {pending ? "Tirando…" : "Tirar do ar"}
    </button>
  );
}
