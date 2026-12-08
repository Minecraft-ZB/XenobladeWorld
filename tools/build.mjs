import fs from 'node:fs';
import path from 'node:path';
import {
  embedCardIntoPngShell,
  restoreEol,
  sha256Buffer,
} from './lib/png-card.mjs';

function parseArgs(argv) {
  const args = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === '--root') args.root = argv[++i];
    else if (token === '--src') args.src = argv[++i];
    else if (token === '--snapshot') args.snapshot = argv[++i];
    else if (token === '--out') args.out = argv[++i];
    else if (token === '--name') args.name = argv[++i];
    else if (token === '--help' || token === '-h') args.help = true;
    else throw new Error(`Unknown argument: ${token}`);
  }
  return args;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function reconstructObject(keyOrder, valueMap) {
  const out = {};
  const added = new Set();
  for (const k of keyOrder) {
    if (k in valueMap) {
      out[k] = valueMap[k];
      added.add(k);
    }
  }
  for (const k of Object.keys(valueMap)) {
    if (!added.has(k)) out[k] = valueMap[k];
  }
  return out;
}

export function assembleCardFromSource(srcDir) {
  const absSrc = path.resolve(srcDir);
  const cardMeta = readJson(path.join(absSrc, 'card.meta.json'));

  // 1. Text fields
  const fieldsMeta = readJson(path.join(absSrc, 'fields', '_meta.json'));
  const textValues = {};
  for (const f of fieldsMeta.fields) {
    const raw = fs.readFileSync(path.join(absSrc, 'fields', f.file), 'utf8');
    textValues[f.key] = restoreEol(raw, f.eol);
  }

  // 2. Regex scripts
  const regexIndex = readJson(path.join(absSrc, 'regex', 'index.json'));
  const regexScripts = regexIndex.scripts.map(item => {
    const merged = { ...item.entry };
    if (item.replaceStringFile) {
      const raw = fs.readFileSync(path.join(absSrc, 'regex', item.replaceStringFile), 'utf8');
      merged.replaceString = restoreEol(raw, item.replaceStringEol);
    }
    return reconstructObject(item.keyOrder || Object.keys(merged), merged);
  });

  // 3. Tavern Helper scripts
  const scriptIndex = readJson(path.join(absSrc, 'scripts', 'index.json'));
  const thScripts = scriptIndex.scripts.map(item => {
    const raw = fs.readFileSync(path.join(absSrc, 'scripts', item.contentFile), 'utf8');
    const merged = {
      ...item.entry,
      content: restoreEol(raw, item.contentEol),
    };
    return reconstructObject(item.keyOrder || Object.keys(merged), merged);
  });

  let tavernHelper = undefined;
  if (cardMeta.hasTavernHelper) {
    if (cardMeta.tavernHelperMeta?.isArray) {
      tavernHelper = [
        ['scripts', thScripts],
        ...(cardMeta.tavernHelperMeta.otherEntries || []),
      ];
    } else {
      const thMap = {
        ...(cardMeta.tavernHelperMeta?.rest || {}),
        scripts: thScripts,
      };
      tavernHelper = reconstructObject(
        cardMeta.tavernHelperMeta?.keyOrder || Object.keys(thMap),
        thMap,
      );
    }
  }

  // 4. Extensions
  const extMap = { ...cardMeta.extensionsMeta };
  if (cardMeta.hasRegexScripts) extMap.regex_scripts = regexScripts;
  if (cardMeta.hasTavernHelper) extMap.tavern_helper = tavernHelper;
  const extensions = reconstructObject(cardMeta.extensionsKeyOrder || Object.keys(extMap), extMap);

  // 5. Worldbook
  let characterBook = undefined;
  if (cardMeta.hasCharacterBook) {
    const wbRoot = path.join(absSrc, 'worldbook');
    const bookMeta = readJson(path.join(wbRoot, 'book.meta.json'));
    const entryById = new Map();

    for (const cat of bookMeta.categories) {
      const catIndex = readJson(path.join(wbRoot, cat, '_index.json'));
      for (const item of catIndex.entries) {
        if (entryById.has(item.id)) {
          throw new Error(`Duplicate worldbook entry id during build: ${item.id}`);
        }
        const raw = fs.readFileSync(path.join(wbRoot, cat, item.contentFile), 'utf8');
        const merged = {
          ...item.entry,
          content: restoreEol(raw, item.contentEol),
        };
        entryById.set(item.id, reconstructObject(item.keyOrder || Object.keys(merged), merged));
      }
    }

    const orderedEntries = [];
    const emitted = new Set();
    for (const ref of bookMeta.globalOrder) {
      const entry = entryById.get(ref.id);
      if (!entry) {
        throw new Error(`Missing worldbook entry id=${ref.id} declared in globalOrder (${ref.category})`);
      }
      orderedEntries.push(entry);
      emitted.add(ref.id);
    }
    for (const [id, entry] of entryById.entries()) {
      if (!emitted.has(id)) orderedEntries.push(entry);
    }

    const cbMap = {
      ...bookMeta.bookMeta,
      entries: orderedEntries,
    };
    characterBook = reconstructObject(bookMeta.bookKeyOrder || Object.keys(cbMap), cbMap);
  }

  // 6. Data & top-level
  const dataMap = {
    ...cardMeta.dataMeta,
    ...textValues,
    extensions,
  };
  if (cardMeta.hasCharacterBook) dataMap.character_book = characterBook;
  const data = reconstructObject(cardMeta.dataKeyOrder || Object.keys(dataMap), dataMap);

  const topMap = {
    ...cardMeta.topLevel,
    data,
  };
  return reconstructObject(cardMeta.topLevelKeyOrder || Object.keys(topMap), topMap);
}

