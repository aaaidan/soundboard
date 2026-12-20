// Encodes sounds/*.wav to src/sounds/*.m4a: trims leading silence and
// normalises loudness. Skips outputs newer than both their source and this
// script. Usage: npm run encode-sounds (requires ffmpeg)
import { spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { basename } from "node:path";
import process from "node:process";

const TARGET_LUFS = -14;
const TRUE_PEAK_DB = -1.5;
/** Per-sound corrections (dB), tuned by ear where LUFS misjudges. */
const GAIN_DB = { airhorn: -7, "school-bell": 4 };
const TRIM =
    "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.005";

function ffmpeg(args) {
    const { status, stderr } = spawnSync(
        "ffmpeg",
        ["-v", "info", "-y", ...args],
        {
            encoding: "utf8",
        },
    );
    if (status !== 0) throw new Error(stderr);
    return stderr;
}

/** Two-pass loudnorm: measure first, then apply a fixed (linear) gain. */
function loudnorm(input, gainDb) {
    const target = `I=${TARGET_LUFS}:TP=${TRUE_PEAK_DB}:LRA=11`;
    const log = ffmpeg([
        "-i",
        input,
        "-af",
        `${TRIM},loudnorm=${target}:print_format=json`,
        "-f",
        "null",
        "-",
    ]);
    const m = JSON.parse(log.match(/\{[^{}]*\}/g).at(-1));
    const measured = [
        `measured_I=${m.input_i}`,
        `measured_TP=${m.input_tp}`,
        `measured_LRA=${m.input_lra}`,
        `measured_thresh=${m.input_thresh}`,
        `offset=${m.target_offset}`,
    ].join(":");
    return `${TRIM},loudnorm=${target}:${measured}:linear=true,volume=${gainDb}dB,aresample=48000`;
}

const modified = (path) => statSync(path).mtimeMs;
mkdirSync("src/sounds", { recursive: true });
for (const file of readdirSync("sounds").filter((f) => f.endsWith(".wav"))) {
    const input = `sounds/${file}`;
    const name = basename(file, ".wav");
    const output = `src/sounds/${name}.m4a`;
    const sources = [modified(input), modified(process.argv[1])];
    if (existsSync(output) && modified(output) > Math.max(...sources)) continue;
    process.stdout.write(`Encoding ${input}\n`);
    ffmpeg([
        "-i",
        input,
        "-af",
        loudnorm(input, GAIN_DB[name] ?? 0),
        "-c:a",
        "aac",
        "-b:a",
        "128k",
        output,
    ]);
}
