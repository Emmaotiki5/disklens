'use strict';

const fs = require('fs');
const path = require('path');

function dirSizeFast(rootDir, maxEntries = 250000) {
  let bytes = 0;
  let files = 0;
  const stack = [rootDir];
  let visited = 0;

  while (stack.length && visited < maxEntries) {
    const dir = stack.pop();
    let entries;
    try { entries = fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { continue; }
    for (const e of entries) {
      visited++;
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        if (!e.isSymbolicLink()) stack.push(full);
      } else if (e.isFile()) {
        try {
          bytes += fs.statSync(full).size;
          files++;
        } catch (_) {}
      }
    }
  }
  return { bytes, files, truncated: visited >= maxEntries };
}

function analyzeDirectory(targetDir) {
  let topEntries;
  try {
    topEntries = fs.readdirSync(targetDir, { withFileTypes: true });
  } catch (err) {
    throw new Error(`Cannot read folder: ${err.message}`);
  }

  const folders = [];
  const files = [];
  const extMap = new Map();
  let totalBytes = 0;
  let totalFiles = 0;

  for (const e of topEntries) {
    const full = path.join(targetDir, e.name);
    if (e.isDirectory()) {
      if (e.isSymbolicLink()) continue;
      const stats = dirSizeFast(full);
      totalBytes += stats.bytes;
      totalFiles += stats.files;
      folders.push({ name: e.name, path: full, bytes: stats.bytes, files: stats.files, truncated: stats.truncated });
    } else if (e.isFile()) {
      try {
        const size = fs.statSync(full).size;
        totalBytes += size;
        totalFiles++;
        const ext = (path.extname(e.name) || '(no ext)').toLowerCase();
        const prev = extMap.get(ext) || { ext, bytes: 0, count: 0 };
        prev.bytes += size;
        prev.count++;
        extMap.set(ext, prev);
        files.push({ name: e.name, path: full, bytes: size, ext });
      } catch (_) {}
    }
  }

  folders.sort((a, b) => b.bytes - a.bytes);
  files.sort((a, b) => b.bytes - a.bytes);
  const extensions = Array.from(extMap.values()).sort((a, b) => b.bytes - a.bytes).slice(0, 12);

  return {
    targetDir,
    parentDir: path.dirname(targetDir) !== targetDir ? path.dirname(targetDir) : null,
    totalBytes,
    totalFiles,
    folderCount: folders.length,
    folders: folders.slice(0, 40),
    files: files.slice(0, 30),
    extensions,
  };
}

module.exports = { analyzeDirectory, dirSizeFast };
