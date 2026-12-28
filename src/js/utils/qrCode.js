// Minimal ISO/IEC 18004 QR Code encoder (Byte mode, ECC Level L, Versions 1–10)
// Zero dependencies — outputs inline SVG with a crisp 2-module quiet zone.

const ECC_CODEWORDS_L = [0, 7, 10, 15, 20, 26, 18, 20, 24, 30, 18];
const NUM_ERROR_CORRECTION_BLOCKS_L = [0, 1, 1, 1, 1, 1, 2, 2, 2, 2, 4];

// Total data codewords capacity for ECC Level L (Versions 1–10)
const DATA_CAPACITY_L = [0, 19, 34, 55, 80, 108, 136, 156, 194, 232, 274];

const ALIGNMENT_POSITIONS = [
    [],
    [],
    [6, 18],
    [6, 22],
    [6, 26],
    [6, 30],
    [6, 34],
    [6, 22, 38],
    [6, 24, 42],
    [6, 26, 46],
    [6, 28, 50]
];

function gfMultiply(x, y) {
    let z = 0;
    for (let i = 7; i >= 0; i--) {
        z = (z << 1) ^ ((z >>> 7) * 0x11d);
        z ^= ((y >>> i) & 1) * x;
    }
    return z;
}

function rsComputeDivisor(degree) {
    const result = new Uint8Array(degree);
    result[degree - 1] = 1;
    let root = 1;
    for (let i = 0; i < degree; i++) {
        for (let j = 0; j < degree; j++) {
            result[j] = gfMultiply(result[j], root);
            if (j + 1 < degree) result[j] ^= result[j + 1];
        }
        root = gfMultiply(root, 0x02);
    }
    return result;
}

function rsComputeRemainder(data, divisor) {
    const result = new Uint8Array(divisor.length);
    for (const b of data) {
        const factor = b ^ result[0];
        result.copyWithin(0, 1);
        result[result.length - 1] = 0;
        for (let i = 0; i < divisor.length; i++) {
            result[i] ^= gfMultiply(divisor[i], factor);
        }
    }
    return result;
}

function appendBits(val, len, bitBuf) {
    for (let i = len - 1; i >= 0; i--) {
        bitBuf.push((val >>> i) & 1);
    }
}

function chooseVersion(byteLength) {
    for (let ver = 1; ver <= 10; ver++) {
        const cciBits = ver <= 9 ? 8 : 16;
        const maxBits = DATA_CAPACITY_L[ver] * 8;
        if (4 + cciBits + byteLength * 8 <= maxBits) {
            return ver;
        }
    }
    throw new RangeError(`URL too long for QR Version 10 (${byteLength} bytes)`);
}

function buildDataCodewords(bytes, version) {
    const bitBuf = [];
    const cciBits = version <= 9 ? 8 : 16;

    // Byte mode indicator (0100) + character count + payload bytes
    appendBits(0b0100, 4, bitBuf);
    appendBits(bytes.length, cciBits, bitBuf);
    for (const b of bytes) {
        appendBits(b, 8, bitBuf);
    }

    const capacityBits = DATA_CAPACITY_L[version] * 8;
    const terminatorLen = Math.min(4, capacityBits - bitBuf.length);
    appendBits(0, terminatorLen, bitBuf);

    // Pad to byte boundary
    while (bitBuf.length % 8 !== 0) {
        bitBuf.push(0);
    }

    // Pad with alternating 0xEC / 0x11 bytes
    let padByte = 0xec;
    while (bitBuf.length < capacityBits) {
        appendBits(padByte, 8, bitBuf);
        padByte = padByte === 0xec ? 0x11 : 0xec;
    }

    const codewords = new Uint8Array(DATA_CAPACITY_L[version]);
    for (let i = 0; i < bitBuf.length; i++) {
        codewords[i >>> 3] |= bitBuf[i] << (7 - (i & 7));
    }
    return codewords;
}

