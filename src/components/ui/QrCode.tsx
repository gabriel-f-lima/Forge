import { encode } from "uqr";

/** Matriz do QR (com 2 módulos de margem). */
export function qrMatrix(text: string) {
  return encode(text, { ecc: "M", border: 2 });
}

/** Caminho SVG dos módulos escuros, sem os três "olhos" (desenhados à parte, arredondados). */
function modulesPath(data: boolean[][], size: number) {
  const eye = (x: number, y: number) => {
    const inBox = (ox: number, oy: number) => x >= ox && x < ox + 7 && y >= oy && y < oy + 7;
    return inBox(2, 2) || inBox(size - 9, 2) || inBox(2, size - 9);
  };
  let d = "";
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) if (data[y][x] && !eye(x, y)) d += `M${x + 0.08} ${y + 0.08}h0.84v0.84h-0.84z`;
  }
  return d;
}

/**
 * QR Code em SVG, escuro sobre claro (o que os leitores de câmera leem melhor).
 * Os olhos dos cantos são arredondados; o resto fica em módulos quadrados.
 */
export function QrCode({ value, className, label }: { value: string; className?: string; label?: string }) {
  const { size, data } = qrMatrix(value);
  const eyes = [
    [2, 2],
    [size - 9, 2],
    [2, size - 9],
  ];
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className={className} role="img" aria-label={label ?? `QR Code para ${value}`} shapeRendering="geometricPrecision">
      <rect width={size} height={size} rx={size * 0.08} fill="#f4f6f3" />
      <path d={modulesPath(data, size)} fill="#07100b" />
      {eyes.map(([x, y]) => (
        <g key={`${x}-${y}`} fill="none">
          <rect x={x + 0.5} y={y + 0.5} width={6} height={6} rx={1.8} stroke="#07100b" strokeWidth={1} />
          <rect x={x + 2} y={y + 2} width={3} height={3} rx={0.9} fill="#07100b" />
        </g>
      ))}
    </svg>
  );
}

/** Baixa o QR como PNG (desenha o SVG num canvas). Só no navegador. */
export async function downloadQrPng(svg: SVGSVGElement, fileName: string, px = 1024) {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  copy.setAttribute("width", String(px));
  copy.setAttribute("height", String(px));
  copy.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  const xml = new XMLSerializer().serializeToString(copy);
  const url = URL.createObjectURL(new Blob([xml], { type: "image/svg+xml" }));
  try {
    const img = new Image();
    img.decoding = "async";
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error("qr_image"));
      img.src = url;
    });
    const canvas = document.createElement("canvas");
    canvas.width = px;
    canvas.height = px;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("qr_canvas");
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(img, 0, 0, px, px);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/png"));
    if (!blob) throw new Error("qr_blob");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = fileName;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  } finally {
    URL.revokeObjectURL(url);
  }
}
