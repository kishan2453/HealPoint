import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import zlib from "zlib";
import connectDB from "../config/db.js";
import galleryModel from "../models/galleryModel.js";
import mongoose from "mongoose";

dotenv.config();

const width = 3840;
const height = 2160;
const outDir = path.resolve("generated-gallery");

const galleryItems = [
  {
    name: "Anand Hospital Main Entrance - 4K",
    category: "Hospital Photos",
    filename: "anand-hospital-main-entrance-4k.png",
    palette: ["#dff7ff", "#f8fbff", "#2563eb", "#10b981", "#0f172a"],
    scene: "entrance",
  },
  {
    name: "Premium Reception and Waiting Lounge - 4K",
    category: "Reception Area",
    filename: "premium-reception-waiting-lounge-4k.png",
    palette: ["#eef6ff", "#ffffff", "#0ea5e9", "#22c55e", "#1f2937"],
    scene: "reception",
  },
  {
    name: "Advanced Consultation Room - 4K",
    category: "Consultation Rooms",
    filename: "advanced-consultation-room-4k.png",
    palette: ["#f0fdf4", "#ffffff", "#14b8a6", "#3b82f6", "#111827"],
    scene: "consultation",
  },
  {
    name: "Modern Diagnostic and ICU Facility - 4K",
    category: "Facilities",
    filename: "modern-diagnostic-icu-facility-4k.png",
    palette: ["#eff6ff", "#ffffff", "#6366f1", "#06b6d4", "#111827"],
    scene: "facility",
  },
  {
    name: "Specialist Doctor Team Briefing - 4K",
    category: "Doctor Team",
    filename: "specialist-doctor-team-briefing-4k.png",
    palette: ["#f8fafc", "#ffffff", "#2563eb", "#0d9488", "#111827"],
    scene: "team",
  },
];

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return c >>> 0;
});

const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (const byte of buffer) {
    crc = crcTable[(crc ^ byte) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
};

const chunk = (type, data) => {
  const typeBuffer = Buffer.from(type);
  const lengthBuffer = Buffer.alloc(4);
  lengthBuffer.writeUInt32BE(data.length, 0);
  const crcBuffer = Buffer.alloc(4);
  crcBuffer.writeUInt32BE(crc32(Buffer.concat([typeBuffer, data])), 0);
  return Buffer.concat([lengthBuffer, typeBuffer, data, crcBuffer]);
};

const pngFromRgba = (pixels) => {
  const scanlineLength = width * 4 + 1;
  const raw = Buffer.alloc(scanlineLength * height);
  for (let y = 0; y < height; y += 1) {
    const rawOffset = y * scanlineLength;
    raw[rawOffset] = 0;
    pixels.copy(raw, rawOffset + 1, y * width * 4, (y + 1) * width * 4);
  }

  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6;
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;

  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", header),
    chunk("IDAT", zlib.deflateSync(raw, { level: 7 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
};

const hexToRgb = (hex) => {
  const value = hex.replace("#", "");
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16),
  ];
};

const blend = (a, b, t) => a.map((value, index) => Math.round(value + (b[index] - value) * t));

const putPixel = (pixels, x, y, color, alpha = 255) => {
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  const offset = (y * width + x) * 4;
  if (alpha >= 255) {
    pixels[offset] = color[0];
    pixels[offset + 1] = color[1];
    pixels[offset + 2] = color[2];
    pixels[offset + 3] = 255;
    return;
  }
  const inverse = 255 - alpha;
  pixels[offset] = Math.round((color[0] * alpha + pixels[offset] * inverse) / 255);
  pixels[offset + 1] = Math.round((color[1] * alpha + pixels[offset + 1] * inverse) / 255);
  pixels[offset + 2] = Math.round((color[2] * alpha + pixels[offset + 2] * inverse) / 255);
  pixels[offset + 3] = 255;
};

const rect = (pixels, x, y, w, h, color, alpha = 255) => {
  const x0 = Math.max(0, Math.floor(x));
  const y0 = Math.max(0, Math.floor(y));
  const x1 = Math.min(width, Math.floor(x + w));
  const y1 = Math.min(height, Math.floor(y + h));
  for (let yy = y0; yy < y1; yy += 1) {
    for (let xx = x0; xx < x1; xx += 1) putPixel(pixels, xx, yy, color, alpha);
  }
};

const circle = (pixels, cx, cy, radius, color, alpha = 255) => {
  const r2 = radius * radius;
  for (let y = Math.max(0, Math.floor(cy - radius)); y < Math.min(height, Math.ceil(cy + radius)); y += 1) {
    for (let x = Math.max(0, Math.floor(cx - radius)); x < Math.min(width, Math.ceil(cx + radius)); x += 1) {
      const d2 = (x - cx) ** 2 + (y - cy) ** 2;
      if (d2 <= r2) putPixel(pixels, x, y, color, alpha);
    }
  }
};

const line = (pixels, x0, y0, x1, y1, color, thickness = 6, alpha = 255) => {
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0));
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    circle(pixels, x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, thickness, color, alpha);
  }
};

