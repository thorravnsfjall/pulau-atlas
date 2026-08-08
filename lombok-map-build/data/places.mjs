// Curated Lombok places — real WGS84 coordinates, editorial regions, price tiers.
// label: 'm' = marker with text label, 'a' = dot marker + leader-line annotation.

export const KABUPATEN = {
  '52-01': 'lombok_barat',
  '52-02': 'lombok_tengah',
  '52-03': 'lombok_timur',
  '52-08': 'lombok_utara',
  '52-71': 'mataram',
};

export const REGION_DEFS = [
  { id: 'sekotong',      kab: '52-01', name: 'Sekotong & the South-West', vibe: 'Empty bays and forgotten surf', iconic: 'gili_gede',      box: [115.7, -9.30, 116.40, -8.705] },
  { id: 'senggigi_coast',kab: '52-01', name: 'Senggigi Coast',            vibe: 'The old resort strip, reborn slowly', iconic: 'senggigi',  rest: true },
  { id: 'mataram',       kab: '52-71', name: 'Mataram',                   vibe: 'The island’s only real city', iconic: 'mataram_city', all: true },
  { id: 'gili_pemenang', kab: '52-08', name: 'Gili Islands & the North-West', vibe: 'Three islands, no motorbikes', iconic: 'gili_trawangan', box: [115.7, -9.00, 116.185, -8.10] },
  { id: 'rinjani_north', kab: '52-08', name: 'Rinjani North',             vibe: 'Waterfalls under the volcano', iconic: 'senaru',          rest: true },
  { id: 'kuta_coast',    kab: '52-02', name: 'Kuta Coast',                vibe: 'The new south-coast gold rush', iconic: 'kuta_lombok',    box: [115.9, -9.20, 116.60, -8.80] },
  { id: 'praya_plain',   kab: '52-02', name: 'Praya Plains',              vibe: 'Rice, tobacco and the airport', iconic: 'praya',          rest: true },
  { id: 'southeast',     kab: '52-03', name: 'Ekas & the South-East',     vibe: 'Big bays, pink sand, no crowds', iconic: 'ekas',           box: [116.2, -9.20, 116.80, -8.72] },
  { id: 'sembalun',      kab: '52-03', name: 'Sembalun Highlands',        vibe: 'Garlic fields at 1,200 metres', iconic: 'sembalun',       poly: [[116.435,-8.395],[116.46,-8.315],[116.615,-8.315],[116.625,-8.44],[116.585,-8.525],[116.48,-8.50]] },
  { id: 'east_coast',    kab: '52-03', name: 'East Coast',                vibe: 'The working coast, facing Sumbawa', iconic: 'labuan_lombok', boxes: [[116.585, -8.72, 116.90, -8.10],[116.40, -8.315, 116.90, -8.10]] },
  { id: 'tetebatu_belt', kab: '52-03', name: 'Tetebatu & the Interior',   vibe: 'Green terraces below the caldera', iconic: 'tetebatu',    rest: true },
];

