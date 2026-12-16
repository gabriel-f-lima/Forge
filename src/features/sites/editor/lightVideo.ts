/**
 * Deixa o vídeo da fal leve e fácil de rolar, no próprio navegador do editor (WebCodecs + mediabunny,
 * carregado só aqui): 1280×720, H.264 a ~2,5 Mb/s, sem áudio e com quadro-chave a cada 0,25 s.
 * O vídeo da fal (1080p, ~7–11 MB) tem um quadro-chave só: cada busca ao rolar teria de decodificar
 * desde o início. Navegador sem suporte devolve null e o servidor pede a compressão à fal.
 */
export async function lightVideo(source: string, onProgress?: (p: number) => void): Promise<Blob | null> {
  if (typeof VideoEncoder === "undefined" || typeof VideoDecoder === "undefined") return null;
  try {
    const mb = await import("mediabunny");
    const quality = new mb.Quality({ bitrate: 2_500_000 });
    if (!(await mb.canEncodeVideo("avc", { width: 1280, height: 720, quality }))) return null;
    const res = await fetch(source);
    if (!res.ok) return null;
    const input = new mb.Input({ source: new mb.BlobSource(await res.blob()), formats: mb.ALL_FORMATS });
    const target = new mb.BufferTarget();
    const output = new mb.Output({ format: new mb.Mp4OutputFormat({ fastStart: "in-memory" }), target });
    const conversion = await mb.Conversion.init({
      input,
      output,
      video: { width: 1280, height: 720, fit: "cover", codec: "avc", quality, keyFrameInterval: 0.25, forceTranscode: true },
      audio: { discard: true },
    });
    if (!conversion.isValid) return null;
    if (onProgress) conversion.onProgress = (p) => onProgress(p);
    await conversion.execute();
    return target.buffer ? new Blob([target.buffer], { type: "video/mp4" }) : null;
  } catch (e) {
    console.warn("[video] não deu para deixar leve no navegador:", e);
    return null;
  }
}

/** Recorta a foto no meio em 16:9 (o formato do vídeo) e devolve um JPEG de até 1600 px de largura. */
export async function cropPoster(src: string): Promise<Blob> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.src = src;
  await img.decode();
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  // maior retângulo 16:9 dentro da foto, centralizado
  const cw = Math.min(w, Math.round((h * 16) / 9));
  const ch = Math.round((cw * 9) / 16);
  // foto pequena é ampliada até 960 px (o mínimo que a IA anima bem)
  const outW = Math.min(1600, Math.max(960, cw));
  const outH = Math.round((outW * 9) / 16);
  const canvas = document.createElement("canvas");
  canvas.width = outW;
  canvas.height = outH;
  canvas.getContext("2d")!.drawImage(img, Math.round((w - cw) / 2), Math.round((h - ch) / 2), cw, ch, 0, 0, outW, outH);
  return new Promise((ok, fail) => canvas.toBlob((b) => (b ? ok(b) : fail(new Error("crop"))), "image/jpeg", 0.9));
}
