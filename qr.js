// Minimal QR Code generator (Version 1-L) for short URLs/text.
// Supports up to 25 alphanumeric chars (A-Z0-9 $%*+-./:). Falls back to byte mode for others (length <= 17).
// This is a simplified implementation focusing on version 1, error correction level L.
// Not intended for very long strings; will truncate if needed. MIT-like original implementation.

export function generateQrDataUrl(text, size = 256) {
  if (typeof text !== "string") text = String(text);
  // Sanitize & limit length for version 1.
  const ALNUM_SET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
  let mode = "alphanumeric";
  if (![...text].every((c) => ALNUM_SET.includes(c))) mode = "byte";
  const maxLen = mode === "alphanumeric" ? 25 : 17;
  if (text.length > maxLen) text = text.slice(0, maxLen);

  // Version 1 specifics
  const version = 1;
  const sizeModules = 21; // 21x21 matrix
  const ecLevel = "L";
  const dataBits = encodeData(text, mode, version);
  const capacityBits = 152; // 19 data codewords * 8
  let bits = dataBits.slice();
  // Terminator (up to 4 zeros)
  const terminatorLen = Math.min(4, capacityBits - bits.length);
  for (let i = 0; i < terminatorLen; i++) bits.push(0);
  // Pad to byte boundary
  while (bits.length % 8 !== 0) bits.push(0);
  // Pad bytes 0xEC, 0x11 alternating until full
  const padWords = [];
  for (let i = 0; i < (capacityBits - bits.length) / 8; i++) {
    padWords.push(i % 2 ? 0x11 : 0xec);
  }
  const dataCodewords = chunkBits(bits, 8).concat(padWords);
  // Error correction: 7 codewords (L level, version 1)
  const ecCodewords = reedSolomon(dataCodewords, 7);
  const allCodewords = dataCodewords.concat(ecCodewords);
  // Build matrix
  const matrix = createEmptyMatrix(sizeModules);
  addFinderPatterns(matrix);
  addTimingPatterns(matrix);
  // Reserve format areas
  // Data placement
  placeData(matrix, allCodewords);
  // Mask (use mask 0) and format info
  applyMask(matrix, 0);
  addFormatInfo(matrix, ecLevel, 0);
  // Render to canvas
  return renderMatrix(matrix, size);
}

function encodeData(text, mode, version) {
  const bits = [];
  if (mode === "alphanumeric") {
    // Mode indicator 0010
    pushBits(bits, 0b0010, 4);
    // Char count (9 bits for version 1-9)
    pushBits(bits, text.length, 9);
    for (let i = 0; i < text.length; i += 2) {
      if (i + 1 < text.length) {
        const v = alnumValue(text[i]) * 45 + alnumValue(text[i + 1]);
        pushBits(bits, v, 11);
      } else {
        pushBits(bits, alnumValue(text[i]), 6);
      }
    }
  } else {
    // Byte mode: 0100
    pushBits(bits, 0b0100, 4);
    pushBits(bits, text.length, 8); // version 1-9 length for byte mode
    const encoder = new TextEncoder();
    const bytes = encoder.encode(text);
    for (const b of bytes) pushBits(bits, b, 8);
  }
  return bits;
}

function alnumValue(c) {
  const ALNUM_SET = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ $%*+-./:";
  return ALNUM_SET.indexOf(c);
}

function pushBits(arr, value, length) {
  for (let i = length - 1; i >= 0; i--) arr.push((value >> i) & 1);
}

function chunkBits(bits, size) {
  const out = [];
  for (let i = 0; i < bits.length; i += size) {
    let v = 0;
    for (let j = 0; j < size; j++) v = (v << 1) | (bits[i + j] ?? 0);
    out.push(v);
  }
  return out;
}

// Reed-Solomon GF(256) with primitive polynomial 0x11d
function reedSolomon(data, ecCount) {
  const gfExp = new Array(512);
  const gfLog = new Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    gfExp[i] = x;
    gfLog[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) gfExp[i] = gfExp[i - 255];

  // Generator polynomial
  let gen = [1];
  for (let i = 0; i < ecCount; i++) {
    gen = polyMultiply(gen, [1, gfExp[i]]);
  }

  const message = data.slice();
  message.push(...Array(ecCount).fill(0));

  for (let i = 0; i < data.length; i++) {
    const coef = message[i];
    if (coef !== 0) {
      const logCoef = gfLog[coef];
      for (let j = 0; j < gen.length; j++) {
        const g = gen[j];
        const idx = logCoef + gfLog[g];
        message[i + j] ^= gfExp[idx];
      }
    }
  }
  return message.slice(-ecCount);
}

