export const imageSrc = (image, fallback = "") => {
  if (!image) return fallback;
  if (/^(https?:|data:|blob:)/i.test(image)) return image;
  const trimmed = String(image).trim();
  const mime = trimmed.startsWith("iVBOR")
    ? "image/png"
    : trimmed.startsWith("R0lG")
    ? "image/gif"
    : "image/jpeg";
  return `data:${mime};base64,${trimmed}`;
};