function addEccAndInterleave(data, version) {
    const numBlocks = NUM_ERROR_CORRECTION_BLOCKS_L[version];
    const blockEccLen = ECC_CODEWORDS_L[version];
    const rawCodewords = data.length + numBlocks * blockEccLen;
    const numShortBlocks = numBlocks - (rawCodewords % numBlocks);
    const shortBlockLen = Math.floor(rawCodewords / numBlocks);

    const blocks = [];
    const rsDiv = rsComputeDivisor(blockEccLen);

    for (let i = 0, k = 0; i < numBlocks; i++) {
        const datLen = shortBlockLen - blockEccLen + (i < numShortBlocks ? 0 : 1);
        const dat = data.subarray(k, k + datLen);
        k += datLen;
        const ecc = rsComputeRemainder(dat, rsDiv);
        if (i < numShortBlocks) {
            const padded = new Uint8Array(datLen + 1);
            padded.set(dat);
            blocks.push({ dat: padded, datLen, ecc });
        } else {
            blocks.push({ dat, datLen, ecc });
        }
    }

    const result = new Uint8Array(rawCodewords);
    let idx = 0;
    const maxDatLen = Math.max(...blocks.map((b) => b.dat.length));
    for (let i = 0; i < maxDatLen; i++) {
        for (let j = 0; j < numBlocks; j++) {
            if (i < blocks[j].datLen) {
                result[idx++] = blocks[j].dat[i];
            }
        }
    }
    for (let i = 0; i < blockEccLen; i++) {
        for (let j = 0; j < numBlocks; j++) {
            result[idx++] = blocks[j].ecc[i];
        }
    }
    return result;
}

function createEmptyGrid(size) {
    const grid = new Array(size);
    for (let y = 0; y < size; y++) {
        grid[y] = new Uint8Array(size);
    }
    return grid;
}

function setFunctionModule(modules, isFunction, x, y, isDark) {
    modules[y][x] = isDark ? 1 : 0;
    isFunction[y][x] = 1;
}

function drawFinderPattern(modules, isFunction, size, cx, cy) {
    for (let dy = -4; dy <= 4; dy++) {
        for (let dx = -4; dx <= 4; dx++) {
            const x = cx + dx;
            const y = cy + dy;
            if (x >= 0 && x < size && y >= 0 && y < size) {
                const dist = Math.max(Math.abs(dx), Math.abs(dy));
                setFunctionModule(modules, isFunction, x, y, dist !== 2 && dist !== 4);
            }
        }
    }
}

function drawAlignmentPattern(modules, isFunction, cx, cy) {
    for (let dy = -2; dy <= 2; dy++) {
        for (let dx = -2; dx <= 2; dx++) {
            const dist = Math.max(Math.abs(dx), Math.abs(dy));
            setFunctionModule(modules, isFunction, cx + dx, cy + dy, dist !== 1);
        }
    }
}

