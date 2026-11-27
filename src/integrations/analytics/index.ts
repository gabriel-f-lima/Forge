/**
 * Camada de analytics. Os componentes chamam `track()` sem saber qual
 * ferramenta está por trás; plugue o provedor real em `send`.
 */
export type AnalyticsEvent =
  | { name: "cta_click"; props: { id: string; location: string } }
  | { name: "build_type_selected"; props: { type: string } }
  | { name: "pipeline_stage_viewed"; props: { stage: string } }
  | { name: "module_focused"; props: { module: string } }
  | { name: "library_search"; props: { q: string } }
  | { name: "library_filter"; props: { facet: string; value: string } }
  | { name: "doc_favorite"; props: { slug: string; on: boolean } }
  | { name: "code_copied"; props: { id: string } }
  | { name: "playground_run"; props: { id: string; scenario?: string } };

function send(event: AnalyticsEvent) {
  if (process.env.NODE_ENV === "development") {
    console.debug("[analytics]", event.name, event.props);
  }
}

export function track(event: AnalyticsEvent) {
  try {
    send(event);
  } catch {
    // analytics nunca deve quebrar a interface
  }
}
