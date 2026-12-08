/* Χάρτης Πανεπιστημιούπολης – κοινός κώδικας χρήστη και διαχείρισης */
window.CM = (() => {
  /* Προεπιλογές – ο διαχειριστής τις αλλάζει από τη σελίδα διαχείρισης */
  const DEFAULTS = { name: "Χάρτης Πανεπιστημιούπολης", center: [40.6574, 22.8030], zoom: 17 };
  const DATA_FILE = "data.json";
  const ARRIVE_M = 20;

  const CATS = {
    building: { label: "Κτίριο", c: "#0f3d5e", i: "Κ" },
    lab:      { label: "Εργαστήριο", c: "#7a3fb0", i: "Ε" },
    hall:     { label: "Αμφιθέατρο / Αίθουσα", c: "#0a8a6a", i: "Α" },
    office:   { label: "Γραμματεία / Γραφείο", c: "#c0392b", i: "Γ" },
    library:  { label: "Βιβλιοθήκη", c: "#a0522d", i: "Β" },
    food:     { label: "Εστίαση", c: "#c27c0e", i: "Φ" },
    entrance: { label: "Είσοδος / Στάση", c: "#2e7d32", i: "↧" },
    parking:  { label: "Στάθμευση", c: "#5b6b78", i: "P" },
    other:    { label: "Άλλο", c: "#37474f", i: "•" }
  };

  const $ = s => document.querySelector(s);
  const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ls = {
    get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
    del(k) { try { localStorage.removeItem(k); } catch (e) {} }
  };
  let tt;
  const toast = (t, ms = 2600) => { const e = $("#toast"); if (!e) return; e.textContent = t; e.style.display = "block"; clearTimeout(tt); tt = setTimeout(() => e.style.display = "none", ms); };

  /* γεωμετρία */
  const rad = x => x * Math.PI / 180;
  const dist = (a, b) => { const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
    const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
    return 2 * 6371000 * Math.asin(Math.sqrt(h)); };
  const bearing = (a, b) => { const y = Math.sin(rad(b.lng - a.lng)) * Math.cos(rad(b.lat));
    const x = Math.cos(rad(a.lat)) * Math.sin(rad(b.lat)) - Math.sin(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.cos(rad(b.lng - a.lng));
    return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360; };
  const compass = d => ["Βόρεια", "Βορειοανατολικά", "Ανατολικά", "Νοτιοανατολικά", "Νότια", "Νοτιοδυτικά", "Δυτικά", "Βορειοδυτικά"][Math.round(d / 45) % 8];
  const fmt = m => m < 1000 ? Math.round(m) + " μ." : (m / 1000).toFixed(1).replace(".", ",") + " χλμ.";

  /* αναζήτηση χωρίς τόνους / κεφαλαία */
  const norm = s => String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ς/g, "σ");

  /* δεδομένα: { settings:{...}, places:[...] } – δέχεται και σκέτο πίνακα */
  function normalize(d) {
    const raw = Array.isArray(d) ? { places: d } : (d || {});
    const settings = { ...DEFAULTS, ...(raw.settings || {}) };
    const places = (raw.places || []).filter(p => p && isFinite(p.lat) && isFinite(p.lng) && p.name)
      .map(p => ({ ...p, id: String(p.id || newId(p.name)), cat: CATS[p.cat] ? p.cat : "other" }));
    return { settings, places };
  }
  function newId(name) {
    const gr = { α:"a",β:"v",γ:"g",δ:"d",ε:"e",ζ:"z",η:"i",θ:"th",ι:"i",κ:"k",λ:"l",μ:"m",ν:"n",ξ:"x",ο:"o",π:"p",ρ:"r",σ:"s",τ:"t",υ:"y",φ:"f",χ:"ch",ψ:"ps",ω:"o" };
    const base = norm(name).replace(/[α-ω]/g, c => gr[c] || "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 28) || "simeio";
    return base + "-" + Math.random().toString(36).slice(2, 5);
  }
  async function loadPublic() {
    try {
      const r = await fetch(DATA_FILE + "?t=" + Date.now(), { cache: "no-store" });
      if (!r.ok) throw new Error(r.status);
      return normalize(await r.json());
    } catch (e) { return normalize({ places: [] }); }
  }

  /* χάρτης */
  function makeMap(settings) {
    const map = L.map("map", { zoomControl: false, tap: true }).setView(settings.center, settings.zoom);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 20, maxNativeZoom: 19, attribution: "© OpenStreetMap" }).addTo(map);
    L.control.zoom({ position: "topright" }).addTo(map);
    return map;
  }
  const icon = (p, sel) => { const c = CATS[p.cat] || CATS.other;
    return L.divIcon({ className: "", iconSize: [30, 30], iconAnchor: [15, 30],
      html: `<div class="pin${sel ? " sel" : ""}" style="background:${c.c}"><i>${c.i}</i></div>` }); };
  const meIcon = () => L.divIcon({ className: "", html: '<div class="me"></div>', iconSize: [18, 18] });

  /* σύνδεσμοι προς τις εφαρμογές χαρτών του κινητού */
  const ua = navigator.userAgent || "";
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  const isAndroid = /Android/i.test(ua);
  function mapLinks(p) {
    const ll = `${p.lat},${p.lng}`, nm = encodeURIComponent(p.name);
    return {
      google: `https://www.google.com/maps/dir/?api=1&destination=${ll}&travelmode=walking`,
      apple: `https://maps.apple.com/?daddr=${ll}&q=${nm}&dirflg=w`,
      waze: `https://waze.com/ul?ll=${ll}&navigate=yes`,
      // Android: geo: ανοίγει τον επιλογέα εφαρμογών χαρτών του κινητού
      native: isIOS ? `https://maps.apple.com/?daddr=${ll}&q=${nm}&dirflg=w`
            : isAndroid ? `geo:${ll}?q=${ll}(${nm})`
            : `https://www.google.com/maps/dir/?api=1&destination=${ll}&travelmode=walking`,
      nativeLabel: isIOS ? "Apple Χάρτες" : isAndroid ? "Χάρτες του κινητού" : "Google Maps"
    };
  }

  return { DEFAULTS, DATA_FILE, ARRIVE_M, CATS, $, esc, ls, toast, dist, bearing, compass, fmt, norm, normalize, newId, loadPublic, makeMap, icon, meIcon, mapLinks, isIOS, isAndroid };
})();
