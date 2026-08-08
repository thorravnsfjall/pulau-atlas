/**
 * Simulate: strip Compare ledger from Sumba live → inject restores Core mid.
 * Restores original file on any failure.
 */
import fs from 'fs';
import path from 'path';
import { spawnSync } from 'child_process';
import { fileURLToPath } from 'url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const LIVE = path.join(ROOT, 'pulau-sumba/index.html');
const BAK = path.join(ROOT, 'pulau-sumba/index.html.__ledger_bak');
const INJ = path.join(ROOT, 'pulau-sumba/build/inject_ledger.mjs');

const orig = fs.readFileSync(LIVE, 'utf8');
fs.writeFileSync(BAK, orig);

function restore() {
  fs.writeFileSync(LIVE, orig);
  try {
    fs.unlinkSync(BAK);
  } catch {}
}

try {
  let H = orig;

  // Strip CSS block
  const cssStart = H.indexOf(
    '/* ============================================================\n   THE LEDGER'
  );
  const platEndMark =
    '.frame__platlink--sub { display: block; margin-top: 6px; font-size: 7.5px; opacity: 0.7; }';
  const platEnd = H.indexOf(platEndMark, cssStart);
  if (cssStart < 0 || platEnd < 0) throw new Error('cannot find ledger CSS to strip');
  H = H.slice(0, cssStart) + H.slice(platEnd + platEndMark.length);

  // Strip HTML section
  const sec = H.indexOf('<section class="ledger" id="ledger"');
  if (sec < 0) throw new Error('section missing before strip?');
  const secEnd = H.indexOf('</section>', sec) + '</section>'.length;
  H = H.slice(0, sec) + H.slice(secEnd);

  // Strip initLedger script block (own <script>…</script>)
  const jsStart = H.indexOf('(function initLedger()');
  if (jsStart < 0) throw new Error('initLedger missing');
  const scriptOpen = H.lastIndexOf('<script', jsStart);
  const scriptClose = H.indexOf('</script>', jsStart) + '</script>'.length;
  H = H.slice(0, scriptOpen) + H.slice(scriptClose);

  // Strip compare nav button
  H = H.replace(
    /<button class="pagenav__btn" data-mode-btn="compare"[\s\S]*?<\/button>\s*/,
    ''
  );

  if (H.includes('id="ledger"') || H.includes('(function initLedger()')) {
    throw new Error('strip incomplete');
  }

  fs.writeFileSync(LIVE, H);
  console.log('stripped ledger; bytes', H.length);

  const r = spawnSync(process.execPath, [INJ], {
    encoding: 'utf8',
    cwd: path.join(ROOT, 'pulau-sumba/build'),
  });
  console.log(r.stdout || '');
  if (r.stderr) console.error(r.stderr);
  if (r.status !== 0) throw new Error('inject exit ' + r.status);

  const restored = fs.readFileSync(LIVE, 'utf8');
  const checks = {
    ledger: restored.includes('id="ledger"'),
    init: restored.includes('(function initLedger()'),
    coreMid: restored.includes('Core mid'),
    compare: restored.includes('data-mode-btn="compare"'),
    segmid: restored.includes('segmid'),
  };
  console.log('checks', checks);
  if (!checks.ledger || !checks.init || !checks.coreMid) {
    throw new Error('inject incomplete: ' + JSON.stringify(checks));
  }

  // syntax
  let i = 0;
  while ((i = restored.indexOf('<script', i)) >= 0) {
    const a = restored.indexOf('>', i) + 1;
    const b = restored.indexOf('</script>', a);
    if (b < 0) break;
    const s = restored.slice(a, b);
    if (s.length > 200 && !restored.slice(i, a).includes('src=')) {
      try {
        new Function(s);
      } catch (e) {
        throw new Error('syntax: ' + e.message.slice(0, 160));
      }
    }
    i = b + 1;
  }

  // Prefer original live content (strip/inject may reorder slightly)
  fs.writeFileSync(LIVE, orig);
  try {
    fs.unlinkSync(BAK);
  } catch {}
  console.log('SIM OK — live restored to original; inject path proven');
} catch (e) {
  restore();
  console.error('SIM FAIL — live restored:', e.message);
  process.exit(1);
}
