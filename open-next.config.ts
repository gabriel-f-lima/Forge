import { defineCloudflareConfig } from "@opennextjs/cloudflare";
import staticAssetsIncrementalCache from "@opennextjs/cloudflare/overrides/incremental-cache/static-assets-incremental-cache";

// Site sem revalidação: as páginas pré-renderizadas vêm dos assets do Worker (sem R2).
export default defineCloudflareConfig({ incrementalCache: staticAssetsIncrementalCache });