const drawWindowGrid = (pixels, x, y, columns, rows, cellW, cellH, gap, color) => {
  for (let row = 0; row < rows; row += 1) {
    for (let col = 0; col < columns; col += 1) {
      const alpha = 150 + ((row + col) % 3) * 25;
      rect(pixels, x + col * (cellW + gap), y + row * (cellH + gap), cellW, cellH, color, alpha);
    }
  }
};

const fillBackground = (pixels, top, bottom) => {
  for (let y = 0; y < height; y += 1) {
    const base = blend(top, bottom, y / height);
    for (let x = 0; x < width; x += 1) {
      const glow = Math.sin((x / width) * Math.PI) * 14;
      putPixel(pixels, x, y, [
        Math.min(255, base[0] + glow),
        Math.min(255, base[1] + glow),
        Math.min(255, base[2] + glow),
      ]);
    }
  }
};

const drawPeople = (pixels, startX, y, count, accent, dark) => {
  for (let i = 0; i < count; i += 1) {
    const x = startX + i * 190;
    circle(pixels, x, y, 42, [238, 226, 214]);
    rect(pixels, x - 52, y + 55, 104, 190, [248, 250, 252]);
    rect(pixels, x - 42, y + 105, 84, 110, accent, 210);
    line(pixels, x - 28, y + 175, x - 58, y + 245, dark, 8, 180);
    line(pixels, x + 28, y + 175, x + 58, y + 245, dark, 8, 180);
  }
};

