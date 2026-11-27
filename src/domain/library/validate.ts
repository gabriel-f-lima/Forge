import type { Block, LibraryDoc } from "@/types/library";

const PLAYGROUNDS = new Set(["ai-request", "prompt-template", "json-extract"]);

function walk(blocks: Block[], visit: (b: Block) => void) {
  for (const b of blocks) {
    visit(b);
    if (b.type === "steps") b.steps.forEach((s) => walk(s.blocks, visit));
  }
}

/**
 * Validação estrutural do acervo. Roda no build (via service): um conteúdo
 * inconsistente quebra o build em vez de quebrar a página em produção.
 */
export function validateLibrary(docs: LibraryDoc[]): string[] {
  const errors: string[] = [];
  const slugs = new Set<string>();

  for (const d of docs) {
    const at = `[${d.slug}]`;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(d.slug)) errors.push(`${at} slug inválido`);
    if (slugs.has(d.slug)) errors.push(`${at} slug duplicado`);
    slugs.add(d.slug);
    if (d.popularity < 0 || d.popularity > 100) errors.push(`${at} popularity fora de 0–100`);
    if (Number.isNaN(Date.parse(d.updatedAt))) errors.push(`${at} updatedAt inválido`);
    if (!d.learn.length) errors.push(`${at} sem "o que você vai aprender"`);

    if (d.status === "publicado") {
      if (!d.sections.length) errors.push(`${at} publicado sem seções`);
      if (!d.checklist.length) errors.push(`${at} publicado sem checklist final`);
    }

    const ids = new Set<string>();
    for (const s of d.sections) {
      if (ids.has(s.id)) errors.push(`${at} seção duplicada: ${s.id}`);
      ids.add(s.id);
      walk(s.blocks, (b) => {
        if (b.type === "playground" && !PLAYGROUNDS.has(b.playground)) errors.push(`${at} playground desconhecido: ${b.playground}`);
        if (b.type === "code" && b.annotations) {
          const lines = b.code.split("\n").length;
          for (const a of b.annotations) if (a.lines[1] > lines) errors.push(`${at} anotação "${a.label}" fora do código`);
        }
        if (b.type === "interface") {
          const declared = new Set(b.markers.map((m) => m.n));
          const used = JSON.stringify(b).match(/"marker":(\d+)/g)?.map((m) => Number(m.split(":")[1])) ?? [];
          for (const n of used) if (!declared.has(n)) errors.push(`${at} marcador ${n} sem legenda`);
        }
      });
    }
  }

  for (const d of docs) {
    for (const n of d.next) if (n.slug && !slugs.has(n.slug)) errors.push(`[${d.slug}] próximo passo aponta para slug inexistente: ${n.slug}`);
  }
  return errors;
}