function polyMultiply(a, b) {
  const res = Array(a.length + b.length - 1).fill(0);
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      res[i + j] ^= gfMul(a[i], b[j]);
    }
  }
  return res;
}

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  // Will be recomputed via logs at caller site; placeholder
  // We implement inline with exponent/log tables for simplicity
  const gfExp = new Array(512);
  const gfLog = new Array(256);
  let x = 1;
  for (let i = 0; i < 255; i++) {
    gfExp[i] = x;
    gfLog[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i++) gfExp[i] = gfExp[i - 255];
  return gfExp[(gfLog[a] + gfLog[b]) % 255];
}

function createEmptyMatrix(n) {
  return Array.from({ length: n }, () => Array(n).fill(null));
}

function addFinderPatterns(m) {
  const coords = [0, m.length - 7];
  coords.forEach((y) =>
    coords.forEach((x) => {
      if (
        (x === 0 && y === 0) ||
        (x === 0 && y !== 0) ||
        (x !== 0 && y === 0)
      ) {
        // top-left, bottom-left, top-right
        drawFinder(m, x, y);
      }
    })
  );
  drawFinder(m, m.length - 7, 0); // top-right explicit
}

function drawFinder(m, x, y) {
  for (let r = 0; r < 7; r++) {
    for (let c = 0; c < 7; c++) {
      const outside = r === 0 || r === 6 || c === 0 || c === 6;
      const inside = r >= 2 && r <= 4 && c >= 2 && c <= 4;
      m[y + r][x + c] = outside || inside ? 1 : 0;
    }
  }
}

function addTimingPatterns(m) {
  for (let i = 8; i < m.length - 8; i++) {
    m[6][i] = i % 2 ? 0 : 1;
    m[i][6] = i % 2 ? 0 : 1;
  }
}

function placeData(m, codewords) {
  let bitIndex = 0;
  const bits = codewords.flatMap((c) => {
    const arr = [];
    for (let i = 7; i >= 0; i--) arr.push((c >> i) & 1);
    return arr;
  });
  let dirUp = true;
  for (let col = m.length - 1; col > 0; col -= 2) {
    if (col === 6) col--; // skip timing column
    for (let rowOffset = 0; rowOffset < m.length; rowOffset++) {
      const row = dirUp ? m.length - 1 - rowOffset : rowOffset;
      for (let c = 0; c < 2; c++) {
        const x = col - c;
        if (m[row][x] !== null) continue;
        m[row][x] = bitIndex < bits.length ? bits[bitIndex++] : 0;
      }
    }
    dirUp = !dirUp;
  }
}

function applyMask(m, mask) {
  for (let y = 0; y < m.length; y++) {
    for (let x = 0; x < m.length; x++) {
      if (m[y][x] === null) m[y][x] = 0;
      // Skip finder & timing: already set
      if (isFunctional(y, x, m.length)) continue;
      const apply = shouldMask(mask, x, y);
      if (apply) m[y][x] ^= 1;
    }
  }
}

function isFunctional(y, x, n) {
  // Finder areas
  if (y < 7 && x < 7) return true;
  if (y < 7 && x >= n - 7) return true;
  if (y >= n - 7 && x < 7) return true;
  // Timing
  if (y === 6 || x === 6) return true;
  return false;
}

function shouldMask(mask, x, y) {
  switch (mask) {
    case 0:
      return (x + y) % 2 === 0;
    default:
      return false;
  }
}

function addFormatInfo(m, ecLevel, mask) {
  // Precomputed format bits for (L, mask 0) = 0b111011111000100
  const formatBits = "111011111000100";
  const n = m.length;
  // top-left
  for (let i = 0; i < 6; i++) m[8][i] = Number(formatBits[i]);
  m[8][7] = Number(formatBits[6]);
  m[8][8] = Number(formatBits[7]);
  m[7][8] = Number(formatBits[8]);
  for (let i = 9; i < 15; i++) m[8][15 - i] = Number(formatBits[i]);
  // mirror
  for (let i = 0; i < 8; i++) m[n - 1 - i][8] = Number(formatBits[i]);
  for (let i = 8; i < 15; i++) m[8][n - 15 + i] = Number(formatBits[i]);
}

function renderMatrix(m, size) {
  const scale = Math.floor(size / m.length);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = m.length * scale;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#000";
  for (let y = 0; y < m.length; y++) {
    for (let x = 0; x < m.length; x++) {
      if (m[y][x]) ctx.fillRect(x * scale, y * scale, scale, scale);
    }
  }
  return canvas.toDataURL("image/png");
}
