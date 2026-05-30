import { check, type Update } from '@tauri-apps/plugin-updater';
import { relaunch } from '@tauri-apps/plugin-process';

// In-app updater. On launch it asks the GitHub release endpoint whether a newer
// signed build exists; if so a banner offers to download + install + relaunch.
// Everything is a no-op when running in a plain browser (e.g. `vite dev`), where
// the Tauri APIs are unavailable — we fail silently and never block the UI.

const CHECK_DELAY_MS = 2_000;

interface BannerRefs {
  root: HTMLElement;
  text: HTMLElement;
  actions: HTMLElement;
  install: HTMLButtonElement;
  later: HTMLButtonElement;
  progress: HTMLElement;
  progressFill: HTMLElement;
}

function refs(): BannerRefs | null {
  const root = document.getElementById('update-banner');
  if (!root) return null;
  return {
    root,
    text: root.querySelector('.update-text') as HTMLElement,
    actions: root.querySelector('.update-actions') as HTMLElement,
    install: root.querySelector('#update-install') as HTMLButtonElement,
    later: root.querySelector('#update-later') as HTMLButtonElement,
    progress: root.querySelector('.update-progress') as HTMLElement,
    progressFill: root.querySelector('.update-progress-fill') as HTMLElement,
  };
}

function show(ui: BannerRefs, version: string): void {
  ui.text.textContent = `Доступна новая версия ${version}`;
  ui.root.classList.remove('hidden');
  // Force reflow so the slide-down transition plays.
  void ui.root.offsetHeight;
  ui.root.classList.add('visible');
}

function hide(ui: BannerRefs): void {
  ui.root.classList.remove('visible');
  window.setTimeout(() => ui.root.classList.add('hidden'), 300);
}

async function install(ui: BannerRefs, update: Update): Promise<void> {
  ui.install.disabled = true;
  ui.later.disabled = true;
  ui.actions.classList.add('hidden');
  ui.progress.classList.remove('hidden');

  let total = 0;
  let downloaded = 0;

  try {
    await update.downloadAndInstall((event) => {
      switch (event.event) {
        case 'Started':
          total = event.data.contentLength ?? 0;
          ui.text.textContent = 'Загрузка обновления…';
          break;
        case 'Progress':
          downloaded += event.data.chunkLength;
          if (total > 0) {
            const pct = Math.min(100, (downloaded / total) * 100);
            ui.progressFill.style.width = `${pct.toFixed(1)}%`;
          }
          break;
        case 'Finished':
          ui.progressFill.style.width = '100%';
          ui.text.textContent = 'Перезапуск…';
          break;
      }
    });
    await relaunch();
  } catch (e) {
    console.error('Update failed:', e);
    ui.progress.classList.add('hidden');
    ui.actions.classList.remove('hidden');
    ui.install.disabled = false;
    ui.later.disabled = false;
    ui.text.textContent = 'Не удалось обновиться. Попробуйте позже.';
  }
}

export async function initUpdater(): Promise<void> {
  const ui = refs();
  if (!ui) return;

  let update: Update | null = null;
  try {
    update = await check();
  } catch {
    // Not running inside Tauri, or the network/endpoint is unavailable. Ignore.
    return;
  }

  if (!update?.available) return;

  show(ui, update.version);

  ui.install.addEventListener('click', () => {
    void install(ui, update as Update);
  });
  ui.later.addEventListener('click', () => hide(ui));
}

// Defer slightly so the first paint (folder picker) isn't competing with the check.
export function scheduleUpdateCheck(): void {
  window.setTimeout(() => {
    void initUpdater();
  }, CHECK_DELAY_MS);
}
