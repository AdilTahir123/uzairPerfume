// Runs in the browser. Big phone photos (5 to 10 MB) are shrunk before upload so the form is not rejected by the host's
// request-size limit (Vercel allows about 4.5 MB per request in total). Small files are left untouched.
export async function shrinkImage(file: File, maxSide = 1800, quality = 0.86): Promise<File> {
  if (!/^image\/(jpeg|png|webp)$/.test(file.type) || file.size < 900 * 1024) return file;
  try {
    const bmp = await createImageBitmap(file);
    const k = Math.min(1, maxSide / Math.max(bmp.width, bmp.height));
    const w = Math.round(bmp.width * k);
    const h = Math.round(bmp.height * k);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    if (!g) return file;
    g.fillStyle = "#fff";
    g.fillRect(0, 0, w, h);
    g.drawImage(bmp, 0, 0, w, h);
    const blob = await new Promise<Blob | null>((r) => c.toBlob(r, "image/jpeg", quality));
    if (!blob || blob.size >= file.size) return file;
    return new File([blob], file.name.replace(/\.\w+$/, "") + ".jpg", { type: "image/jpeg" });
  } catch {
    return file;
  }
}

// Replaces the files inside a file input with their shrunk versions.
export async function shrinkInput(input: HTMLInputElement) {
  const files = Array.from(input.files ?? []);
  if (files.length === 0) return;
  const out = await Promise.all(files.map((f) => shrinkImage(f)));
  const dt = new DataTransfer();
  out.forEach((f) => dt.items.add(f));
  input.files = dt.files;
}