export const PLACES = {
  ampenan:       { name: 'Ampenan',        lon: 116.072, lat: -8.567, region: 'mataram',        tier: 'C', label: 'm', lanchor: 'end', ldx: -4, ldy: 2 },
  mataram_city:  { name: 'Mataram',        lon: 116.107, lat: -8.584, region: 'mataram',        tier: 'B', label: 'm', lanchor: 'start', ldx: 5, ldy: 3 },
  cakranegara:   { name: 'Cakranegara',    lon: 116.133, lat: -8.587, region: 'mataram',        tier: 'C', label: 'm', lanchor: 'start', ldx: 5, ldy: -4 },
  senggigi:      { name: 'Senggigi',       lon: 116.042, lat: -8.494, region: 'senggigi_coast', tier: 'A', label: 'm' },
  mangsit:       { name: 'Mangsit',        lon: 116.036, lat: -8.474, region: 'senggigi_coast', tier: 'B', label: 'm', lanchor: 'end', ldx: -4, ldy: 0 },
  batulayar:     { name: 'Batu Layar',     lon: 116.062, lat: -8.516, region: 'senggigi_coast', tier: 'B', label: 'm', lanchor: 'end', ldx: -4, ldy: 2 },
  gunungsari:    { name: 'Gunung Sari',    lon: 116.105, lat: -8.545, region: 'senggigi_coast', tier: 'D', label: 'm', lanchor: 'start', ldx: 4, ldy: 2 },
  narmada:       { name: 'Narmada',        lon: 116.203, lat: -8.600, region: 'senggigi_coast', tier: 'D', label: 'm', lanchor: 'start', ldx: 4, ldy: 2 },
  suranadi:      { name: 'Suranadi',       lon: 116.230, lat: -8.568, region: 'senggigi_coast', tier: 'D', label: 'm', ldy: -4 },
  lingsar:       { name: 'Lingsar',        lon: 116.180, lat: -8.576, region: 'senggigi_coast', tier: 'D', label: 'm', ldx: -2, ldy: -4 },
  banyumulek:    { name: 'Banyumulek',     lon: 116.115, lat: -8.650, region: 'senggigi_coast', tier: 'D', label: 'm' },
  lembar:        { name: 'Lembar',         lon: 116.073, lat: -8.725, region: 'sekotong',       tier: 'D', label: 'm', lanchor: 'start', ldx: 4, ldy: -2 },
  sekotong:      { name: 'Sekotong',       lon: 115.983, lat: -8.737, region: 'sekotong',       tier: 'C', label: 'm' },
  gili_gede:     { name: 'Gili Gede',      lon: 115.924, lat: -8.744, region: 'sekotong',       tier: 'C', label: 'a', side: 'w' },
  bangko_bangko: { name: 'Bangko-Bangko',  lon: 115.832, lat: -8.758, region: 'sekotong',       tier: 'E', label: 'a', side: 'w' },
  gili_trawangan:{ name: 'Gili Trawangan', lon: 116.034, lat: -8.351, region: 'gili_pemenang',  tier: 'S', label: 'a', side: 'w' },
  gili_meno:     { name: 'Gili Meno',      lon: 116.057, lat: -8.351, region: 'gili_pemenang',  tier: 'B', label: 'a', side: 'w' },
  gili_air:      { name: 'Gili Air',       lon: 116.081, lat: -8.360, region: 'gili_pemenang',  tier: 'A', label: 'a', side: 'w' },
  pemenang:      { name: 'Pemenang',       lon: 116.105, lat: -8.408, region: 'gili_pemenang',  tier: 'C', label: 'm', ldy: 6, lanchor: 'end', ldx: -4 },
  medana:        { name: 'Medana',         lon: 116.131, lat: -8.366, region: 'gili_pemenang',  tier: 'B', label: 'm', lanchor: 'end', ldx: -4, ldy: 3 },
  sire:          { name: 'Sire',           lon: 116.148, lat: -8.352, region: 'gili_pemenang',  tier: 'A', label: 'm', lanchor: 'end', ldx: -3, ldy: -1 },
  tanjung:       { name: 'Tanjung',        lon: 116.157, lat: -8.355, region: 'gili_pemenang',  tier: 'C', label: 'm', lanchor: 'start', ldx: 3, ldy: -2 },
  gangga:        { name: 'Gangga',         lon: 116.194, lat: -8.332, region: 'rinjani_north',  tier: 'D', label: 'm' },
  bayan:         { name: 'Bayan',          lon: 116.427, lat: -8.267, region: 'rinjani_north',  tier: 'D', label: 'm' },
  senaru:        { name: 'Senaru',         lon: 116.404, lat: -8.302, region: 'rinjani_north',  tier: 'C', label: 'm', ldy: 2, lanchor: 'end', ldx: -4 },
  sembalun:      { name: 'Sembalun',       lon: 116.535, lat: -8.366, region: 'sembalun',       tier: 'C', label: 'm' },
  sapit:         { name: 'Sapit',          lon: 116.555, lat: -8.492, region: 'sembalun',       tier: 'E', label: 'm', ldy: 12 },
  obel_obel:     { name: 'Obel-Obel',      lon: 116.549, lat: -8.265, region: 'east_coast',     tier: 'E', label: 'm' },
  sambelia:      { name: 'Sambelia',       lon: 116.686, lat: -8.387, region: 'east_coast',     tier: 'D', label: 'm' },
  labuan_lombok: { name: 'Labuan Lombok',  lon: 116.656, lat: -8.511, region: 'east_coast',     tier: 'D', label: 'm', lanchor: 'start', ldx: 6, ldy: 2 },
  pringgabaya:   { name: 'Pringgabaya',    lon: 116.632, lat: -8.553, region: 'east_coast',     tier: 'D', label: 'm' },
  tetebatu:      { name: 'Tetebatu',       lon: 116.411, lat: -8.501, region: 'tetebatu_belt',  tier: 'C', label: 'm' },
  kotaraja:      { name: 'Kotaraja',       lon: 116.421, lat: -8.592, region: 'tetebatu_belt',  tier: 'D', label: 'm' },
  masbagik:      { name: 'Masbagik',       lon: 116.470, lat: -8.623, region: 'tetebatu_belt',  tier: 'D', label: 'm', ldy: 8, lanchor: 'start', ldx: 3 },
  selong:        { name: 'Selong',         lon: 116.530, lat: -8.647, region: 'tetebatu_belt',  tier: 'D', label: 'm', lanchor: 'start', ldx: 4, ldy: 4 },
  keruak:        { name: 'Keruak',         lon: 116.483, lat: -8.769, region: 'southeast',      tier: 'D', label: 'm' },
  jerowaru:      { name: 'Jerowaru',       lon: 116.481, lat: -8.787, region: 'southeast',      tier: 'D', label: 'm', lanchor: 'end', ldx: -4, ldy: 18 },
  ekas:          { name: 'Ekas',           lon: 116.456, lat: -8.874, region: 'southeast',      tier: 'B', label: 'a', side: 's' },
  pink_beach:    { name: 'Pink Beach',     lon: 116.580, lat: -8.860, region: 'southeast',      tier: 'C', label: 'a', side: 's' },
  tanjung_ringgit:{ name: 'Tanjung Ringgit', lon: 116.590, lat: -8.858, region: 'southeast',     tier: 'E', label: 'a', side: 'e' },
  torok:         { name: 'Torok',          lon: 116.121, lat: -8.866, region: 'kuta_coast',     tier: 'C', label: 'a', side: 's' },
  selong_belanak:{ name: 'Selong Belanak', lon: 116.161, lat: -8.870, region: 'kuta_coast',     tier: 'A', label: 'a', side: 's', ldx: -14 },
  mawun:         { name: 'Mawun',          lon: 116.228, lat: -8.900, region: 'kuta_coast',     tier: 'B', label: 'a', side: 's' },
  are_guling:    { name: 'Are Guling',     lon: 116.246, lat: -8.903, region: 'kuta_coast',     tier: 'B', label: 'a', side: 's' },
  kuta_lombok:   { name: 'Kuta',           lon: 116.276, lat: -8.885, region: 'kuta_coast',     tier: 'S', label: 'm', ldy: -2 },
  tanjung_aan:   { name: 'Tanjung Aan',    lon: 116.321, lat: -8.909, region: 'kuta_coast',     tier: 'A', label: 'a', side: 's' },
  gerupuk:       { name: 'Gerupuk',        lon: 116.344, lat: -8.911, region: 'kuta_coast',     tier: 'B', label: 'a', side: 's' },
  awang:         { name: 'Awang',          lon: 116.394, lat: -8.882, region: 'kuta_coast',     tier: 'C', label: 'm', lanchor: 'start', ldx: 4, ldy: -2 },
  praya:         { name: 'Praya',          lon: 116.271, lat: -8.716, region: 'praya_plain',    tier: 'C', label: 'm' },
  bonjeruk:      { name: 'Bonjeruk',       lon: 116.220, lat: -8.647, region: 'praya_plain',    tier: 'D', label: 'm' },
  kopang:        { name: 'Kopang',         lon: 116.354, lat: -8.635, region: 'praya_plain',    tier: 'D', label: 'm' },
  benang_stokel: { name: 'Benang Stokel',  lon: 116.341, lat: -8.535, region: 'praya_plain',    tier: 'E', label: 'm' },
  bilebante:     { name: 'Bilebante',      lon: 116.187, lat: -8.620, region: 'praya_plain',    tier: 'D', label: 'm' },
};

