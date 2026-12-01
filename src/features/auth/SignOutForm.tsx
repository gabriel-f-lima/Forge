"use client";

import { signOut } from "@/auth/actions";
import { Button } from "@/components/ui/Button";
import { clearSavedSearches } from "@/features/prospect/saved-search";

/** Sair da conta também apaga a busca de prospecção guardada neste navegador. */
export function SignOutForm() {
  return (
    <form action={signOut} onSubmit={() => clearSavedSearches()}>
      <Button type="submit" variant="ghost" className="px-3">
        Sair da conta
      </Button>
    </form>
  );
}
