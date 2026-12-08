/* Χάρτης Πανεπιστημιούπολης – κοινός κώδικας χρήστη και διαχείρισης */
window.CM = (() => {
  const DEFAULTS = { name: "Χάρτης Πανεπιστημιούπολης", name_en: "Campus Map", center: [40.6574, 22.8030], zoom: 17 };
  const DATA_FILE = "data.json";
  const ARRIVE_M = 20;

  /* ---------- γλώσσα ---------- */
  const qs = new URLSearchParams(location.search);
  let LANG = qs.get("lang") || lsGet("campusmap.lang") || ((navigator.language || "el").toLowerCase().startsWith("el") ? "el" : "en");
  if (LANG !== "en") LANG = "el";
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }

  const T = {
    el: {
      search: "Αναζήτηση: κτίριο, εργαστήριο, αίθουσα…", near: "Κοντά μου", all: "Όλα", loading: "Φόρτωση σημείων…",
      of: "από", points: "σημεία", byDist: "κατά απόσταση", none: "Δεν βρέθηκε κάτι. Δοκιμάστε άλλη λέξη ή «Όλα».",
      empty: "Δεν έχουν καταχωριστεί ακόμη σημεία.", back: "← Όλα τα σημεία", locating: "Εντοπισμός της θέσης σας…",
      arrived: "Φτάσατε!", walk: "με τα πόδια", approx: "περίπου", hours: "Ωράριο", accessible: "Προσβάσιμο σε άτομα με αναπηρία",
      go: "Οδήγησέ με εδώ", stop: "Τέλος πλοήγησης", openIn: "Άνοιγμα σε", phoneMaps: "Χάρτες του κινητού", appleMaps: "Apple Χάρτες",
      share: "Κοινοποίηση συνδέσμου", copied: "Ο σύνδεσμος αντιγράφηκε", noGeo: "Η συσκευή δεν υποστηρίζει εντοπισμό θέσης",
      geoDenied: "Επιτρέψτε την πρόσβαση στην τοποθεσία από τις ρυθμίσεις του browser", geoFail: "Δεν βρέθηκε η θέση σας. Δοκιμάστε σε ανοιχτό χώρο.",
      sorted: "Τα σημεία ταξινομούνται κατά απόσταση από εσάς", photoTitle: "Αυτό θα δείτε όταν φτάσετε", photoHere: "Αυτό πρέπει να βλέπετε μπροστά σας",
      follow: "Ο χάρτης γυρίζει με την κατεύθυνσή σας", unfollow: "Ο χάρτης δείχνει πάντα βορρά", noCompass: "Δεν υπάρχει πυξίδα – η κατεύθυνση θα βγαίνει όσο περπατάτε",
      ahead: "Ευθεία μπροστά", slRight: "Λίγο δεξιά", right: "Δεξιά", behind: "Πίσω σας – γυρίστε", left: "Αριστερά", slLeft: "Λίγο αριστερά",
      dirs: ["Βόρεια", "Βορειοανατολικά", "Ανατολικά", "Νοτιοανατολικά", "Νότια", "Νοτιοδυτικά", "Δυτικά", "Βορειοδυτικά"],
      m: "μ.", km: "χλμ.", sheet: "Μεγάλωμα / μίκρεμα λίστας", compassBtn: "Περιστροφή χάρτη με την κατεύθυνσή μου", lang: "EN"
    },
    en: {
      search: "Search: building, lab, room…", near: "Near me", all: "All", loading: "Loading places…",
      of: "of", points: "places", byDist: "by distance", none: "Nothing found. Try another word or “All”.",
      empty: "No places have been added yet.", back: "← All places", locating: "Finding your location…",
      arrived: "You have arrived!", walk: "walk", approx: "about", hours: "Hours", accessible: "Wheelchair accessible",
      go: "Take me there", stop: "End navigation", openIn: "Open in", phoneMaps: "phone maps", appleMaps: "Apple Maps",
      share: "Share link", copied: "Link copied", noGeo: "This device cannot provide a location",
      geoDenied: "Please allow location access in your browser settings", geoFail: "Your location was not found. Try in an open area.",
      sorted: "Places are sorted by distance from you", photoTitle: "What you will see when you arrive", photoHere: "This is what you should see in front of you",
      follow: "The map turns with your direction", unfollow: "The map always shows north up", noCompass: "No compass – direction will update as you walk",
      ahead: "Straight ahead", slRight: "Slightly right", right: "Turn right", behind: "Behind you – turn around", left: "Turn left", slLeft: "Slightly left",
      dirs: ["North", "Northeast", "East", "Southeast", "South", "Southwest", "West", "Northwest"],
      m: "m", km: "km", sheet: "Expand / collapse list", compassBtn: "Rotate map with my heading", lang: "ΕΛ"
    }
  };
  const t = k => T[LANG][k] ?? T.el[k] ?? k;
  /* πεδίο σημείου στη γλώσσα του χρήστη, με εφεδρεία τα ελληνικά */
  const f = (o, k) => (LANG === "en" && o && o[k + "_en"]) ? o[k + "_en"] : (o ? o[k] : "");
  function setLang(l) { try { localStorage.setItem("campusmap.lang", JSON.stringify(l)); } catch (e) {}
    const u = new URL(location.href); u.searchParams.delete("lang"); location.replace(u.toString()); }
  function applyI18n(root = document) {
    document.documentElement.lang = LANG;
    root.querySelectorAll("[data-i18n]").forEach(e => e.textContent = t(e.dataset.i18n));
    root.querySelectorAll("[data-i18n-ph]").forEach(e => e.placeholder = t(e.dataset.i18nPh));
    root.querySelectorAll("[data-i18n-label]").forEach(e => { e.setAttribute("aria-label", t(e.dataset.i18nLabel)); e.title = t(e.dataset.i18nLabel); });
  }

  const CATS = {
    building: { label: "Κτίριο", en: "Building", c: "#0f3d5e", i: "Κ" },
    lab:      { label: "Εργαστήριο", en: "Laboratory", c: "#7a3fb0", i: "Ε" },
    hall:     { label: "Αμφιθέατρο / Αίθουσα", en: "Lecture hall / Room", c: "#0a8a6a", i: "Α" },
    office:   { label: "Γραμματεία / Γραφείο", en: "Office / Secretariat", c: "#c0392b", i: "Γ" },
    library:  { label: "Βιβλιοθήκη", en: "Library", c: "#a0522d", i: "Β" },
    food:     { label: "Εστίαση", en: "Food & drink", c: "#c27c0e", i: "Φ" },
    entrance: { label: "Είσοδος / Στάση", en: "Entrance / Bus stop", c: "#2e7d32", i: "↧" },
    parking:  { label: "Στάθμευση", en: "Parking", c: "#5b6b78", i: "P" },
    other:    { label: "Άλλο", en: "Other", c: "#37474f", i: "•" }
  };
  const catLabel = k => { const c = CATS[k] || CATS.other; return LANG === "en" ? c.en : c.label; };

  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ls = {
    get: lsGet,
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  let tt;
  const toast = (txt, ms = 2600) => { const e = $("#toast"); if (!e) return; e.textContent = txt; e.style.display = "block"; clearTimeout(tt); tt = setTimeout(() => e.style.display = "none", ms); };

  /* ---------- γεωμετρία ---------- */
  const rad = x => x * Math.PI / 180;
  const dist = (a, b) => { const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * 6371000 * Math.asin(Math.sqrt(h)); };
  const bearing = (a, b) => { const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat));
    const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng));
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360; };
  const compass = d => t("dirs")[Math.round(d / 45) % 8];
  const turn = rel => rel < 25 || rel > 335 ? t("ahead") : rel < 70 ? t("slRight") : rel < 135 ? t("right") : rel <= 225 ? t("behind") : rel <= 290 ? t("left") : t("slLeft");
  const fmt = m => m < 1000 ? Math.round(m) + " " + t("m") : (m / 1000).toFixed(1).replace(".", LANG === "el" ? "," : ".") + " " + t("km");

  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ς/g, "σ");

  /* ---------- δεδομένα ---------- */
  function normalize(d) {
    const raw = Array.isArray(d) ? { places: d } : (d || {});
    const settings = { ...DEFAULTS, ...(raw.settings || {}) };
    const places = (raw.places || []).filter(p => p && isFinite(p.lat) && isFinite(p.lng) && p.name)
      .map(p => ({ ...p, id: String(p.id || newId(p.name)), cat: CATS[p.cat] ? p.cat : "other" }));
    return { settings, places };
  }
  const GR = { α:"a",β:"v",γ:"g",δ:"d",ε:"e",ζ:"z",η:"i",θ:"th",ι:"i",κ:"k",λ:"l",μ:"m",ν:"n",ξ:"x",ο:"o",π:"p",ρ:"r",σ:"s",τ:"t",υ:"y",φ:"f",χ:"ch",ψ:"ps",ω:"o" };
  function newId(name) {
    const base = norm(name).replace(/[α-ω]/g, c => GR[c] || "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 28) || "place";
    return base + "-" + Math.random().toString(36).slice(2, 5);
  }
  async function loadPublic() {
    try {
      const r = await fetch(DATA_FILE + "?t=" + Date.now(), { cache: "no-store" });
      if (!r.ok) throw new Error(r.status);
      return normalize(await r.json());
    } catch (e) { return normalize({ places: [] }); }
  }

  /* ---------- χάρτης (με δυνατότητα περιστροφής) ---------- */
  function makeMap(settings) {
    const map = L.map("map", { zoomControl: false, rotate: true, bearing: 0, touchRotate: false, shiftKeyRotate: false, rotateControl: false })
      .setView(settings.center, settings.zoom);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 20, maxNativeZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
    L.control.zoom({ position: "topright" }).addTo(map);
    return map;
  }
  const icon = (p, sel) => { const c = CATS[p.cat] || CATS.other;
    return L.divIcon({ className: "", iconSize: [30, 30], iconAnchor: [15, 30],
      html: `<div class="pin${sel ? " sel" : ""}" style="background:${c.c}"><i>${c.i}</i></div>` }); };
  const meIcon = () => L.divIcon({ className: "", html: '<div class="mewrap"><div class="cone"></div><div class="me"></div></div>', iconSize: [60, 60], iconAnchor: [30, 30] });

  /* ---------- πυξίδα: κατεύθυνση συσκευής σε μοίρες από βορρά ---------- */
  const Heading = (() => {
    let cb = null, val = null, on = false, last = 0, src = null;
    const smooth = h => { if (val === null) return h; let d = ((h - val + 540) % 360) - 180; return (val + d * 0.25 + 360) % 360; };
    function onOri(e) {
      let h = null;
      if (typeof e.webkitCompassHeading === "number" && e.webkitCompassHeading >= 0) h = e.webkitCompassHeading;   // iPhone
      else if (e.absolute && typeof e.alpha === "number") h = 360 - e.alpha;                                     // Android
      if (h === null) return;
      const so = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
      h = (h + so + 360) % 360;
      src = "compass"; push(h);
    }
    function push(h) { val = smooth(h); const now = Date.now(); if (now - last > 120 && cb) { last = now; cb(val); } }
    async function start(fn) {           // καλείται μέσα από πάτημα κουμπιού (απαίτηση iPhone)
      cb = fn; if (on) return src === "compass";
      try {   // iPhone: ζητά άδεια· σε άλλες συσκευές απλώς δεν υπάρχει
        if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") await DeviceOrientationEvent.requestPermission();
      } catch (e) {}
      on = true;
      window.addEventListener("deviceorientationabsolute", onOri);
      window.addEventListener("deviceorientation", onOri);
      /* περιμένω λίγο να δω αν η συσκευή έχει πυξίδα */
      for (let i = 0; i < 15 && src !== "compass"; i++) await new Promise(r => setTimeout(r, 100));
      return src === "compass";
    }
    function stop() { on = false; cb = null; val = null; src = null;
      window.removeEventListener("deviceorientationabsolute", onOri); window.removeEventListener("deviceorientation", onOri); }
    /* εφεδρεία: κατεύθυνση από το GPS όταν ο χρήστης περπατά */
    function fromGps(coords) { if (src !== "compass" && on && coords.heading != null && !isNaN(coords.heading) && coords.speed > 0.6) { src = "gps"; push(coords.heading); } }
    return { start, stop, fromGps, get value() { return val; }, get active() { return on; }, get hasCompass() { return src === "compass"; } };
  })();

  /* ---------- σύνδεσμοι προς τις εφαρμογές χαρτών του κινητού ---------- */
  const ua = navigator.userAgent || "";
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  function mapLinks(p) {
    const ll = `${p.lat},${p.lng}`, nm = encodeURIComponent(f(p, "name"));
    const google = `https://www.google.com/maps/dir/?api=1&destination=${ll}&travelmode=walking`;
    const apple = `https://maps.apple.com/?daddr=${ll}&q=${nm}&dirflg=w`;
    return {
      google, apple, waze: `https://waze.com/ul?ll=${ll}&navigate=yes`,
      native: isIOS ? apple : isAndroid ? `geo:${ll}?q=${ll}(${nm})` : google,
      nativeLabel: isIOS ? t("appleMaps") : isAndroid ? t("phoneMaps") : "Google Maps",
      nativeIsGoogle: !isIOS && !isAndroid
    };
  }

  return { DEFAULTS, DATA_FILE, ARRIVE_M, CATS, get LANG() { return LANG; }, t, f, setLang, applyI18n, catLabel,
    $, esc, ls, toast, dist, bearing, compass, turn, fmt, norm, normalize, newId, loadPublic, makeMap, icon, meIcon, Heading, mapLinks, isIOS, isAndroid };
})();
