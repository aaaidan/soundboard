// Generates placeholder sounds and app icons. Usage: node scripts/generate-assets.mjs
import { Buffer } from "node:buffer";
import { writeFileSync } from "node:fs";
import { deflateSync } from "node:zlib";

const RATE = 22050;
const TAU = 2 * Math.PI;

function synth(seconds, sample) {
    return Float32Array.from({ length: Math.floor(seconds * RATE) }, (_, i) =>
        sample(i / RATE),
    );
}

function wav(samples) {
    const data = Buffer.alloc(samples.length * 2);
    samples.forEach((s, i) =>
        data.writeInt16LE(
            Math.round(Math.max(-1, Math.min(1, s)) * 32767),
            i * 2,
        ),
    );
    const header = Buffer.alloc(44);
    header.write("RIFF", 0);
    header.writeUInt32LE(36 + data.length, 4);
    header.write("WAVEfmt ", 8);
    header.writeUInt32LE(16, 16);
    header.writeUInt16LE(1, 20);
    header.writeUInt16LE(1, 22);
    header.writeUInt32LE(RATE, 24);
    header.writeUInt32LE(RATE * 2, 28);
    header.writeUInt16LE(2, 32);
    header.writeUInt16LE(16, 34);
    header.write("data", 36);
    header.writeUInt32LE(data.length, 40);
    return Buffer.concat([header, data]);
}

const fade = (t, length) => Math.min(1, t / 0.01, (length - t) / 0.02);

const bellPartials = [
    [1, 1],
    [2.4, 0.6],
    [3.0, 0.4],
    [4.5, 0.25],
    [5.9, 0.15],
];
const bell = synth(3, (t) => {
    const age = t % 1;
    const tone = bellPartials.reduce(
        (sum, [ratio, gain]) =>
            sum +
            gain *
                Math.sin(TAU * 880 * ratio * t) *
                Math.exp(-age * (2 + ratio)),
        0,
    );
    return 0.35 * tone * fade(t, 3);
});

const alarm = synth(3.2, (t) => {
    const on = t % 0.5 < 0.3;
    const tone =
        Math.sign(Math.sin(TAU * 2900 * t)) * 0.5 + Math.sin(TAU * 1450 * t);
    return on ? 0.25 * tone * fade(t % 0.5, 0.3) : 0;
});

let sirenPhase = 0;
const siren = synth(4, (t) => {
    const hz = 1000 + 400 * Math.sin(TAU * 0.5 * t - Math.PI / 2);
    sirenPhase += (TAU * hz) / RATE;
    const tone = Math.sin(sirenPhase) + 0.3 * Math.sin(2 * sirenPhase);
    return 0.35 * tone * fade(t, 4);
});

const horn = synth(2, (t) => {
    const tone = [415, 523, 622].reduce(
        (sum, hz) => sum + (2 * ((t * hz) % 1) - 1),
        0,
    );
    return 0.18 * tone * fade(t, 2);
});

for (const [name, samples] of Object.entries({ bell, alarm, siren, horn })) {
    writeFileSync(`src/sounds/${name}.wav`, wav(samples));
}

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
