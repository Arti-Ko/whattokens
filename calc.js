#!/usr/bin/env node
const fs = require('fs');
const path = require('path');

function walk(dir, files = []) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return files;
  }
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) {
      walk(full, files);
    } else if (entry.isFile()) {
      files.push(full);
    }
  }
  return files;
}

function formatBytes(bytes) {
  if (bytes < 1024) return bytes + ' B';
  const units = ['KB', 'MB', 'GB', 'TB'];
  let i = -1;
  let value = bytes;
  do {
    value /= 1024;
    i++;
  } while (value >= 1024 && i < units.length - 1);
  return value.toFixed(2) + ' ' + units[i];
}

function formatNumber(n) {
  return n.toLocaleString('ru-RU');
}

function isBinary(buf) {
  const probe = buf.subarray(0, Math.min(buf.length, 8192));
  for (let i = 0; i < probe.length; i++) {
    if (probe[i] === 0) return true;
  }
  return false;
}

const target = process.argv[2];
if (!target) {
  console.error('Использование: node calc.js <путь к директории>');
  process.exit(1);
}

const abs = path.resolve(target);
if (!fs.existsSync(abs)) {
  console.error(`Путь не существует: ${abs}`);
  process.exit(1);
}

const rootStat = fs.statSync(abs);
const files = rootStat.isDirectory() ? walk(abs) : [abs];

let totalBytes = 0;
let totalChars = 0;
let totalTokens = 0;
let textFiles = 0;
let binaryFiles = 0;
const perExt = new Map();

const startedAt = Date.now();

for (const f of files) {
  let buf;
  let size;
  try {
    size = fs.statSync(f).size;
    totalBytes += size;
    buf = fs.readFileSync(f);
  } catch {
    continue;
  }

  if (isBinary(buf)) {
    binaryFiles++;
    continue;
  }

  const text = buf.toString('utf8');
  const chars = text.length;
  const tokens = Math.ceil(chars / 4);

  totalChars += chars;
  totalTokens += tokens;
  textFiles++;

  const ext = path.extname(f).toLowerCase() || '(без расширения)';
  const slot = perExt.get(ext) || { files: 0, bytes: 0, chars: 0, tokens: 0 };
  slot.files++;
  slot.bytes += size;
  slot.chars += chars;
  slot.tokens += tokens;
  perExt.set(ext, slot);
}

const elapsed = ((Date.now() - startedAt) / 1000).toFixed(2);

console.log('');
console.log(`Путь:           ${abs}`);
console.log(`Файлов всего:   ${formatNumber(files.length)}`);
console.log(`  текстовых:    ${formatNumber(textFiles)}`);
console.log(`  бинарных:     ${formatNumber(binaryFiles)}`);
console.log(`Размер:         ${formatBytes(totalBytes)}  (${formatNumber(totalBytes)} B)`);
console.log(`Символов:       ${formatNumber(totalChars)}`);
console.log(`Токенов (≈):    ${formatNumber(totalTokens)}   [эвристика: chars / 4]`);
console.log(`Время:          ${elapsed}s`);

if (perExt.size > 0) {
  console.log('');
  console.log('Топ расширений по токенам:');
  const rows = [...perExt.entries()]
    .sort((a, b) => b[1].tokens - a[1].tokens)
    .slice(0, 15);

  const pad = (s, n) => String(s).padEnd(n);
  const padL = (s, n) => String(s).padStart(n);
  console.log(
    pad('ext', 18) + padL('files', 8) + padL('size', 12) + padL('chars', 14) + padL('tokens', 14),
  );
  console.log('-'.repeat(18 + 8 + 12 + 14 + 14));
  for (const [ext, s] of rows) {
    console.log(
      pad(ext, 18) +
        padL(formatNumber(s.files), 8) +
        padL(formatBytes(s.bytes), 12) +
        padL(formatNumber(s.chars), 14) +
        padL(formatNumber(s.tokens), 14),
    );
  }
}

console.log('');
