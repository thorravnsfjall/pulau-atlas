import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
const H = fs.readFileSync(
  path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../pulau-lombok-cloudflare-ready/index.html'),
  'utf8'
);
const i = H.indexOf('function initModeSwitcher');
const j = H.indexOf('\n})();', i);
const chunk = H.slice(i, j + 6);
console.log('iife len', chunk.length);
console.log(chunk.slice(-1800));
console.log('addEventListener count', (chunk.match(/addEventListener/g) || []).length);
console.log('setMode calls', (chunk.match(/setMode\(/g) || []).length);
console.log('URL mode', chunk.includes("get('mode')") || chunk.includes('URLSearchParams'));
