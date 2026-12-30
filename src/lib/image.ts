import { readableTone } from "./tone";

const MAX_SIDE = 1200;
const MAX_INPUT = 15 * 1024 * 1024;

/** Reduz a foto no próprio navegador (WebP, até 1200 px) e lê a cor do topo para o fundo do card. */
export async function preparePhoto(file: File): Promise<{ blob: Blob; tone: string }> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type)) throw new Error("Envie uma foto em JPG, PNG ou WebP.");
  if (file.size > MAX_INPUT) throw new Error("A foto passa de 15 MB. Escolha uma menor.");

  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Não foi possível abrir esta foto. Tente outro arquivo.");
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
  ctx.fillStyle = "#482316";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const { data } = ctx.getImageData(0, 0, canvas.width, Math.max(1, Math.round(canvas.height * 0.12)));
  const sum = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) for (let c = 0; c < 3; c++) sum[c]! += data[i + c]!;
  const tone = "#" + sum.map((v) => Math.round(v / (data.length / 4)).toString(16).padStart(2, "0")).join("");

  const encode = (type: string) => new Promise<Blob | null>((r) => canvas.toBlob(r, type, 0.84));
  let blob = await encode("image/webp");
  if (blob?.type !== "image/webp") blob = await encode("image/jpeg"); // Safari antigo não gera WebP
  if (!blob) throw new Error("Não foi possível preparar a foto. Tente outro arquivo.");
  return { blob, tone: readableTone(tone) };
}

/** Caminhos "/images/…" acompanham a pasta em que o site foi publicado. */
export const photoUrl = (url: string) => (url.startsWith("/") ? import.meta.env.BASE_URL + url.slice(1) : url);
