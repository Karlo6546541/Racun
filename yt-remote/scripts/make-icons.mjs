// Generira PNG ikone (tamna podloga + bijeli trokut "play") bez ovisnosti.
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";

function crc32(buf) {
  let c, crc = ~0;
  for (let n = 0; n < buf.length; n++) { c = (crc ^ buf[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; crc = (crc >>> 8) ^ c; }
  return ~crc >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
  const td = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td));
  return Buffer.concat([len, td, crc]);
}
function png(size, scale) { // scale = udio trokuta u slici (maskable: manji)
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cx = size / 2, h = size * scale, x0 = cx - h * 0.35, x1 = cx + h * 0.55;
  for (let y = 0; y < size; y++) {
    raw[y * (size * 4 + 1)] = 0;
    for (let x = 0; x < size; x++) {
      const t = (x - x0) / (x1 - x0); // 0..1 duž trokuta
      const inside = t >= 0 && t <= 1 && Math.abs(y - size / 2) <= (h / 2) * (1 - t);
      const o = y * (size * 4 + 1) + 1 + x * 4;
      const col = inside ? [255, 255, 255] : [10, 10, 10];
      raw[o] = col[0]; raw[o + 1] = col[1]; raw[o + 2] = col[2]; raw[o + 3] = 255;
    }
  }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4); ihdr[8] = 8; ihdr[9] = 6;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
mkdirSync("public/icons", { recursive: true });
writeFileSync("public/icons/icon-192.png", png(192, 0.5));
writeFileSync("public/icons/icon-512.png", png(512, 0.5));
writeFileSync("public/icons/maskable-512.png", png(512, 0.32));
writeFileSync("public/icons/apple-touch-icon.png", png(180, 0.5));
console.log("ikone generirane");
