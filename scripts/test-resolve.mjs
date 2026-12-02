// Testes unitários com Node puro: entende o atalho "@/" (src/) e imports sem extensão (.ts/.tsx).
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const SRC = new URL("../src/", import.meta.url);

export async function resolve(specifier, context, next) {
  let spec = specifier.startsWith("@/") ? new URL(specifier.slice(2), SRC).href : specifier;
  if (spec.startsWith(".") || spec.startsWith("file:")) {
    const url = spec.startsWith("file:") ? spec : new URL(spec, context.parentURL).href;
    const path = fileURLToPath(url);
    if (!/\.[cm]?[jt]sx?$/.test(path)) {
      for (const ext of [".ts", ".tsx", "/index.ts"]) if (existsSync(path + ext)) return next(pathToFileURL(path + ext).href, context);
    }
    spec = url;
  }
  return next(spec, context);
}
