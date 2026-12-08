import crypto from 'node:crypto';
import fs from 'node:fs';
import zlib from 'node:zlib';

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

export function crc32(buffer) {
  let c = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    c = CRC_TABLE[(c ^ buffer[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

export function sha256Buffer(buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

export function sha256Text(text) {
  return crypto.createHash('sha256').update(text, 'utf8').digest('hex');
}

export function sha256File(filePath) {
  return sha256Buffer(fs.readFileSync(filePath));
}

export function encodeChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  if (typeBuf.length !== 4) {
    throw new Error(`Invalid PNG chunk type: ${type}`);
  }
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, crcInput, crcBuf]);
}

export function encodeTextChunk(keyword, text) {
  const keyBuf = Buffer.from(keyword, 'latin1');
  const textBuf = Buffer.from(text, 'latin1');
  const data = Buffer.concat([keyBuf, Buffer.from([0]), textBuf]);
  return encodeChunk('tEXt', data);
}

export function parsePngChunks(buffer) {
  if (buffer.length < 8 || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
    throw new Error('Invalid PNG signature');
  }
  const chunks = [];
  let offset = 8;
  let endedWithIEND = false;

  while (offset < buffer.length) {
    if (offset + 12 > buffer.length) {
      throw new Error(`Truncated PNG chunk header at byte ${offset}`);
    }
    const length = buffer.readUInt32BE(offset);
    const type = buffer.subarray(offset + 4, offset + 8).toString('ascii');
    const dataStart = offset + 8;
    const dataEnd = dataStart + length;
    if (dataEnd + 4 > buffer.length) {
      throw new Error(`Truncated PNG chunk ${type} at byte ${offset}`);
    }
    const data = buffer.subarray(dataStart, dataEnd);
    const expectedCrc = buffer.readUInt32BE(dataEnd);
    const actualCrc = crc32(buffer.subarray(offset + 4, dataEnd));
    if (expectedCrc !== actualCrc) {
      throw new Error(`PNG CRC mismatch in chunk ${type} at byte ${offset}`);
    }
    chunks.push({ type, data, raw: buffer.subarray(offset, dataEnd + 4) });
    offset = dataEnd + 4;
    if (type === 'IEND') {
      endedWithIEND = true;
      break;
    }
  }

  if (!endedWithIEND) {
    throw new Error('PNG missing terminal IEND chunk');
  }
  const trailingBytes = buffer.length - offset;
  if (trailingBytes !== 0) {
    throw new Error(`PNG has ${trailingBytes} trailing bytes after IEND`);
  }
  return chunks;
}

function decodeTextualChunk(chunk) {
  const { type, data } = chunk;
  if (type === 'tEXt') {
    const nul = data.indexOf(0);
    if (nul < 0) return null;
    return {
      type,
      keyword: data.subarray(0, nul).toString('latin1'),
      text: data.subarray(nul + 1).toString('latin1'),
    };
  }
  if (type === 'zTXt') {
    const nul = data.indexOf(0);
    if (nul < 0) return null;
    return {
      type,
      keyword: data.subarray(0, nul).toString('latin1'),
      text: zlib.inflateSync(data.subarray(nul + 2)).toString('latin1'),
    };
  }
  if (type === 'iTXt') {
    const nul1 = data.indexOf(0);
    if (nul1 < 0) return null;
    const keyword = data.subarray(0, nul1).toString('latin1');
    const compFlag = data[nul1 + 1];
    const nul2 = data.indexOf(0, nul1 + 3);
    const nul3 = data.indexOf(0, nul2 + 1);
    const raw = data.subarray(nul3 + 1);
    const text = compFlag === 1 ? zlib.inflateSync(raw).toString('utf8') : raw.toString('utf8');
    return { type, keyword, text };
  }
  return null;
}

export function decodeCardFromPngBuffer(buffer) {
  const chunks = parsePngChunks(buffer);
  const payloads = new Map();
  const nonCardChunks = [];
  const textChunkSummary = [];

  for (const chunk of chunks) {
    const decoded = decodeTextualChunk(chunk);
    if (decoded) {
      const lower = decoded.keyword.toLowerCase();
      textChunkSummary.push({
        type: decoded.type,
        keyword: decoded.keyword,
        length: decoded.text.length,
      });
      if (lower === 'chara' || lower === 'ccv3') {
        if (payloads.has(lower)) {
          throw new Error(`Duplicate PNG card payload keyword: ${decoded.keyword}`);
        }
        const jsonStr = Buffer.from(decoded.text, 'base64').toString('utf8');
        if (jsonStr.includes('\uFFFD')) {
          throw new Error(`UTF-8 replacement character found in ${decoded.keyword} payload`);
        }
        payloads.set(lower, {
          keyword: decoded.keyword,
          rawJson: jsonStr,
          parsed: JSON.parse(jsonStr),
        });
        continue;
      }
    }
    nonCardChunks.push(chunk);
  }

  if (payloads.size === 0) {
    throw new Error('PNG contains neither chara nor ccv3 payload chunk');
  }

  if (payloads.has('chara') && payloads.has('ccv3')) {
    const diffs = diffJson(payloads.get('chara').parsed, payloads.get('ccv3').parsed, '$', 5);
    if (diffs.length > 0) {
      throw new Error(`chara and ccv3 payloads disagree: ${diffs.join('; ')}`);
    }
  }

  const primaryKey = payloads.has('ccv3') ? 'ccv3' : 'chara';
  const primary = payloads.get(primaryKey);
  const shellBuffer = Buffer.concat([PNG_SIGNATURE, ...nonCardChunks.map(c => c.raw)]);

  return {
    primaryKey,
    card: primary.parsed,
    rawJson: primary.rawJson,
    payloadKeywords: [...payloads.keys()],
    textChunkSummary,
    shellBuffer,
    chunkCount: chunks.length,
  };
}

export function embedCardIntoPngShell(shellBuffer, cardObject, options = {}) {
  const { includeChara = true, includeCcv3 = true } = options;
  const shellChunks = parsePngChunks(shellBuffer);
  const iend = shellChunks[shellChunks.length - 1];
  if (iend.type !== 'IEND') {
    throw new Error('Avatar shell PNG does not terminate with IEND');
  }

  const keptChunks = shellChunks.slice(0, -1).filter(chunk => {
    const decoded = decodeTextualChunk(chunk);
    if (!decoded) return true;
    const lower = decoded.keyword.toLowerCase();
    return lower !== 'chara' && lower !== 'ccv3';
  });

  const jsonStr = JSON.stringify(cardObject);
  const base64Payload = Buffer.from(jsonStr, 'utf8').toString('base64');
  const injected = [];
  if (includeChara) injected.push(encodeTextChunk('chara', base64Payload));
  if (includeCcv3) injected.push(encodeTextChunk('ccv3', base64Payload));

  const outBuffer = Buffer.concat([
    PNG_SIGNATURE,
    ...keptChunks.map(c => c.raw),
    ...injected,
    iend.raw,
  ]);

  // Verify immediately by decoding back
  const verified = decodeCardFromPngBuffer(outBuffer);
  const diffs = diffJson(cardObject, verified.card, '$', 5);
  if (diffs.length > 0) {
    throw new Error(`Embedded PNG payload parity failed: ${diffs.join('; ')}`);
  }

  return outBuffer;
}

export function diffJson(left, right, pointer = '$', maxDiffs = 20, acc = []) {
  if (acc.length >= maxDiffs) return acc;
  if (left === right) return acc;

  if (left === null || right === null || typeof left !== typeof right) {
    acc.push(`${pointer}: type/value mismatch (${typeof left} vs ${typeof right})`);
    return acc;
  }

  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right)) {
      acc.push(`${pointer}: array vs non-array`);
      return acc;
    }
    if (left.length !== right.length) {
      acc.push(`${pointer}: array length ${left.length} vs ${right.length}`);
    }
    const len = Math.min(left.length, right.length);
    for (let i = 0; i < len && acc.length < maxDiffs; i += 1) {
      diffJson(left[i], right[i], `${pointer}[${i}]`, maxDiffs, acc);
    }
    return acc;
  }

  if (typeof left === 'object') {
    const leftKeys = Object.keys(left);
    const rightKeys = Object.keys(right);
    const allKeys = new Set([...leftKeys, ...rightKeys]);
    for (const key of allKeys) {
      if (acc.length >= maxDiffs) break;
      if (!(key in left)) {
        acc.push(`${pointer}.${key}: missing on left`);
      } else if (!(key in right)) {
        acc.push(`${pointer}.${key}: missing on right`);
      } else {
        diffJson(left[key], right[key], `${pointer}.${key}`, maxDiffs, acc);
      }
    }
    return acc;
  }

  acc.push(`${pointer}: value differs (${JSON.stringify(left).slice(0, 80)} vs ${JSON.stringify(right).slice(0, 80)})`);
  return acc;
}

export function restoreEol(text, eol) {
  const lf = text.replace(/\r\n/g, '\n');
  return eol === 'crlf' ? lf.replace(/\n/g, '\r\n') : lf;
}

export function detectEol(text) {
  return text.includes('\r\n') ? 'crlf' : 'lf';
}
