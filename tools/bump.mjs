#!/usr/bin/env node
// Incrementa a versão segundo a regra do projeto:
// cada dígito vai de 0 a 9; ao passar de 9 volta a 0 e incrementa o da esquerda.
//   v0.0.8 -> v0.0.9 -> v0.1.0 ... v0.9.9 -> v1.0.0
// Uso: node tools/bump.mjs          (incrementa e grava)
//      node tools/bump.mjs --dry    (só mostra a próxima versão)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

export function nextVersion(tag) {
  const m = /^v?(\d)\.(\d)\.(\d)$/.exec(tag);
  if (!m) throw new Error(`Versão inválida: ${tag}`);
  let [x, y, z] = m.slice(1).map(Number);
  z += 1;
  if (z > 9) { z = 0; y += 1; }
  if (y > 9) { y = 0; x += 1; }
  return `v${x}.${y}.${z}`;
}

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const files = ['js/version.js', 'sw.js'];
const RE = /(const VERSION = ')(v\d\.\d\.\d)(';)/;

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const current = RE.exec(readFileSync(join(root, files[0]), 'utf8'))[2];
  const next = nextVersion(current);
  if (process.argv.includes('--dry')) {
    console.log(next);
  } else {
    for (const f of files) {
      const p = join(root, f);
      writeFileSync(p, readFileSync(p, 'utf8').replace(RE, `$1${next}$3`));
    }
    console.log(`${current} -> ${next}`);
  }
}