export const AREA_ORDER = [
  'senggigi','mangsit','batulayar','ampenan','mataram_city','cakranegara',
  'gunungsari','lingsar','narmada','suranadi','banyumulek','lembar','sekotong','gili_gede','bangko_bangko',
  'gili_trawangan','gili_meno','gili_air','pemenang','medana','sire','tanjung',
  'gangga','bayan','senaru','sembalun','sapit',
  'obel_obel','sambelia','labuan_lombok','pringgabaya','tetebatu','kotaraja','masbagik','selong',
  'keruak','jerowaru','ekas','pink_beach','tanjung_ringgit',
  'torok','selong_belanak','mawun','are_guling','kuta_lombok','tanjung_aan','gerupuk','awang',
  'praya','kopang','bonjeruk','benang_stokel','bilebante',
];

export const VOLCANOES = [
  { id: 'rinjani', name: 'G. Rinjani', elev: '3,726m', lon: 116.457, lat: -8.411 },
];

export const LAKE = { name: 'Danau Segara Anak', lon: 116.407, lat: -8.395 };

export const ROADS = [
  [[116.070,-8.575],[116.050,-8.530],[116.042,-8.494],[116.036,-8.462],[116.055,-8.430],[116.090,-8.415],[116.105,-8.408],[116.130,-8.390],[116.157,-8.360],[116.225,-8.330],[116.330,-8.280],[116.410,-8.255]],
  [[116.117,-8.585],[116.203,-8.600],[116.300,-8.620],[116.400,-8.590],[116.465,-8.580],[116.530,-8.560],[116.610,-8.545],[116.630,-8.572],[116.660,-8.505]],
  [[116.117,-8.590],[116.180,-8.650],[116.235,-8.690],[116.270,-8.705],[116.280,-8.780],[116.283,-8.870],[116.283,-8.890]],
  [[116.073,-8.725],[116.030,-8.740],[115.990,-8.755],[115.930,-8.740],[115.880,-8.760],[115.862,-8.782]],
];