const addScene = (pixels, item) => {
  const [bgTop, bgBottom, primary, secondary, dark] = item.palette.map(hexToRgb);
  fillBackground(pixels, bgTop, bgBottom);
  circle(pixels, 530, 340, 260, primary, 28);
  circle(pixels, 3300, 420, 350, secondary, 24);
  rect(pixels, 0, 1640, width, 520, [226, 232, 240], 255);

  if (item.scene === "entrance") {
    rect(pixels, 650, 560, 2540, 1040, [255, 255, 255], 235);
    rect(pixels, 840, 760, 2160, 650, [219, 234, 254], 255);
    drawWindowGrid(pixels, 980, 865, 8, 4, 190, 95, 48, [59, 130, 246]);
    rect(pixels, 1750, 1030, 340, 570, dark, 215);
    rect(pixels, 1822, 1125, 196, 475, [15, 23, 42], 180);
    rect(pixels, 540, 1545, 2760, 75, primary, 255);
    line(pixels, 700, 560, 1920, 250, primary, 18, 220);
    line(pixels, 3140, 560, 1920, 250, primary, 18, 220);
    circle(pixels, 760, 1690, 110, secondary, 220);
    circle(pixels, 3080, 1690, 110, secondary, 220);
  }

  if (item.scene === "reception") {
    rect(pixels, 520, 520, 2800, 1140, [255, 255, 255], 245);
    rect(pixels, 850, 1200, 2140, 360, [226, 232, 240], 255);
    rect(pixels, 1020, 660, 1760, 330, [219, 234, 254], 255);
    drawWindowGrid(pixels, 1130, 740, 6, 2, 210, 90, 65, primary);
    rect(pixels, 1120, 1330, 440, 170, secondary, 230);
    rect(pixels, 1650, 1330, 440, 170, primary, 220);
    rect(pixels, 2180, 1330, 440, 170, secondary, 210);
    circle(pixels, 740, 1130, 80, [250, 204, 21], 180);
    drawPeople(pixels, 1240, 1040, 4, primary, dark);
  }

  if (item.scene === "consultation") {
    rect(pixels, 620, 500, 2600, 1160, [255, 255, 255], 245);
    rect(pixels, 930, 700, 920, 560, [226, 232, 240], 255);
    rect(pixels, 1030, 780, 720, 380, [219, 234, 254], 255);
    line(pixels, 2080, 760, 2820, 760, primary, 20, 240);
    line(pixels, 2080, 900, 2650, 900, secondary, 16, 230);
    line(pixels, 2080, 1040, 2760, 1040, primary, 16, 210);
    rect(pixels, 2020, 1190, 850, 260, [241, 245, 249], 255);
    circle(pixels, 1450, 1390, 140, primary, 210);
    circle(pixels, 2380, 1390, 140, secondary, 210);
    drawPeople(pixels, 1320, 1170, 2, secondary, dark);
  }

  if (item.scene === "facility") {
    rect(pixels, 620, 470, 2600, 1180, [255, 255, 255], 242);
    rect(pixels, 940, 760, 980, 470, [219, 234, 254], 255);
    circle(pixels, 1430, 995, 180, primary, 190);
    circle(pixels, 1430, 995, 95, [255, 255, 255], 255);
    rect(pixels, 2110, 760, 680, 520, [226, 232, 240], 255);
    line(pixels, 2220, 930, 2680, 930, secondary, 18, 240);
    line(pixels, 2220, 1030, 2600, 1030, primary, 18, 210);
    rect(pixels, 900, 1390, 2040, 140, dark, 170);
    for (let i = 0; i < 9; i += 1) line(pixels, 990 + i * 230, 1390, 1050 + i * 230, 1530, primary, 10, 170);
  }

  if (item.scene === "team") {
    rect(pixels, 600, 500, 2640, 1140, [255, 255, 255], 242);
    rect(pixels, 900, 690, 2040, 390, [219, 234, 254], 255);
    drawWindowGrid(pixels, 1030, 795, 6, 2, 220, 95, 58, primary);
    rect(pixels, 1120, 1260, 1600, 230, [241, 245, 249], 255);
    drawPeople(pixels, 1180, 980, 7, secondary, dark);
    line(pixels, 900, 1580, 2940, 1580, primary, 14, 220);
  }

  for (let i = 0; i < 36; i += 1) {
    const x = (i * 317) % width;
    const y = 1740 + ((i * 71) % 300);
    line(pixels, x, y, x + 110, y - 28, [148, 163, 184], 4, 80);
  }
};

const generateImage = (item) => {
  const pixels = Buffer.alloc(width * height * 4);
  addScene(pixels, item);
  return pngFromRgba(pixels);
};

const seed = async () => {
  await connectDB();
  fs.mkdirSync(outDir, { recursive: true });

  for (const item of galleryItems) {
    console.log(`Generating ${item.name}...`);
    const png = generateImage(item);
    const outputPath = path.join(outDir, item.filename);
    fs.writeFileSync(outputPath, png);

    await galleryModel.findOneAndUpdate(
      { name: item.name },
      {
        $set: {
          name: item.name,
          category: item.category,
          image: png.toString("base64"),
          mimeType: "image/png",
          size: png.length,
          width,
          height,
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );
    console.log(`Seeded ${item.name} (${Math.round(png.length / 1024)} KB)`);
  }

  console.log("Five 4K gallery images seeded successfully.");
  await mongoose.connection.close();
};

seed().catch(async (error) => {
  console.error(error);
  await mongoose.connection.close();
  process.exit(1);
});
