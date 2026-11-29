import { permanentRedirect } from "next/navigation";

/** Guias agora ficam dentro da Biblioteca (mesmo acervo, sem página duplicada). */
export default function GuidesRedirect() {
  permanentRedirect("/biblioteca?formato=guia");
}
