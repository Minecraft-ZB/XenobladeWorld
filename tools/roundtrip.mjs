import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildCardArtifacts, assembleCardFromSource } from './build.mjs';
import { extractCard } from './extract.mjs';
import { decodeCardFromPngBuffer, diffJson, sha256File } from './lib/png-card.mjs';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--root') args.root = argv[++i];
    else if (token === '--against-snapshot') args.againstSnapshot = true;
    else if (token === '--help' || token === '-h') args.help = true;
    else throw new Error(`Unknown argument: ${token}`);
  }
  return args;
}

export function runRoundtrip({ rootDir, againstSnapshot = false }) {
  const absRoot = path.resolve(rootDir || process.cwd());
  const srcDir = path.join(absRoot, 'src');
  const snapshotDir = path.join(absRoot, 'snapshot');
  const sandboxRoot = path.join(absRoot, '.sandbox');
  const buildSandbox = path.join(sandboxRoot, 'rt-build');
  const reextractSandbox = path.join(sandboxRoot, 'rt-reextract');

  fs.rmSync(buildSandbox, { recursive: true, force: true });
  fs.rmSync(reextractSandbox, { recursive: true, force: true });
  fs.mkdirSync(buildSandbox, { recursive: true });
  fs.mkdirSync(reextractSandbox, { recursive: true });

  // 1. Build into sandbox A
  const built = buildCardArtifacts({
    rootDir: absRoot,
    srcDir,
    snapshotDir,
    outDir: buildSandbox,
    artifactName: 'roundtrip-card',
  });

  const builtCard = JSON.parse(fs.readFileSync(built.json.path, 'utf8'));

  // 2. Decode built PNG directly and compare with built JSON
  const decodedBuiltPng = decodeCardFromPngBuffer(fs.readFileSync(built.png.path));
  const pngVsJsonDiffs = diffJson(builtCard, decodedBuiltPng.card, '$', 20);

  // 3. Re-extract built PNG into sandbox B, then re-assemble from sandbox B src
  extractCard({
    inputPath: built.png.path,
    outRoot: reextractSandbox,
    force: true,
  });
  const reassembledCard = assembleCardFromSource(path.join(reextractSandbox, 'src'));
  const reextractDiffs = diffJson(builtCard, reassembledCard, '$', 20);

  // 4. Optional baseline check against snapshot/decoded-card.json
  let snapshotDiffs = null;
  if (againstSnapshot) {
    const snapshotCard = JSON.parse(
      fs.readFileSync(path.join(snapshotDir, 'decoded-card.json'), 'utf8'),
    );
    snapshotDiffs = diffJson(snapshotCard, builtCard, '$', 20);
  }

  // 5. Verify original received PNG hash unchanged when present locally
  const snapManifestPath = path.join(snapshotDir, 'snapshot-manifest.json');
  const snapManifest = fs.existsSync(snapManifestPath)
    ? JSON.parse(fs.readFileSync(snapManifestPath, 'utf8'))
    : null;
  const originalBasename = snapManifest?.source?.basename || 'XenobladeWorld-v0.60.png';
  const expectedOriginalSha256 = snapManifest?.source?.sha256 || null;
  const originalPath = path.resolve(absRoot, '..', originalBasename);
  const originalExists = fs.existsSync(originalPath);
  const originalSha256Now = originalExists ? sha256File(originalPath) : null;
  const originalCheckSkipped = !originalExists || !expectedOriginalSha256;
  const originalUnchanged = originalExists && expectedOriginalSha256
    ? originalSha256Now === expectedOriginalSha256
    : null;

  if (originalCheckSkipped) {
    console.warn(`[roundtrip] external baseline ../${originalBasename} not present; skipped external baseline hash check`);
  }

  const passed = pngVsJsonDiffs.length === 0
    && reextractDiffs.length === 0
    && (!againstSnapshot || (snapshotDiffs && snapshotDiffs.length === 0))
    && (originalCheckSkipped || originalUnchanged === true);

  const report = {
    passed,
    againstSnapshot,
    builtJsonBytes: built.json.bytes,
    builtPngBytes: built.png.bytes,
    builtPngSha256: built.png.sha256,
    pngVsJsonDiffCount: pngVsJsonDiffs.length,
    pngVsJsonDiffs,
    reextractDiffCount: reextractDiffs.length,
    reextractDiffs,
    ...(againstSnapshot ? {
      snapshotDiffCount: snapshotDiffs.length,
      snapshotDiffs,
    } : {}),
    originalFile: {
      path: originalPath,
      expectedSha256: expectedOriginalSha256,
      actualSha256: originalSha256Now,
      unchanged: originalUnchanged,
      skipped: originalCheckSkipped,
    },
  };

  if (!passed) {
    console.error(JSON.stringify(report, null, 2));
    process.exitCode = 1;
  }
  return report;
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url))) {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: node tools/roundtrip.mjs --root <workspace-dir> [--against-snapshot]');
    process.exit(0);
  }
  const report = runRoundtrip({
    rootDir: args.root,
    againstSnapshot: Boolean(args.againstSnapshot),
  });
  console.log(JSON.stringify(report, null, 2));
}