function drawFunctionPatterns(modules, isFunction, size, version) {
    // Timing patterns
    for (let i = 0; i < size; i++) {
        setFunctionModule(modules, isFunction, 6, i, i % 2 === 0);
        setFunctionModule(modules, isFunction, i, 6, i % 2 === 0);
    }

    // Finder patterns + separators
    drawFinderPattern(modules, isFunction, size, 3, 3);
    drawFinderPattern(modules, isFunction, size, size - 4, 3);
    drawFinderPattern(modules, isFunction, size, 3, size - 4);

    // Alignment patterns
    const pos = ALIGNMENT_POSITIONS[version];
    for (let i = 0; i < pos.length; i++) {
        for (let j = 0; j < pos.length; j++) {
            const isCorner =
                (i === 0 && j === 0) ||
                (i === 0 && j === pos.length - 1) ||
                (i === pos.length - 1 && j === 0);
            if (!isCorner) {
                drawAlignmentPattern(modules, isFunction, pos[i], pos[j]);
            }
        }
    }

    // Reserve format information areas
    for (let i = 0; i <= 5; i++) setFunctionModule(modules, isFunction, 8, i, false);
    setFunctionModule(modules, isFunction, 8, 7, false);
    setFunctionModule(modules, isFunction, 8, 8, false);
    setFunctionModule(modules, isFunction, 7, 8, false);
    for (let i = 9; i < 15; i++) setFunctionModule(modules, isFunction, 14 - i, 8, false);

    for (let i = 0; i < 8; i++) setFunctionModule(modules, isFunction, size - 1 - i, 8, false);
    for (let i = 8; i < 15; i++) setFunctionModule(modules, isFunction, 8, size - 15 + i, false);

    // Always-dark module
    setFunctionModule(modules, isFunction, 8, size - 8, true);

    // Version information (for versions 7–10)
    if (version >= 7) {
        let rem = version;
        for (let i = 0; i < 12; i++) {
            rem = (rem << 1) ^ ((rem >>> 11) * 0x1f25);
        }
        const bits = (version << 12) | rem;
        for (let i = 0; i < 18; i++) {
            const bit = ((bits >>> i) & 1) !== 0;
            const a = size - 11 + (i % 3);
            const b = Math.floor(i / 3);
            setFunctionModule(modules, isFunction, a, b, bit);
            setFunctionModule(modules, isFunction, b, a, bit);
        }
    }
}

function drawFormatBits(modules, isFunction, size, mask) {
    // ECC Level L format indicator is 01
    const data = (0b01 << 3) | mask;
    let rem = data;
    for (let i = 0; i < 10; i++) {
        rem = (rem << 1) ^ ((rem >>> 9) * 0x537);
    }
    const bits = ((data << 10) | rem) ^ 0x5412;

    for (let i = 0; i <= 5; i++) setFunctionModule(modules, isFunction, 8, i, ((bits >>> i) & 1) !== 0);
    setFunctionModule(modules, isFunction, 8, 7, ((bits >>> 6) & 1) !== 0);
    setFunctionModule(modules, isFunction, 8, 8, ((bits >>> 7) & 1) !== 0);
    setFunctionModule(modules, isFunction, 7, 8, ((bits >>> 8) & 1) !== 0);
    for (let i = 9; i < 15; i++) setFunctionModule(modules, isFunction, 14 - i, 8, ((bits >>> i) & 1) !== 0);

    for (let i = 0; i < 8; i++) setFunctionModule(modules, isFunction, size - 1 - i, 8, ((bits >>> i) & 1) !== 0);
    for (let i = 8; i < 15; i++) setFunctionModule(modules, isFunction, 8, size - 15 + i, ((bits >>> i) & 1) !== 0);
    setFunctionModule(modules, isFunction, 8, size - 8, true);
}

function drawCodewords(modules, isFunction, size, data) {
    let i = 0;
    for (let right = size - 1; right >= 1; right -= 2) {
        if (right === 6) right = 5;
        for (let vert = 0; vert < size; vert++) {
            for (let j = 0; j < 2; j++) {
                const x = right - j;
                const upward = ((right + 1) & 2) === 0;
                const y = upward ? size - 1 - vert : vert;
                if (!isFunction[y][x] && i < data.length * 8) {
                    modules[y][x] = (data[i >>> 3] >>> (7 - (i & 7))) & 1;
                    i++;
                }
            }
        }
    }
}

function applyMask(modules, isFunction, size, mask) {
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            if (isFunction[y][x]) continue;
            let invert = false;
            switch (mask) {
                case 0: invert = (x + y) % 2 === 0; break;
                case 1: invert = y % 2 === 0; break;
                case 2: invert = x % 3 === 0; break;
                case 3: invert = (x + y) % 3 === 0; break;
                case 4: invert = (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; break;
                case 5: invert = ((x * y) % 2) + ((x * y) % 3) === 0; break;
                case 6: invert = (((x * y) % 2) + ((x * y) % 3)) % 2 === 0; break;
                case 7: invert = (((x + y) % 2) + ((x * y) % 3)) % 2 === 0; break;
            }
            if (invert) modules[y][x] ^= 1;
        }
    }
}

