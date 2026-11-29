/**
 * Prepara a foto antes do upload, no navegador: corrige a rotação, reduz para no
 * máximo 2048 px e recodifica (WebP; JPEG no Safari antigo). Recodificar descarta
 * os metadados da foto (localização GPS, modelo do celular etc.).
 */
const MAX_SIDE = 2048;
const MAX_BYTES = 1.9 * 1024 * 1024;
const ACCEPTED = ["image/jpeg", "image/png", "image/webp"];

const toBlob = (canvas: HTMLCanvasElement, type: string, quality: number) =>
  new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, quality));

export async function prepareImage(file: File): Promise<Blob> {
  if (!ACCEPTED.includes(file.type)) throw new Error("Formato não aceito. Use JPG, PNG ou WebP.");
  if (file.size > 25 * 1024 * 1024) throw new Error("Imagem grande demais (máximo de 25 MB antes de reduzir).");
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error("Não foi possível ler essa imagem.");
  });
  let side = MAX_SIDE;
  for (let attempt = 0; attempt < 4; attempt++) {
    const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) break;
    let blob = await toBlob(canvas, "image/webp", 0); // descobre se o navegador gera WebP
    const webp = blob?.type === "image/webp";
    if (!webp) {
      ctx.fillStyle = "#ffffff"; // JPEG não tem transparência
      ctx.fillRect(0, 0, canvas.width, canvas.height);
    }
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    blob = await toBlob(canvas, webp ? "image/webp" : "image/jpeg", attempt === 0 ? 0.85 : 0.72);
    if (blob && blob.size <= MAX_BYTES) {
      bitmap.close();
      return blob;
    }
    side = Math.round(side * 0.75);
  }
  bitmap.close();
  throw new Error("Não foi possível reduzir essa imagem. Tente outra.");
}
