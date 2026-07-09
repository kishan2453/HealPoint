export const imageSrc = (image, fallback = "") => {
  if (!image) return fallback;
  if (/^(https?:|data:|blob:)/i.test(image)) {
    if (/^https:\/\/images\.unsplash\.com/i.test(image)) {
      const separator = image.includes("?") ? "&" : "?";
      return /[?&]q=/i.test(image) ? image : `${image}${separator}q=95&w=1800&dpr=2`;
    }
    return image;
  }
  const trimmed = String(image).trim();
  const mime = trimmed.startsWith("iVBOR")
    ? "image/png"
    : trimmed.startsWith("R0lG")
    ? "image/gif"
    : "image/jpeg";
  return `data:${mime};base64,${trimmed}`;
};