function getPenaltyScore(modules, size) {
    let penalty = 0;

    // Rule 1: runs of 5+ same-color modules
    for (let y = 0; y < size; y++) {
        let runColor = modules[y][0];
        let runLen = 1;
        for (let x = 1; x < size; x++) {
            if (modules[y][x] === runColor) {
                runLen++;
            } else {
                if (runLen >= 5) penalty += 3 + (runLen - 5);
                runColor = modules[y][x];
                runLen = 1;
            }
        }
        if (runLen >= 5) penalty += 3 + (runLen - 5);
    }

    for (let x = 0; x < size; x++) {
        let runColor = modules[0][x];
        let runLen = 1;
        for (let y = 1; y < size; y++) {
            if (modules[y][x] === runColor) {
                runLen++;
            } else {
                if (runLen >= 5) penalty += 3 + (runLen - 5);
                runColor = modules[y][x];
                runLen = 1;
            }
        }
        if (runLen >= 5) penalty += 3 + (runLen - 5);
    }

    // Rule 2: 2x2 blocks of same color
    for (let y = 0; y < size - 1; y++) {
        for (let x = 0; x < size - 1; x++) {
            const c = modules[y][x];
            if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) {
                penalty += 3;
            }
        }
    }

    // Rule 3: finder-like patterns (simplified check)
    let dark = 0;
    for (let y = 0; y < size; y++) {
        for (let x = 0; x < size; x++) {
            if (modules[y][x]) dark++;
        }
    }

    // Rule 4: dark module balance
    const total = size * size;
    const k = Math.ceil(Math.abs(dark * 20 - total * 10) / total) - 1;
    penalty += Math.max(0, k) * 10;

    return penalty;
}

function escapeXmlAttr(str) {
    return String(str)
        .replace(/&/g, '&amp;')
        .replace(/"/g, '&quot;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;');
}

export function generateQrMatrix(text) {
    const encoder = new TextEncoder();
    const bytes = encoder.encode(text);
    const version = chooseVersion(bytes.length);
    const size = version * 4 + 17;

    const dataCodewords = buildDataCodewords(bytes, version);
    const allCodewords = addEccAndInterleave(dataCodewords, version);

    const modules = createEmptyGrid(size);
    const isFunction = createEmptyGrid(size);

    drawFunctionPatterns(modules, isFunction, size, version);
    drawCodewords(modules, isFunction, size, allCodewords);

    let bestMask = 0;
    let minPenalty = Infinity;

    for (let mask = 0; mask < 8; mask++) {
        applyMask(modules, isFunction, size, mask);
        drawFormatBits(modules, isFunction, size, mask);
        const penalty = getPenaltyScore(modules, size);
        if (penalty < minPenalty) {
            minPenalty = penalty;
            bestMask = mask;
        }
        applyMask(modules, isFunction, size, mask);
    }

    applyMask(modules, isFunction, size, bestMask);
    drawFormatBits(modules, isFunction, size, bestMask);

    return { size, modules };
}

export function generateQrSvg(text, { label = 'Código QR de la sala', quietZone = 2 } = {}) {
    const { size, modules } = generateQrMatrix(text);
    const viewSize = size + quietZone * 2;
    const parts = [];

    for (let y = 0; y < size; y++) {
        const row = modules[y];
        let x = 0;
        while (x < size) {
            if (row[x]) {
                let runEnd = x + 1;
                while (runEnd < size && row[runEnd]) runEnd++;
                parts.push(`M${x + quietZone} ${y + quietZone}h${runEnd - x}v1h-${runEnd - x}z`);
                x = runEnd;
            } else {
                x++;
            }
        }
    }

    const safeLabel = escapeXmlAttr(label);
    return `<svg viewBox="0 0 ${viewSize} ${viewSize}" role="img" aria-label="${safeLabel}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><rect width="${viewSize}" height="${viewSize}" fill="#FFFFFF"/><path fill="#110E07" d="${parts.join('')}"/></svg>`;
}
