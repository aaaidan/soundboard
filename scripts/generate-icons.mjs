// Generates placeholder app icons. Usage: node scripts/generate-icons.mjs
import { Buffer } from "node:buffer";
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

function crc32(buf) {
    let c;
    const table = Array.from({ length: 256 }, (_, n) => {
        c = n;
        for (let k = 0; k < 8; k++)
            c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
        return c >>> 0;
    });
    return (
        (buf.reduce(
            (acc, b) => table[(acc ^ b) & 0xff] ^ (acc >>> 8),
            0xffffffff,
        ) ^
            0xffffffff) >>>
        0
    );
}

function chunk(type, body) {
    const head = Buffer.alloc(8);
    head.writeUInt32BE(body.length, 0);
    head.write(type, 4);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])));
    return Buffer.concat([head, body, crc]);
}

/** Four coloured quadrants on a dark background, mirroring the app layout. */
function icon(size) {
    const colors = [
        [229, 57, 53],
        [30, 136, 229],
        [67, 160, 71],
        [251, 140, 0],
    ];
    const pad = size * 0.12;
    const gap = size * 0.04;
    const cell = (size - 2 * pad - gap) / 2;
    const rows = [];
    for (let y = 0; y < size; y++) {
        const row = Buffer.alloc(1 + size * 3);
        for (let x = 0; x < size; x++) {
            const qx = Math.floor((x - pad) / (cell + gap));
            const qy = Math.floor((y - pad) / (cell + gap));
            const inX = (x - pad) % (cell + gap) < cell;
            const inY = (y - pad) % (cell + gap) < cell;
            const hit = qx >= 0 && qx < 2 && qy >= 0 && qy < 2 && inX && inY;
            const [r, g, b] = hit ? colors[qy * 2 + qx] : [17, 17, 17];
            row.set([r, g, b], 1 + x * 3);
        }
        rows.push(row);
    }
    const ihdr = Buffer.alloc(13);
    ihdr.writeUInt32BE(size, 0);
    ihdr.writeUInt32BE(size, 4);
    ihdr.set([8, 2, 0, 0, 0], 8);
    return Buffer.concat([
        Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        chunk("IHDR", ihdr),
        chunk("IDAT", deflateSync(Buffer.concat(rows))),
        chunk("IEND", Buffer.alloc(0)),
    ]);
}

for (const [file, size] of [
    ["apple-touch-icon.png", 180],
    ["icon-192.png", 192],
    ["icon-512.png", 512],
]) {
    writeFileSync(`public/${file}`, icon(size));
}
