'use strict';

const api = window.diskLens;
const state = { dir: '', tab: 'folders', data: null };
function $(id) { return document.getElementById(id); }
function esc(s) { return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function fmt(b) {
  if (!b || b <= 0) return '0 B';
  if (b >= 1024 ** 3) return `${(b / (1024 ** 3)).toFixed(2)} GB`;
  if (b >= 1024 ** 2) return `${(b / (1024 ** 2)).toFixed(1)} MB`;
  if (b >= 1024) return `${(b / 1024).toFixed(0)} KB`;
  return `${b} B`;
}
function toast(msg) {
  const el = document.createElement('div');
  el.className = 'toast';
  el.textContent = msg;
  $('toastStack').appendChild(el);
  setTimeout(() => el.remove(), 2600);
}

async function scan(dir) {
  if (!dir) return;
  state.dir = dir;
  $('pathDisplay').textContent = dir;
  $('statusBar').textContent = `Scanning ${dir}…`;
  try {
    state.data = await api.analyze(dir);
    $('statSize').textContent = fmt(state.data.totalBytes);
    $('statFolders').textContent = String(state.data.folderCount);
    $('statFiles').textContent = String(state.data.totalFiles.toLocaleString());
    $('statExt').textContent = state.data.extensions[0] ? state.data.extensions[0].ext : '—';
    $('upBtn').disabled = !state.data.parentDir;
    $('statusBar').textContent = `Scanned ${dir} at ${new Date().toLocaleTimeString()}`;
    render();
  } catch (err) {
    $('statusBar').textContent = `Error: ${err.message}`;
  }
}

function render() {
  const area = $('listArea');
  if (!state.data) return;
  const total = Math.max(1, state.data.totalBytes);

  if (state.tab === 'folders') {
    area.innerHTML = state.data.folders.map((f) => {
      const p = Math.min(100, (f.bytes / total) * 100);
      return `<div class="row">
        <div class="row-top">
          <div class="row-name">📁 ${esc(f.name)}</div>
          <div class="row-right">
            <span class="pct">${p.toFixed(1)}%</span>
            <span class="size">${fmt(f.bytes)}</span>
            <button class="btn btn-ghost btn-xs" data-open="${esc(f.path)}">Open</button>
            <button class="btn btn-ghost btn-xs" data-rev="${esc(f.path)}">Explorer</button>
          </div>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${p.toFixed(1)}%"></div></div>
      </div>`;
    }).join('') || '<div class="row"><div class="row-name">No subfolders found.</div></div>';

    area.querySelectorAll('[data-open]').forEach((b) => b.addEventListener('click', () => scan(b.dataset.open)));
    area.querySelectorAll('[data-rev]').forEach((b) => b.addEventListener('click', () => api.reveal(b.dataset.rev)));
  } else if (state.tab === 'files') {
    area.innerHTML = state.data.files.map((f) => {
      const p = Math.min(100, (f.bytes / total) * 100);
      return `<div class="row">
        <div class="row-top">
          <div class="row-name">📄 ${esc(f.name)}</div>
          <div class="row-right">
            <span class="pct">${p.toFixed(1)}%</span>
            <span class="size">${fmt(f.bytes)}</span>
            <button class="btn btn-ghost btn-xs" data-rev="${esc(f.path)}">Show</button>
            <button class="btn btn-ghost btn-xs" data-copy="${esc(f.path)}">Copy</button>
          </div>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${p.toFixed(1)}%"></div></div>
      </div>`;
    }).join('') || '<div class="row"><div class="row-name">No files directly inside this folder.</div></div>';

    area.querySelectorAll('[data-rev]').forEach((b) => b.addEventListener('click', () => api.reveal(b.dataset.rev)));
    area.querySelectorAll('[data-copy]').forEach((b) => b.addEventListener('click', async () => { await api.copy(b.dataset.copy); toast('Copied path'); }));
  } else {
    area.innerHTML = state.data.extensions.map((x) => {
      const p = Math.min(100, (x.bytes / total) * 100);
      return `<div class="row">
        <div class="row-top">
          <div class="row-name">${esc(x.ext)} <span class="pct">(${x.count} files)</span></div>
          <div class="row-right"><span class="pct">${p.toFixed(1)}%</span><span class="size">${fmt(x.bytes)}</span></div>
        </div>
        <div class="bar-track"><div class="bar-fill" style="width:${p.toFixed(1)}%"></div></div>
      </div>`;
    }).join('') || '<div class="row"><div class="row-name">No top-level file extensions found.</div></div>';
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  $('pickBtn').addEventListener('click', async () => { const d = await api.pickDir(); if (d) scan(d); });
  $('refreshBtn').addEventListener('click', () => scan(state.dir));
  $('upBtn').addEventListener('click', () => { if (state.data && state.data.parentDir) scan(state.data.parentDir); });
  $('tabs').querySelectorAll('.tab').forEach((t) => t.addEventListener('click', () => {
    $('tabs').querySelectorAll('.tab').forEach((x) => x.classList.remove('active'));
    t.classList.add('active');
    state.tab = t.dataset.tab;
    render();
  }));
  const def = await api.getDefaultDir();
  scan(def);
});
