const fs = require("fs");
const jp = "jsdom"; // npm install jsdom next to this script
const { JSDOM, VirtualConsole } = require(jp);
const html = fs.readFileSync(process.argv[2] || require("path").join(__dirname, "..", "..", "index.html"), "utf8");
let errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => errors.push("jsdomError: " + e.message));
vc.on("error", (m) => errors.push("console.error: " + m));
const dom = new JSDOM(html, {
  runScripts: "dangerously", pretendToBeVisual: true, virtualConsole: vc,
  beforeParse(window) {
    window.matchMedia = window.matchMedia || ((q) => ({
      matches: false, media: q, onchange: null,
      addListener() {}, removeListener() {}, addEventListener() {}, removeEventListener() {}, dispatchEvent() { return false; },
    }));
  },
});
const w = dom.window;
w.addEventListener("error", (e) => errors.push("window error: " + e.message));
setTimeout(() => {
  try {
    const d = w.document;
    const svg = d.getElementById("giliMap");
    if (!svg) throw new Error("no #giliMap");
    for (const key of ["trawangan", "meno", "air"]) {
      w.selectRegion(key);
      if (!svg.classList.contains("map-mode-region-" + key)) throw new Error("region class missing: " + key);
      if (d.getElementById("breadcrumbCurrent").textContent === "") throw new Error("breadcrumb empty");
      console.log("selectRegion", key, "OK");
    }
    w.deselectRegion();
    if (!svg.classList.contains("map-mode-overview")) throw new Error("deselect did not restore overview");
    console.log("deselectRegion OK");
    for (const ak of ["tra_harbour", "tra_sentral", "tra_turtle", "meno_lake", "air_west"]) {
      w.selectArea(ak);
      const t = d.getElementById("takeover");
      if (!t || !t.classList.contains("open")) throw new Error("takeover did not open for " + ak);
      if (!t.textContent || t.textContent.length < 100) throw new Error("takeover looks empty for " + ak);
      const c = d.querySelector(".takeover__close"); if (!c) throw new Error("no close btn");
      c.click();
      if (t.classList.contains("open")) throw new Error("takeover did not close for " + ak);
      console.log("selectArea", ak, "OK");
    }
    const btns = [...d.querySelectorAll(".pagenav__btn")];
    if (btns.length < 4) throw new Error("expected 4 pagenav buttons, got " + btns.length);
    const seen = [];
    for (const b of btns) { b.click(); seen.push(d.body.getAttribute("data-mode")); }
    console.log("modes cycled:", seen.join(","));
    const R = w.eval("REGIONS");
    for (const k of Object.keys(R)) {
      const [x, y, wd, ht] = R[k].zoom_vb;
      if (!(wd > 50 && ht > 50 && x > -110 && y > -110 && x + wd < 810)) throw new Error("zoom_vb out of range: " + k);
    }
    console.log("zoom_vb sanity OK");
  } catch (e) { errors.push("test exception: " + e.message); }
  console.log(errors.length === 0 ? "SMOKE TEST PASS - 0 runtime errors" : "SMOKE TEST FAIL:\n" + errors.join("\n"));
  process.exit(errors.length === 0 ? 0 : 1);
}, 600);
