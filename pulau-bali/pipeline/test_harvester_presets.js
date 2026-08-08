#!/usr/bin/env node
/* test_harvester_presets.js — preset-dictionary units (42 checks).
   Extracts the PRESETS literal from harvester.html's LIVE bytes (arg 1 = staged
   copy if the OneDrive mount serves it stale; extraction anchors abort loud).
   Pins: 12 presets, unique ids, per-regency BPS-code hunts (own code + PARKIRAN,
   never a sibling's), GISTARU-root-only candidates on the 6 per-regency presets,
   INVENTORY-cited notes, documented WP-name tokens, legacy presets untouched.
   Run after any preset edit: node test_harvester_presets.js  -> expect 42/42. */
const fs = require('fs');
const path = require('path');
const html = fs.readFileSync(process.argv[2] || path.join(__dirname, '..', 'harvester.html'), 'utf8');
const i = html.indexOf('const PRESETS = [');
const j = html.indexOf('let activePreset');
if (i < 0 || j < 0 || j <= i){ console.log('extraction anchors missing — stale/truncated harvester bytes?'); process.exit(3); }
eval(html.slice(i, j).replace('const PRESETS','globalThis.PRESETS')); const PRESETS = globalThis.PRESETS;

let n=0, f=0;
function ck(name, cond){ n++; if(!cond){ f++; console.log('FAIL '+n+' '+name); } else console.log('ok   '+n+' '+name); }
const byId = Object.fromEntries(PRESETS.map(p=>[p.id,p]));
const NEW = {'jembrana-rdtr':'5101','tabanan-rdtr':'5102','gianyar-rdtr':'5104','karangasem-rdtr':'5107','buleleng-rdtr':'5108','denpasar-rdtr':'5171'};
const ALLB = ['5101','5102','5103','5104','5105','5106','5107','5108','5171'];
ck('12 presets total', PRESETS.length === 12);
ck('ids unique', new Set(PRESETS.map(p=>p.id)).size === 12);
ck('all 6 new ids present', Object.keys(NEW).every(id=>byId[id]));
for (const [id,bps] of Object.entries(NEW)){
  const p = byId[id];
  ck(id+' hunt hits own _RDTR_'+bps+'_ folder', p.hunt.test('PARKIRAN/_RDTR_'+bps+'_KAWASAN_X/MapServer'.replace('PARKIRAN/','')) || p.hunt.test('_RDTR_'+bps+'_KAWASAN_X'));
  ck(id+' hunt hits PARKIRAN folder', p.hunt.test('PARKIRAN'));
  const others = ALLB.filter(b=>b!==bps);
  ck(id+' hunt ignores other-regency codes', others.every(b=>!p.hunt.test('_RDTR_'+b+'_KAWASAN_X')));
  ck(id+' candidates = GISTARU root only', p.candidates.length===1 && p.candidates[0]==='https://gistaru.atrbpn.go.id/arcgis/rest/services');
  ck(id+' note cites INVENTORY', /INVENTORY/.test(p.note));
}
// WP-name token spot checks (documented reg names must rank)
ck('gianyar matches UBUD + both Tegal(l)alang spellings', byId['gianyar-rdtr'].hunt.test('RDTR_UBUD') && byId['gianyar-rdtr'].hunt.test('TEGALALANG') && byId['gianyar-rdtr'].hunt.test('TEGALLALANG'));
ck('tabanan matches SELEMADEG + TANAH_LOT/TANAHLOT', byId['tabanan-rdtr'].hunt.test('SELEMADEG_BARAT') && byId['tabanan-rdtr'].hunt.test('TANAH_LOT') && byId['tabanan-rdtr'].hunt.test('KEP_TANAHLOT'));
ck('buleleng matches SINGARAJA + BATU_AMPAR', byId['buleleng-rdtr'].hunt.test('SINGARAJA') && byId['buleleng-rdtr'].hunt.test('BATU_AMPAR') && byId['buleleng-rdtr'].hunt.test('BATUAMPAR'));
ck('karangasem matches AMLAPURA', byId['karangasem-rdtr'].hunt.test('AMLAPURA'));
ck('jembrana matches NEGARA + MELAYA', byId['jembrana-rdtr'].hunt.test('PERKOTAAN_NEGARA') && byId['jembrana-rdtr'].hunt.test('MELAYA'));
// legacy untouched
ck('badung preset intact (citymap host first)', byId['simtaru-badung'].candidates[0].includes('simtaru-badung.citymap.id'));
ck('bangli hunt still 5106', byId['bangli-rdtr'].hunt.test('_RDTR_5106_BATUR'));
ck('generic gistaru-rdtr still covers all 9 codes', ALLB.every(b=>byId['gistaru-rdtr'].hunt.test('_RDTR_'+b+'_X')));
ck('no NEW preset hunts a non-Bali code', Object.keys(NEW).every(id=>!byId[id].hunt.test('_RDTR_3402_X')));
console.log(f===0 ? (n+'/'+n+' PASS') : (f+' of '+n+' FAILED'));
process.exit(f?1:0);
