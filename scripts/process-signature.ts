// Traces the hand-lettered signature frames in content/signature/ into src/signature/frames.ts,
// which the Signature component inlines as svg.
//
// The animation steps through a "strip" of frames: WRITE plays once and holds on its last frame,
// then each idle boil plays BOIL once (or on repeat), landing back on that last WRITE frame.
//
// Requires `potrace` on PATH (provided by the flake dev shell).
import { readdir, mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { spawn } from "node:child_process";
import sharp from "sharp";

// --- knobs -----------------------------------------------------------------

/** source frame numbers (1-based, matching filenames) for writing the name. the last one is the resting frame */
const WRITE = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14];
/** one boil cycle. should end on the resting frame so repeats and stops are seamless */
const BOIL = [13, 12, 11, 10, 11, 12, 13, 14];

/** width (in px) the alpha mask is traced at, and the svg viewBox width.
 *  lower = smaller paths, smoother/blobbier shapes */
const TRACE_WIDTH = 400;
/** transparent padding (source px) around the union of every frame's bounding box */
const PAD = 8;

// potrace: -t speckle size, -a corner threshold (higher = rounder), -O curve optimization tolerance
const POTRACE_ARGS = ["-t", "4", "-a", "1.2", "-O", "0.4"];

// ---------------------------------------------------------------------------

const ROOT = join(import.meta.dirname!, "..");
const SRC_DIR = join(ROOT, "content", "signature");
const MODULE_PATH = join(ROOT, "src", "signature", "frames.ts");

const files = (await readdir(SRC_DIR)).filter(f => /^\d+\.png$/.test(f)).sort();
const frameNumbers = files.map(f => parseInt(f, 10));
for (const n of [...WRITE, ...BOIL])
  if (!frameNumbers.includes(n)) throw new Error(`frame ${n} not found in ${SRC_DIR}`);
if (WRITE.length < 2 || BOIL.length < 1) throw new Error("WRITE needs 2+ frames and BOIL 1+");
if (BOIL.at(-1) !== WRITE.at(-1))
  console.warn(`warning: BOIL ends on ${BOIL.at(-1)} but rests on ${WRITE.at(-1)}, expect a jump after each boil`);

/** alpha channel of every source frame, full resolution */
const alphas = await Promise.all(files.map(async f => {
  const { data, info } = await sharp(join(SRC_DIR, f)).ensureAlpha().extractChannel(3).raw()
    .toBuffer({ resolveWithObject: true });
  return { file: f, data, width: info.width, height: info.height };
}));

const { width: srcW, height: srcH } = alphas[0];
for (const a of alphas)
  if (a.width !== srcW || a.height !== srcH)
    throw new Error(`${a.file} is ${a.width}x${a.height}, expected ${srcW}x${srcH}`);

// union bounding box so every frame keeps its registration
let [x0, y0, x1, y1] = [srcW, srcH, -1, -1];
for (const { data } of alphas)
  for (let p = 0; p < data.length; p++) if (data[p] > 0) {
    const x = p % srcW, y = (p / srcW) | 0;
    if (x < x0) x0 = x; if (x > x1) x1 = x;
    if (y < y0) y0 = y; if (y > y1) y1 = y;
  }
x0 = Math.max(0, x0 - PAD); y0 = Math.max(0, y0 - PAD);
x1 = Math.min(srcW - 1, x1 + PAD); y1 = Math.min(srcH - 1, y1 + PAD);
const crop = { left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 };

const W = TRACE_WIDTH;
const H = Math.round(crop.height * W / crop.width);
console.log(`crop ${crop.width}x${crop.height}+${crop.left}+${crop.top} -> viewBox ${W}x${H}`);

function potrace(pgm: Buffer): Promise<string> {
  return new Promise((resolve, reject) => {
    const proc = spawn("potrace", ["-", "-s", "--flat", ...POTRACE_ARGS, "-o", "-"]);
    let out = "", err = "";
    proc.stdout.on("data", d => out += d);
    proc.stderr.on("data", d => err += d);
    proc.on("error", e => reject(new Error(`couldn't run potrace (is the flake dev shell loaded?): ${e.message}`)));
    proc.on("close", code => code === 0 ? resolve(out) : reject(new Error(`potrace exited ${code}: ${err}`)));
    proc.stdin.on("error", () => {}); // surfaced via close + stderr instead
    proc.stdin.end(pgm);
  });
}

async function trace(i: number): Promise<string> {
  // potrace traces dark pixels, so negate the thresholded alpha
  const px = await sharp(alphas[i].data, { raw: { width: srcW, height: srcH, channels: 1 } })
    .extract(crop).resize(W, H, { fit: "fill", kernel: "lanczos3" })
    .threshold(128).negate().extractChannel(0).raw().toBuffer();
  const svg = await potrace(Buffer.concat([Buffer.from(`P5\n${W} ${H}\n255\n`), px]));
  // potrace emits <g transform="translate(0,H) scale(0.1,-0.1)">, which the component reproduces
  if (!svg.includes(`translate(0.000000,${H}.000000) scale(0.100000,-0.100000)`))
    throw new Error("unexpected potrace transform; update the component to match");
  const paths = [...svg.matchAll(/<path d="([^"]+)"/g)].map(m => m[1].replace(/\s+/g, " ").trim());
  return paths.join(" ");
}

const used = [...new Set([...WRITE, ...BOIL])].sort((a, b) => a - b);
const paths = await Promise.all(used.map(n => trace(frameNumbers.indexOf(n))));
const strip = [...WRITE, ...BOIL].map(n => used.indexOf(n));

const module = `// generated by scripts/process-signature.ts — do not edit
export const signature = {
  /** viewBox size */
  width: ${W},
  height: ${H},
  /** traced outlines, one per source frame used */
  paths: ${JSON.stringify(paths)},
  /** animation order, as indexes into \`paths\`: the write frames, then one boil cycle */
  strip: ${JSON.stringify(strip)},
  /** strip index of the resting frame (the last write frame). also the number of write steps */
  rest: ${WRITE.length - 1},
  /** strip index where the boil cycle starts */
  boilStart: ${WRITE.length},
  /** frames in one boil cycle */
  boilSteps: ${BOIL.length},
} as const;
`;
await mkdir(join(ROOT, "src", "signature"), { recursive: true });
await writeFile(MODULE_PATH, module);
console.log(`wrote ${MODULE_PATH} (${(Buffer.byteLength(module) / 1024).toFixed(1)} KiB)`);
