// Unpacks a Signed Web Bundle (.swbn) into swbn/unpacked/ (without touching or
// extracting any private signing key; .swbn only holds public signatures).
//
// Usage:
//   bun run unpack:swbn [path/to/webblox.swbn] [--out <dir>] [--max-file-bytes <n>]
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, relative, resolve } from "node:path";
import { Bundle } from "wbn";

const SWBN_DIR = import.meta.dirname;
const DEFAULT_INPUT = resolve(SWBN_DIR, "dist", "webblox.swbn");
const DEFAULT_OUT = resolve(SWBN_DIR, "unpacked");
// Magic bytes of the inner Web Bundle ("🌐📦")
const WBN_MAGIC = Buffer.from([0xf0, 0x9f, 0x8c, 0x90, 0xf0, 0x9f, 0x93, 0xa6]);

function parseArgs(argv) {
  let input = DEFAULT_INPUT;
  let out = DEFAULT_OUT;
  let maxFileBytes = Infinity;
  let hasInput = false;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === "--out" && argv[i + 1]) {
      out = resolve(argv[++i]);
    } else if (arg === "--max-file-bytes" && argv[i + 1]) {
      maxFileBytes = Number(argv[++i]);
      if (!Number.isFinite(maxFileBytes) || maxFileBytes <= 0) {
        throw new Error(`Invalid --max-file-bytes value: ${argv[i]}`);
      }
    } else if (!arg.startsWith("-") && !hasInput) {
      input = resolve(arg);
      hasInput = true;
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  return { input, out, maxFileBytes };
}

function findWebBundleOffset(buf) {
  let pos = 0;
  while (pos < buf.length) {
    const magicIdx = buf.indexOf(WBN_MAGIC, pos);
    if (magicIdx < 0) break;
    if (magicIdx >= 2 && buf[magicIdx - 1] === 0x48 && (buf[magicIdx - 2] & 0xe0) === 0x80) {
      return magicIdx - 2;
    }
    pos = magicIdx + 1;
  }
  throw new Error("Could not locate embedded Web Bundle inside .swbn");
}

function urlToRelativePath(rawUrl) {
  const url = new URL(rawUrl);
  let pathname = decodeURIComponent(url.pathname);
  if (pathname.endsWith("/")) pathname += "index.html";
  const rel = pathname.replace(/^\/+/, "");
  if (!rel || rel.split("/").includes("..")) {
    throw new Error(`Unsafe bundle entry path: ${rawUrl}`);
  }
  return rel;
}

async function main() {
  const { input, out, maxFileBytes } = parseArgs(process.argv.slice(2));
  const swbnBytes = await readFile(input);
  const wbnOffset = findWebBundleOffset(swbnBytes);
  const bundle = new Bundle(swbnBytes.subarray(wbnOffset));

  await rm(out, { recursive: true, force: true });
  await mkdir(out, { recursive: true });

  let written = 0;
  let skippedRedirects = 0;
  const omitted = [];
  let origin = null;

  for (const rawUrl of bundle.urls) {
    if (!origin) {
      const parsed = new URL(rawUrl);
      origin = `${parsed.protocol}//${parsed.host}`;
    }
    const response = bundle.getResponse(rawUrl);
    if (response.status !== 200) {
      skippedRedirects++;
      continue;
    }

    const rel = urlToRelativePath(rawUrl);
    const dest = resolve(out, rel);
    const check = relative(out, dest);
    if (!check || check.startsWith("..") || check.includes("\0")) {
      throw new Error(`Refusing to write outside target directory: ${dest}`);
    }

    const body = Buffer.from(response.body);
    if (body.byteLength > maxFileBytes) {
      omitted.push({ path: rel, bytes: body.byteLength });
      continue;
    }

    await mkdir(dirname(dest), { recursive: true });
    await writeFile(dest, body);
    written++;
  }

  let version = null;
  try {
    const manifest = JSON.parse(await readFile(resolve(out, ".well-known", "manifest.webmanifest"), "utf8"));
    version = manifest.version ?? null;
  } catch {}

  const meta = {
    sourceVersion: version,
    isolatedOrigin: origin,
    filesWritten: written,
    redirectsSkipped: skippedRedirects,
    omittedFiles: omitted,
  };
  await writeFile(resolve(out, "_bundle-meta.json"), `${JSON.stringify(meta, null, 2)}\n`);

  console.log(`[swbn] Unpacked ${written} files to ${out} (version ${version ?? "unknown"})`);
  if (skippedRedirects) console.log(`[swbn] Skipped ${skippedRedirects} non-200 redirect entries`);
  if (omitted.length) console.log(`[swbn] Omitted ${omitted.length} file(s) above ${maxFileBytes} bytes:`, omitted);
}

await main();