export function buildCardArtifacts({ rootDir, srcDir, snapshotDir, outDir, artifactName }) {
  const absRoot = rootDir ? path.resolve(rootDir) : process.cwd();
  const absSrc = path.resolve(srcDir || path.join(absRoot, 'src'));
  const absSnapshot = path.resolve(snapshotDir || path.join(absRoot, 'snapshot'));
  const absOut = path.resolve(outDir || path.join(absRoot, 'dist'));

  const card = assembleCardFromSource(absSrc);
  const version = String(card.data?.character_version || 'dev').replace(/[^A-Za-z0-9._-]/g, '_');
  const baseName = artifactName || `${card.data?.name || 'Card'}-v${version}`;

  const customCoverPath = path.join(absSrc, 'cover.png');
  const snapshotShellPath = path.join(absSnapshot, 'avatar-shell.png');
  const shellPath = fs.existsSync(customCoverPath) ? customCoverPath : snapshotShellPath;
  if (!fs.existsSync(shellPath)) {
    throw new Error(`Missing avatar shell PNG: ${shellPath}`);
  }
  const shellBuffer = fs.readFileSync(shellPath);

  fs.mkdirSync(absOut, { recursive: true });
  const jsonPath = path.join(absOut, `${baseName}.json`);
  const pngPath = path.join(absOut, `${baseName}.png`);

  // Guard against ever overwriting the original received PNG outside dist/
  const protectedOriginal = path.resolve(absRoot, '..', 'XenobladeWorld-v0.60.png');
  if (path.resolve(pngPath) === protectedOriginal) {
    throw new Error(`Refusing to overwrite protected original PNG: ${protectedOriginal}`);
  }

  const jsonBuffer = Buffer.from(JSON.stringify(card, null, 2) + '\n', 'utf8');
  fs.writeFileSync(jsonPath, jsonBuffer);

  const pngBuffer = embedCardIntoPngShell(shellBuffer, card, {
    includeChara: true,
    includeCcv3: true,
  });
  fs.writeFileSync(pngPath, pngBuffer);

  return {
    baseName,
    cardVersion: card.data?.character_version,
    worldbookEntries: card.data?.character_book?.entries?.length ?? 0,
    coverSource: shellPath,
    json: {
      path: jsonPath,
      bytes: jsonBuffer.length,
      sha256: sha256Buffer(jsonBuffer),
    },
    png: {
      path: pngPath,
      bytes: pngBuffer.length,
      sha256: sha256Buffer(pngBuffer),
    },
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))) {
  const args = parseArgs(process.argv.slice(2));
  if (args.help) {
    console.log('Usage: node tools/build.mjs --root <workspace-dir> [--src <dir>] [--snapshot <dir>] [--out <dir>] [--name <basename>]');
    process.exit(0);
  }
  const receipt = buildCardArtifacts({
    rootDir: args.root,
    srcDir: args.src,
    snapshotDir: args.snapshot,
    outDir: args.out,
    artifactName: args.name,
  });
  console.log(JSON.stringify(receipt, null, 2));
}
