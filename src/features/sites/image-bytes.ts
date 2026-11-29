/**
 * Identifica a imagem pelos bytes (nunca pela extensão ou pelo tipo informado
 * pelo navegador) e lê as dimensões do cabeçalho. Só JPEG, PNG e WebP.
 */
export interface ImageInfo {
  ext: "jpg" | "png" | "webp";
  mime: "image/jpeg" | "image/png" | "image/webp";
  width: number;
  height: number;
}

const ascii = (b: Uint8Array, at: number, text: string) => [...text].every((c, i) => b[at + i] === c.charCodeAt(0));
const u16be = (b: Uint8Array, at: number) => (b[at] << 8) | b[at + 1];
const u32be = (b: Uint8Array, at: number) => ((b[at] << 24) >>> 0) + (b[at + 1] << 16) + (b[at + 2] << 8) + b[at + 3];
const u24le = (b: Uint8Array, at: number) => b[at] | (b[at + 1] << 8) | (b[at + 2] << 16);

function jpegSize(b: Uint8Array): [number, number] | null {
  let i = 2;
  while (i + 9 < b.length) {
    if (b[i] !== 0xff) return null;
    const marker = b[i + 1];
    if (marker === 0xd8 || (marker >= 0xd0 && marker <= 0xd7) || marker === 0x01) {
      i += 2;
      continue;
    }
    const length = u16be(b, i + 2);
    // SOF0–SOF15, exceto DHT (C4), JPG (C8) e DAC (CC)
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      return [u16be(b, i + 7), u16be(b, i + 5)];
    }
    if (length < 2) return null;
    i += 2 + length;
  }
  return null;
}

function webpSize(b: Uint8Array): [number, number] | null {
  if (ascii(b, 12, "VP8X")) return [u24le(b, 24) + 1, u24le(b, 27) + 1];
  if (ascii(b, 12, "VP8 ") && b[23] === 0x9d && b[24] === 0x01 && b[25] === 0x2a) {
    return [(b[26] | (b[27] << 8)) & 0x3fff, (b[28] | (b[29] << 8)) & 0x3fff];
  }
  if (ascii(b, 12, "VP8L") && b[20] === 0x2f) {
    const bits = b[21] | (b[22] << 8) | (b[23] << 16) | (b[24] << 24);
    return [(bits & 0x3fff) + 1, ((bits >>> 14) & 0x3fff) + 1];
  }
  return null;
}

export function sniffImage(b: Uint8Array): ImageInfo | null {
  if (b.length < 32) return null;
  let size: [number, number] | null = null;
  let info: Omit<ImageInfo, "width" | "height"> | null = null;
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) {
    info = { ext: "jpg", mime: "image/jpeg" };
    size = jpegSize(b);
  } else if (ascii(b, 0, "\x89PNG\r\n\x1a\n") && ascii(b, 12, "IHDR")) {
    info = { ext: "png", mime: "image/png" };
    size = [u32be(b, 16), u32be(b, 20)];
  } else if (ascii(b, 0, "RIFF") && ascii(b, 8, "WEBP")) {
    info = { ext: "webp", mime: "image/webp" };
    size = webpSize(b);
  }
  if (!info || !size || !size[0] || !size[1]) return null;
  return { ...info, width: size[0], height: size[1] };
}

/** Upload: o navegador já reduz e comprime; imagens de IA podem ser maiores. */
export const IMAGE_LIMITS = { upload: 2 * 1024 * 1024, ai: 5 * 1024 * 1024, side: 4096, minSide: 16 } as const;

/** Imagem aceita para o site: tipo reconhecido e dimensões dentro dos limites. */
export function acceptImage(b: Uint8Array, maxBytes: number = IMAGE_LIMITS.upload): ImageInfo | null {
  if (b.length > maxBytes) return null;
  const info = sniffImage(b);
  if (!info) return null;
  const { width, height } = info;
  if (width > IMAGE_LIMITS.side || height > IMAGE_LIMITS.side || width < IMAGE_LIMITS.minSide || height < IMAGE_LIMITS.minSide) return null;
  return info;
}
