import { invoke } from '@tauri-apps/api/core';
import { open } from '@tauri-apps/plugin-dialog';
import { listen } from '@tauri-apps/api/event';
import { MODELS, estimateTokens, generalEstimate } from './models';
import { scheduleUpdateCheck } from './updater';

interface ScanResult {
  path: string;
  files: number;
  textFiles: number;
  binaryFiles: number;
  bytes: number;
  chars: number;
}

const $ = <T extends HTMLElement>(sel: string): T => {
  const el = document.querySelector<T>(sel);
  if (!el) throw new Error(`Element not found: ${sel}`);
  return el;
};

const pickBtn = $<HTMLButtonElement>('#pick');
const dropzone = $<HTMLDivElement>('#dropzone');
const result = $<HTMLElement>('#result');
const overlay = $<HTMLDivElement>('#overlay');
const pathEl = $<HTMLElement>('#path');
const statFiles = $<HTMLSpanElement>('#stat-files');
const statFilesSub = $<HTMLSpanElement>('#stat-files-sub');
const statBytes = $<HTMLSpanElement>('#stat-bytes');
const statBytesSub = $<HTMLSpanElement>('#stat-bytes-sub');
const statChars = $<HTMLSpanElement>('#stat-chars');
const statTokens = $<HTMLSpanElement>('#stat-tokens');
const modelsEl = $<HTMLDivElement>('#models');

const numFmt = new Intl.NumberFormat('ru-RU');

function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  const units = ['KB', 'MB', 'GB', 'TB'];
  let v = n;
  let i = -1;
  do {
    v /= 1024;
    i++;
  } while (v >= 1024 && i < units.length - 1);
  return `${v.toFixed(2)} ${units[i]}`;
}

function setLoading(on: boolean): void {
  overlay.classList.toggle('hidden', !on);
}

async function pickFolder(): Promise<void> {
  const selected = await open({ directory: true, multiple: false });
  if (typeof selected === 'string') {
    await runScan(selected);
  }
}

async function runScan(path: string): Promise<void> {
  setLoading(true);
  try {
    const res = await invoke<ScanResult>('scan_dir', { path });
    render(res);
  } catch (e) {
    alert(`Не удалось просканировать: ${e}`);
  } finally {
    setLoading(false);
  }
}

function render(res: ScanResult): void {
  result.classList.remove('hidden');

  pathEl.textContent = res.path;
  statFiles.textContent = numFmt.format(res.files);
  statFilesSub.textContent = `${numFmt.format(res.textFiles)} текст · ${numFmt.format(res.binaryFiles)} бинарных`;
  statBytes.textContent = formatBytes(res.bytes);
  statBytesSub.textContent = `${numFmt.format(res.bytes)} B`;
  statChars.textContent = numFmt.format(res.chars);
  statTokens.textContent = `≈ ${numFmt.format(generalEstimate(res.chars))}`;

  modelsEl.innerHTML = '';
  const cards = [...MODELS]
    .map((m) => {
      const tokens = estimateTokens(res.chars, m.charsPerToken);
      return { model: m, tokens };
    })
    .sort((a, b) => a.tokens - b.tokens);

  for (const { model, tokens } of cards) {
    const pct = (tokens / model.contextWindow) * 100;
    const level = pct >= 100 ? 'bad' : pct >= 70 ? 'warn' : 'ok';
    const fillWidth = Math.min(pct, 100);

    const card = document.createElement('div');
    card.className = 'model';
    card.innerHTML = `
      <div class="model-head">
        <div>
          <div class="model-title">${model.name}</div>
          <div class="model-vendor">${model.vendor}</div>
        </div>
        <div class="model-tokens">${numFmt.format(tokens)}</div>
      </div>
      <div class="bar">
        <div class="bar-fill ${level === 'ok' ? '' : level}" style="width: ${fillWidth.toFixed(2)}%"></div>
      </div>
      <div class="model-foot">
        <span>контекст ${shortNum(model.contextWindow)}</span>
        <span class="pct ${level === 'ok' ? '' : level}">${pct < 0.1 ? '<0.1' : pct.toFixed(1)}%</span>
      </div>
    `;
    modelsEl.appendChild(card);
  }
}

function shortNum(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(n % 1_000_000 === 0 ? 0 : 1)}M`;
  if (n >= 1_000) return `${Math.round(n / 1_000)}K`;
  return String(n);
}

// Picker
pickBtn.addEventListener('click', () => {
  pickFolder().catch(console.error);
});

dropzone.addEventListener('click', () => {
  pickFolder().catch(console.error);
});

dropzone.addEventListener('keydown', (e) => {
  if (e.key === 'Enter' || e.key === ' ') {
    e.preventDefault();
    pickFolder().catch(console.error);
  }
});

// Tauri's native file drop event
listen<{ paths: string[] }>('tauri://drag-enter', () => {
  dropzone.classList.add('drag');
}).catch(() => {});

listen('tauri://drag-leave', () => {
  dropzone.classList.remove('drag');
}).catch(() => {});

listen<{ paths: string[] }>('tauri://drag-drop', (event) => {
  dropzone.classList.remove('drag');
  const paths = event.payload?.paths ?? [];
  if (paths.length > 0) {
    runScan(paths[0]).catch(console.error);
  }
}).catch(() => {});

// Browser fallback (works during `vite dev` in plain browser)
['dragenter', 'dragover'].forEach((evt) =>
  dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropzone.classList.add('drag');
  }),
);

['dragleave', 'drop'].forEach((evt) =>
  dropzone.addEventListener(evt, (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag');
  }),
);

// Check for app updates shortly after launch.
scheduleUpdateCheck();
