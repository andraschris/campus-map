/* Χάρτης Πανεπιστημιούπολης – κοινός κώδικας χρήστη και διαχείρισης */
window.CM = (() => {
  const DEFAULTS = { name: "Χάρτης Πανεπιστημιούπολης", name_en: "Campus Map", center: [40.6574, 22.8030], zoom: 17 };
  const DATA_FILE = "data.json";
  const ARRIVE_M = 6;      // «Φτάσατε» όταν απέχετε έως 6 μέτρα
  const NEAR_M = 15;       // «Πολύ κοντά» έως 15 μέτρα (ή όσο η ακρίβεια του GPS)
  const MAX_ZOOM = 21;

  /* ---------- γλώσσα ---------- */
  const qs = new URLSearchParams(location.search);
  let LANG = qs.get("lang") || lsGet("campusmap.lang") || ((navigator.language || "el").toLowerCase().startsWith("el") ? "el" : "en");
  if (LANG !== "en") LANG = "el";
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }

  const T = {
    el: {
      search: "Αναζήτηση: κτίριο, εργαστήριο, αίθουσα…", near: "Κοντά μου", all: "Όλα", loading: "Φόρτωση σημείων…",
      of: "από", points: "σημεία", byDist: "κατά απόσταση", none: "Δεν βρέθηκε κάτι. Δοκιμάστε άλλη λέξη ή «Όλα».",
      empty: "Δεν έχουν καταχωριστεί ακόμη σημεία.", back: "Πίσω σε όλα τα σημεία", locating: "Εντοπισμός της θέσης σας…",
      arrived: "Φτάσατε!", nearHere: "Είστε πολύ κοντά", lookAround: "Κοιτάξτε γύρω σας", walk: "με τα πόδια", approx: "περίπου",
      hours: "Ωράριο", accessible: "Προσβάσιμο σε άτομα με αναπηρία", gps: "Ακρίβεια GPS",
      go: "Οδήγησέ με εδώ", stop: "Τέλος πλοήγησης", openIn: "Άνοιγμα σε", phoneMaps: "Χάρτες του κινητού", appleMaps: "Apple Χάρτες",
      share: "Κοινοποίηση συνδέσμου", copied: "Ο σύνδεσμος αντιγράφηκε", noGeo: "Η συσκευή δεν υποστηρίζει εντοπισμό θέσης",
      geoDenied: "Επιτρέψτε την πρόσβαση στην τοποθεσία από τις ρυθμίσεις του browser", geoFail: "Δεν βρέθηκε η θέση σας. Δοκιμάστε σε ανοιχτό χώρο.",
      sorted: "Τα σημεία ταξινομούνται κατά απόσταση από εσάς", photoTitle: "Αυτό θα δείτε όταν φτάσετε", photoHere: "Αυτό πρέπει να βλέπετε μπροστά σας",
      follow: "Ο χάρτης γυρίζει με την κατεύθυνσή σας", noCompass: "Δεν υπάρχει πυξίδα – η κατεύθυνση θα βγαίνει όσο περπατάτε",
      ahead: "Ευθεία μπροστά", slRight: "Λίγο δεξιά", right: "Δεξιά", behind: "Πίσω σας – γυρίστε", left: "Αριστερά", slLeft: "Λίγο αριστερά",
      dirs: ["Βόρεια", "Βορειοανατολικά", "Ανατολικά", "Νοτιοανατολικά", "Νότια", "Νοτιοδυτικά", "Δυτικά", "Βορειοδυτικά"],
      m: "μ.", km: "χλμ.", sheet: "Σύρετε για μεγάλωμα / μίκρεμα", compassBtn: "Περιστροφή χάρτη με την κατεύθυνσή μου", lang: "EN",
      voiceOn: "🔊 Φωνή", voiceOff: "🔇 Φωνή", mic: "Φωνητική αναζήτηση", listening: "Μιλήστε τώρα…", micFail: "Η φωνητική αναζήτηση δεν είναι διαθέσιμη",
      layerMap: "Χάρτης", layerSat: "Δορυφόρος",
      sayStart: "Πλοήγηση προς {n}. Απόσταση {d}.", sayDist: "{d}. {t}.", sayTurn: "{t}.", sayNear: "Είστε πολύ κοντά. Κοιτάξτε γύρω σας.",
      sayArrived: "Φτάσατε. {n}.", meters: "μέτρα", sayDir: "Κατεύθυνση {t}.",
      openNow: "Ανοιχτό τώρα", closesAt: "κλείνει {t}", closesIn: "κλείνει σε {m}′", closedNow: "Κλειστό", opensAt: "ανοίγει {w} {t}", tomorrow: "αύριο",
      hoursTitle: "🕘 Ωράριο λειτουργίας", closedDay: "Κλειστό", openChip: "🟢 Ανοιχτά τώρα",
      daysShort: ["Κυρ", "Δευ", "Τρί", "Τετ", "Πέμ", "Παρ", "Σάβ"],
      my: "🎓 Τα μαθήματά μου", myEmpty: "Επιλέξτε τα μαθήματα που παρακολουθείτε για να βλέπετε κάθε μέρα πού και πότε είναι.", myPick: "✎ Επιλογή μαθημάτων",
      myDone: "Τέλος", myToday: "Σήμερα", myNoToday: "Δεν έχετε μάθημα σήμερα.", myWeek: "Όλη η εβδομάδα", myNowL: "τώρα", myIn: "σε {m}′", myFinished: "ολοκληρώθηκε",
      myIcs: "📅 Προσθήκη στο ημερολόγιο", mySearch: "Αναζήτηση μαθήματος ή καθηγητή…", mySel: "{n} επιλεγμένα", notOnMap: "εκτός χάρτη", roomL: "Αίθουσα",
      myHint: "Η επιλογή σας αποθηκεύεται μόνο σε αυτή τη συσκευή.", labPick: "Εργαστήριο: επιλέξτε το τμήμα σας", allSessions: "όλες οι ώρες", myNextL: "Επόμενο μάθημα",
      icsDone: "Ανοίξτε το αρχείο για να μπουν τα μαθήματα στο ημερολόγιό σας", offline: "Χωρίς σύνδεση – εμφανίζονται τα αποθηκευμένα δεδομένα",
      install: "📲 Εγκατάσταση εφαρμογής", installIos: "Για εγκατάσταση: πατήστε Κοινοποίηση ⬆︎ και «Προσθήκη στην οθόνη Αφετηρίας».", later: "Όχι τώρα",
      matChip: "📎 Υλικό", matTitle: "📎 Όλο το υλικό", tabAll: "Όλα", tabPdf: "📄 PDF", tabLink: "🔗 Σύνδεσμοι", tabYt: "▶ Βίντεο",
      matSearch: "Αναζήτηση τίτλου ή σημείου…", matNone: "Δεν βρέθηκε υλικό.", matN: "{n} στοιχεία", openRes: "Άνοιγμα", placeOf: "Σημείο",
      ytChannel: "Το κανάλι μας στο YouTube", fbOpen: "⭐ Αξιολογήστε την εφαρμογή", fbTitle: "Πώς σας φαίνεται η εφαρμογή;", fbStars: "Βαθμολογία", fbStar: ["", "1 αστέρι – Κακή", "2 αστέρια – Μέτρια", "3 αστέρια – Καλή", "4 αστέρια – Πολύ καλή", "5 αστέρια – Εξαιρετική"],
      fbComment: "Σχόλιο (προαιρετικό)", fbPh: "Τι σας άρεσε, τι λείπει, τι να βελτιώσουμε…", fbPrivacy: "Η αξιολόγηση είναι ανώνυμη. Μη γράφετε προσωπικά στοιχεία.",
      fbSend: "Αποστολή", fbCancel: "Άκυρο", fbThanks: "Ευχαριστούμε για την αξιολόγηση!", fbFail: "Η αποστολή απέτυχε. Δοκιμάστε ξανά όταν έχετε σύνδεση.", fbPick: "Επιλέξτε αστέρια",
      fbAsk: "Σας βοήθησε η εφαρμογή;", fbOff: "Η αξιολόγηση δεν είναι διαθέσιμη ακόμη.",
      destIs: "Ο προορισμός είναι", arrivedBldg: "Φτάσατε στο κτίριο", goFloor: "Ο προορισμός είναι {f}",
      sayWhere: "Ο προορισμός βρίσκεται: {w}.", sayNearFloor: "Είστε πολύ κοντά. Ο προορισμός βρίσκεται: {w}.", sayArrivedBldg: "Φτάσατε στο κτίριο. Ο προορισμός, {n}, είναι {f}.",
      voiceGuide: "Φωνητική καθοδήγηση", on: "Ναι", off: "Όχι", qr: "Εμφάνιση QR code", qrHint: "Σκανάρετε με την κάμερα του κινητού για να ανοίξει αυτό το σημείο",
      download: "Λήψη εικόνας", print: "Εκτύπωση", close: "Κλείσιμο", a11y: "Προσβασιμότητα", bigText: "Μεγάλα γράμματα", contrast: "Υψηλή αντίθεση",
      onlyAcc: "Μόνο προσβάσιμα σημεία", vibrate: "Δόνηση κατά την άφιξη", readAloud: "🔈 Ανάγνωση", stopRead: "⏹ Διακοπή ανάγνωσης",
      accEntrance: "Προσβάσιμη είσοδος (ράμπα ή ισόπεδη)", accLift: "Ανελκυστήρας", accWc: "WC για ΑμεΑ", accTitle: "Προσβασιμότητα",
      a11yNote: "Οι ρυθμίσεις αποθηκεύονται σε αυτή τη συσκευή.", category: "Κατηγορία", description: "Περιγραφή", noVoice: "Η συσκευή δεν υποστηρίζει εκφώνηση",
      recStart: "⏺ Καταγραφή της διαδρομής μου", recOn: "Καταγραφή διαδρομής", recStop: "■ Τέλος και αποθήκευση", recCancel: "✕ Ακύρωση",
      recHint: "Ξεκινήστε από δημόσιο σημείο (στάση, πύλη, πάρκινγκ) – όχι από το σπίτι σας.", recShort: "Η διαδρομή είναι πολύ μικρή για αποθήκευση (τουλάχιστον 20 μ.)",
      recTitle: "Αποθήκευση διαδρομής", recFrom: "Από πού ξεκινήσατε;", recFromPh: "π.χ. Στάση λεωφορείου, Κεντρική πύλη, Πάρκινγκ Α",
      recConsent: "Συμφωνώ να δημοσιευτεί η διαδρομή, χωρίς προσωπικά στοιχεία, για να βοηθήσει άλλους.", recSend: "Αποστολή", recLater: "Αργότερα",
      recSent: "Ευχαριστούμε! Η διαδρομή θα εμφανιστεί μόλις εγκριθεί.", recFail: "Η αποστολή απέτυχε. Η διαδρομή κρατήθηκε στη συσκευή – δοκιμάστε ξανά.",
      recNoServer: "Η αποθήκευση διαδρομών δεν έχει ενεργοποιηθεί ακόμη.", recDraft: "📤 Αποστολή αποθηκευμένης διαδρομής", recArrived: "Φτάσατε! Αποθηκεύστε τη διαδρομή σας για να βοηθήσετε άλλους.",
      routes: "🧭 Διαδρομές άλλων χρηστών", routesNone: "Δεν υπάρχουν ακόμη εγκεκριμένες διαδρομές για αυτό το σημείο.", routesLoading: "Φόρτωση διαδρομών…",
      startAway: "Η αφετηρία απέχει {d} από εσάς", routeLen: "{d} · περίπου {m}′", followRoute: "Ακολούθησε αυτή τη διαδρομή",
      backCard: "Πίσω στο σημείο", sortedNear: "Πρώτα οι διαδρομές με αφετηρία πιο κοντά σας", sortedNew: "Πρώτα οι πιο πρόσφατες (η θέση σας δεν είναι διαθέσιμη)",
      routesFail: "Οι διαδρομές δεν φορτώθηκαν. Ελέγξτε τη σύνδεση.", pointsN: "σημεία",
      sched: "📅 Πρόγραμμα αίθουσας", schedN: "{n} μαθήματα την εβδομάδα", nowBusy: "Τώρα", freeNow: "Ελεύθερη τώρα", nextAt: "επόμενο {t}", freeRest: "Ελεύθερη για την υπόλοιπη ημέρα", today: "σήμερα", semShort: "εξάμ.",
      days: ["Κυριακή", "Δευτέρα", "Τρίτη", "Τετάρτη", "Πέμπτη", "Παρασκευή", "Σάββατο"],
      photos: "Φωτογραφίες", files: "📎 Σχετικά αρχεία", openYt: "Άνοιγμα στο YouTube", pdf: "PDF", link: "Σύνδεσμος", playVideo: "Αναπαραγωγή βίντεο", photoN: "Φωτογραφία {n} από {t}"
    },
    en: {
      search: "Search: building, lab, room…", near: "Near me", all: "All", loading: "Loading places…",
      of: "of", points: "places", byDist: "by distance", none: "Nothing found. Try another word or “All”.",
      empty: "No places have been added yet.", back: "Back to all places", locating: "Finding your location…",
      arrived: "You have arrived!", nearHere: "You are very close", lookAround: "Look around you", walk: "walk", approx: "about",
      hours: "Hours", accessible: "Wheelchair accessible", gps: "GPS accuracy",
      go: "Take me there", stop: "End navigation", openIn: "Open in", phoneMaps: "phone maps", appleMaps: "Apple Maps",
      share: "Share link", copied: "Link copied", noGeo: "This device cannot provide a location",
      geoDenied: "Please allow location access in your browser settings", geoFail: "Your location was not found. Try in an open area.",
      sorted: "Places are sorted by distance from you", photoTitle: "What you will see when you arrive", photoHere: "This is what you should see in front of you",
      follow: "The map turns with your direction", noCompass: "No compass – direction will update as you walk",
      ahead: "Straight ahead", slRight: "Slightly right", right: "Turn right", behind: "Behind you – turn around", left: "Turn left", slLeft: "Slightly left",
      dirs: ["North", "Northeast", "East", "Southeast", "South", "Southwest", "West", "Northwest"],
      m: "m", km: "km", sheet: "Drag to expand / collapse", compassBtn: "Rotate map with my heading", lang: "ΕΛ",
      voiceOn: "🔊 Voice", voiceOff: "🔇 Voice", mic: "Voice search", listening: "Speak now…", micFail: "Voice search is not available",
      layerMap: "Map", layerSat: "Satellite",
      sayStart: "Navigating to {n}. Distance {d}.", sayDist: "{d}. {t}.", sayTurn: "{t}.", sayNear: "You are very close. Look around you.",
      sayArrived: "You have arrived. {n}.", meters: "meters", sayDir: "Head {t}.",
      openNow: "Open now", closesAt: "closes {t}", closesIn: "closes in {m} min", closedNow: "Closed", opensAt: "opens {w} {t}", tomorrow: "tomorrow",
      hoursTitle: "🕘 Opening hours", closedDay: "Closed", openChip: "🟢 Open now",
      daysShort: ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
      my: "🎓 My classes", myEmpty: "Choose the classes you attend to see every day where and when they are.", myPick: "✎ Choose classes",
      myDone: "Done", myToday: "Today", myNoToday: "No classes today.", myWeek: "Whole week", myNowL: "now", myIn: "in {m} min", myFinished: "finished",
      myIcs: "📅 Add to calendar", mySearch: "Search class or teacher…", mySel: "{n} selected", notOnMap: "not on map", roomL: "Room",
      myHint: "Your choice is saved only on this device.", labPick: "Lab: choose your group", allSessions: "all sessions", myNextL: "Next class",
      icsDone: "Open the file to add the classes to your calendar", offline: "Offline – showing saved data",
      install: "📲 Install app", installIos: "To install: tap Share ⬆︎ and “Add to Home Screen”.", later: "Not now",
      matChip: "📎 Materials", matTitle: "📎 All materials", tabAll: "All", tabPdf: "📄 PDF", tabLink: "🔗 Links", tabYt: "▶ Videos",
      matSearch: "Search title or place…", matNone: "No materials found.", matN: "{n} items", openRes: "Open", placeOf: "Place",
      ytChannel: "Our YouTube channel", fbOpen: "⭐ Rate the app", fbTitle: "How do you like the app?", fbStars: "Rating", fbStar: ["", "1 star – Poor", "2 stars – Fair", "3 stars – Good", "4 stars – Very good", "5 stars – Excellent"],
      fbComment: "Comment (optional)", fbPh: "What you liked, what is missing, what to improve…", fbPrivacy: "Feedback is anonymous. Please do not include personal data.",
      fbSend: "Send", fbCancel: "Cancel", fbThanks: "Thank you for your feedback!", fbFail: "Sending failed. Please try again when online.", fbPick: "Choose stars",
      fbAsk: "Did the app help you?", fbOff: "Rating is not available yet.",
      destIs: "Destination", arrivedBldg: "You have reached the building", goFloor: "The destination is {f}",
      sayWhere: "The destination is at: {w}.", sayNearFloor: "You are very close. The destination is at: {w}.", sayArrivedBldg: "You have reached the building. {n} is {f}.",
      voiceGuide: "Voice guidance", on: "On", off: "Off", qr: "Show QR code", qrHint: "Scan with a phone camera to open this place",
      download: "Download image", print: "Print", close: "Close", a11y: "Accessibility", bigText: "Large text", contrast: "High contrast",
      onlyAcc: "Accessible places only", vibrate: "Vibrate on arrival", readAloud: "🔈 Read aloud", stopRead: "⏹ Stop reading",
      accEntrance: "Step-free entrance (ramp or level)", accLift: "Elevator", accWc: "Accessible toilet", accTitle: "Accessibility",
      a11yNote: "Settings are saved on this device.", category: "Category", description: "Description", noVoice: "This device cannot read text aloud",
      recStart: "⏺ Record my route", recOn: "Recording route", recStop: "■ Finish and save", recCancel: "✕ Discard",
      recHint: "Start from a public place (bus stop, gate, car park) – not from your home.", recShort: "The route is too short to save (at least 20 m)",
      recTitle: "Save route", recFrom: "Where did you start from?", recFromPh: "e.g. Bus stop, Main gate, Car park A",
      recConsent: "I agree that this route is published, without personal data, to help others.", recSend: "Send", recLater: "Later",
      recSent: "Thank you! The route will appear once approved.", recFail: "Sending failed. The route was kept on this device – please try again.",
      recNoServer: "Route sharing has not been enabled yet.", recDraft: "📤 Send saved route", recArrived: "You have arrived! Save your route to help others.",
      routes: "🧭 Routes by other users", routesNone: "No approved routes for this place yet.", routesLoading: "Loading routes…",
      startAway: "Start is {d} from you", routeLen: "{d} · about {m}′", followRoute: "Follow this route",
      backCard: "Back to place", sortedNear: "Routes starting nearest to you first", sortedNew: "Newest first (your location is not available)",
      routesFail: "Routes could not be loaded. Check your connection.", pointsN: "points",
      sched: "📅 Room timetable", schedN: "{n} classes per week", nowBusy: "Now", freeNow: "Free now", nextAt: "next at {t}", freeRest: "Free for the rest of the day", today: "today", semShort: "sem.",
      days: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      photos: "Photos", files: "📎 Related files", openYt: "Open in YouTube", pdf: "PDF", link: "Link", playVideo: "Play video", photoN: "Photo {n} of {t}"
    }
  };
  const t = k => T[LANG][k] ?? T.el[k] ?? k;
  const tf = (k, o) => t(k).replace(/\{(\w)\}/g, (_, x) => o[x] ?? "");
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
    admin:    { label: "Διοίκηση", en: "Administration", c: "#283593", i: "Δ" },
    library:  { label: "Βιβλιοθήκη", en: "Library", c: "#a0522d", i: "Β" },
    food:     { label: "Εστίαση", en: "Food & drink", c: "#c27c0e", i: "Φ" },
    entrance: { label: "Είσοδος / Στάση", en: "Entrance / Bus stop", c: "#2e7d32", i: "↧" },
    wc:       { label: "WC", en: "Toilets (WC)", c: "#00838f", i: "WC" },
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

  /* ---------- εξομάλυνση GPS: σταθμισμένος μέσος όρος των πιο πρόσφατων μετρήσεων ---------- */
  function Smoother(windowMs = 8000, max = 8) {
    let buf = [];
    return {
      add(c) {
        const now = Date.now(), acc = Math.max(c.accuracy || 30, 2);
        buf.push({ lat: c.latitude, lng: c.longitude, acc, t: now });
        buf = buf.filter(x => now - x.t < windowMs).slice(-max);
        const last = buf[buf.length - 1];
        /* αν ο χρήστης κινήθηκε πολύ, κρατώ μόνο τη νέα μέτρηση */
        buf = buf.filter(x => dist(x, last) < Math.max(3, last.acc));
        const best = Math.min(...buf.map(x => x.acc));
        const use = buf.filter(x => x.acc <= best * 2.5);
        let sw = 0, la = 0, ln = 0;
        for (const x of use) { const w = 1 / (x.acc * x.acc) * (1 + (x.t - now + windowMs) / windowMs); sw += w; la += x.lat * w; ln += x.lng * w; }
        return { lat: la / sw, lng: ln / sw, acc: Math.round(best), samples: use.length };
      },
      reset() { buf = []; }
    };
  }

  /* ---------- δεδομένα ---------- */
  function normalize(d) {
    const raw = Array.isArray(d) ? { places: d } : (d || {});
    const settings = { ...DEFAULTS, ...(raw.settings || {}) };
    const places = (raw.places || []).filter(p => p && isFinite(p.lat) && isFinite(p.lng) && p.name)
      .map(p => ({ ...p, id: String(p.id || newId(p.name)), cat: CATS[p.cat] ? p.cat : "other" }));
    return { settings, places, extra: Array.isArray(raw.extra) ? raw.extra : [] };   // extra: μαθήματα σε αίθουσες εκτός χάρτη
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

  /* ---------- χάρτης ---------- */
  /* ---------- υπόβαθρα χάρτη ---------- */
  const BASEMAPS = {
    street: { el: "Οδικός", en: "Street", ico: "🗺️",
      layers: () => [L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: MAX_ZOOM, maxNativeZoom: 19, crossOrigin: true, attribution: "© OpenStreetMap" })] },
    sat: { el: "Δορυφορικός", en: "Satellite", ico: "🛰️",
      layers: () => [L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: MAX_ZOOM, maxNativeZoom: 19, crossOrigin: true, attribution: "Imagery © Esri, Maxar" })] },
    hybrid: { el: "Υβριδικός (δορυφόρος + ονόματα)", en: "Hybrid (satellite + labels)", ico: "🏙️",
      layers: () => [L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", { maxZoom: MAX_ZOOM, maxNativeZoom: 19, crossOrigin: true, attribution: "Imagery © Esri, Maxar" }),
                     L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}", { maxZoom: MAX_ZOOM, maxNativeZoom: 19, crossOrigin: true }),
                     L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}", { maxZoom: MAX_ZOOM, maxNativeZoom: 19, crossOrigin: true })] },
    topo: { el: "Τοπογραφικός", en: "Topographic", ico: "⛰️",
      layers: () => [L.tileLayer("https://{s}.tile.opentopomap.org/{z}/{x}/{y}.png", { subdomains: "abc", maxZoom: MAX_ZOOM, maxNativeZoom: 17, attribution: "© OpenStreetMap © OpenTopoMap" })] }
  };
  function makeMap(settings) {
    const map = L.map("map", { zoomControl: false, maxZoom: MAX_ZOOM, rotate: true, bearing: 0, touchRotate: false, shiftKeyRotate: false, rotateControl: false })
      .setView(settings.center, settings.zoom);
    L.control.zoom({ position: "topright" }).addTo(map);
    let current = [], key = null;
    map.setBase = k => {
      if (!BASEMAPS[k]) k = "street";
      current.forEach(l => map.removeLayer(l));
      current = BASEMAPS[k].layers(); current.forEach(l => l.addTo(map).bringToBack());
      key = k; try { localStorage.setItem("campusmap.base", JSON.stringify(k)); } catch (e) {}
      document.documentElement.classList.toggle("base-dark", k === "sat" || k === "hybrid");
    };
    map.getBase = () => key;
    map.setBase(lsGet("campusmap.base") || "street");
    layerPicker(map);
    return map;
  }
  /* κουμπί επιλογής προβολής – μεγάλο και εμφανές, για κινητά και υπολογιστές */
  function layerPicker(map) {
    const btn = document.createElement("button");
    btn.className = "fab layerfab"; btn.type = "button"; btn.innerHTML = '<span aria-hidden="true">🗺️</span>';
    const lbl = LANG === "en" ? "Map view" : "Προβολή χάρτη"; btn.title = lbl; btn.setAttribute("aria-label", lbl); btn.setAttribute("aria-haspopup", "dialog");
    const dlg = document.createElement("dialog"); dlg.className = "layerdlg"; dlg.setAttribute("aria-label", lbl);
    const draw = () => { dlg.innerHTML = `<h2>${lbl}</h2><div class="layergrid">` + Object.entries(BASEMAPS).map(([k, b]) =>
        `<button type="button" class="layeropt${map.getBase() === k ? " on" : ""}" data-k="${k}" aria-pressed="${map.getBase() === k}"><span class="li" aria-hidden="true">${b.ico}</span>${LANG === "en" ? b.en : b.el}</button>`).join("") +
        `</div><div class="btns"><button type="button" class="btn wide" data-close>${LANG === "en" ? "Close" : "Κλείσιμο"}</button></div>`; };
    btn.addEventListener("click", () => { draw(); dlg.showModal(); });
    dlg.addEventListener("click", e => {
      if (e.target === dlg || e.target.closest("[data-close]")) return dlg.close();
      const o = e.target.closest(".layeropt"); if (!o) return;
      map.setBase(o.dataset.k); dlg.close();
    });
    document.body.appendChild(btn); document.body.appendChild(dlg);
  }
  /* μέγεθος πινέζας ανάλογα με το zoom – η μύτη της είναι ακριβώς στο σημείο */
  const pinSize = z => z <= 16 ? 16 : z === 17 ? 20 : z === 18 ? 24 : z === 19 ? 28 : 32;
  const icon = (p, sel, z = 18) => { const c = CATS[p.cat] || CATS.other, s = pinSize(z) + (sel ? 6 : 0);
    const top = -(s / 2 + s * 0.71);
    return L.divIcon({ className: "pinicon", iconSize: [0, 0], iconAnchor: [0, 0],
      html: `<div class="pin${sel ? " sel" : ""}" style="background:${c.c};width:${s}px;height:${s}px;left:${-s / 2}px;top:${top}px"><i style="font-size:${Math.round(s * (c.i.length > 1 ? .3 : .42))}px">${c.i}</i></div><div class="tip"></div>` }); };
  const tipOffset = (z, sel) => [0, -Math.round((pinSize(z) + (sel ? 6 : 0)) * 1.25)];
  const meIcon = () => L.divIcon({ className: "", html: '<div class="mewrap"><div class="cone"></div><div class="me"></div></div>', iconSize: [60, 60], iconAnchor: [30, 30] });

  /* ---------- πυξίδα ---------- */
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
    async function start(fn) {
      cb = fn; if (on) return src === "compass";
      try { if (typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function") await DeviceOrientationEvent.requestPermission(); } catch (e) {}
      on = true;
      window.addEventListener("deviceorientationabsolute", onOri);
      window.addEventListener("deviceorientation", onOri);
      for (let i = 0; i < 15 && src !== "compass"; i++) await new Promise(r => setTimeout(r, 100));
      return src === "compass";
    }
    function stop() { on = false; cb = null; val = null; src = null;
      window.removeEventListener("deviceorientationabsolute", onOri); window.removeEventListener("deviceorientation", onOri); }
    function fromGps(coords) { if (src !== "compass" && on && coords.heading != null && !isNaN(coords.heading) && coords.speed > 0.6) { src = "gps"; push(coords.heading); } }
    return { start, stop, fromGps, get value() { return val; }, get active() { return on; } };
  })();

  /* ---------- φωνή ---------- */
  const Voice = (() => {
    const app = window.CampusApp;     // μέσα στην εφαρμογή Android: φωνή από τη μηχανή ομιλίας του κινητού
    const ok = !!app || ("speechSynthesis" in window && typeof SpeechSynthesisUtterance !== "undefined");
    let enabled = lsGet("campusmap.voice") === true, voice = null;   // προαιρετική: κλειστή αρχικά
    function pick() {
      if (!ok) return; const want = LANG === "el" ? "el" : "en";
      const vs = speechSynthesis.getVoices().filter(v => v.lang && v.lang.toLowerCase().startsWith(want));
      voice = vs.find(v => /premium|enhanced|natural|google/i.test(v.name)) || vs.find(v => v.localService) || vs[0] || null;
    }
    if (ok && !app) { pick(); speechSynthesis.onvoiceschanged = pick; }
    function say(text, urgent, force) {
      if (!ok || (!enabled && !force) || !text) return;
      if (app) { try { app.speak(text, LANG === "el" ? "el-GR" : "en-US", !!urgent); } catch (e) {} return; }
      if (urgent) try { speechSynthesis.cancel(); } catch (e) {}
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.lang = LANG === "el" ? "el-GR" : "en-US"; if (voice) u.voice = voice; u.rate = 1; u.pitch = 1;
        speechSynthesis.speak(u);
      } catch (e) {}
    }
    /* στο iPhone η πρώτη εκφώνηση πρέπει να γίνει μέσα σε πάτημα κουμπιού */
    function stop() { try { if (app) app.stopSpeaking(); else if (ok) speechSynthesis.cancel(); } catch (e) {} }
    function unlock() { if (!ok || app) return; try { const u = new SpeechSynthesisUtterance(" "); u.volume = 0; speechSynthesis.speak(u); } catch (e) {} }
    function setEnabled(v) { enabled = v; try { localStorage.setItem("campusmap.voice", JSON.stringify(v)); } catch (e) {} if (!v) stop(); }
    return { say, stop, unlock, setEnabled, get enabled() { return enabled; }, get supported() { return ok; } };
  })();

  /* ---------- η οθόνη μένει αναμμένη όσο διαρκεί η πλοήγηση ---------- */
  const Wake = (() => {
    let lock = null, want = false;
    const app = window.CampusApp;
    async function on() { want = true; if (app) { try { app.keepScreenOn(true); } catch (e) {} return; } try { if ("wakeLock" in navigator && !lock) { lock = await navigator.wakeLock.request("screen"); lock.addEventListener("release", () => lock = null); } } catch (e) {} }
    async function off() { want = false; if (app) { try { app.keepScreenOn(false); } catch (e) {} return; } try { if (lock) await lock.release(); } catch (e) {} lock = null; }
    document.addEventListener("visibilitychange", () => { if (want && document.visibilityState === "visible") on(); });
    return { on, off };
  })();

  /* ---------- διαδρομές χρηστών (Supabase, μόνο με το δημόσιο publishable κλειδί) ---------- */
  function pathLength(pts) { let d = 0; for (let i = 1; i < pts.length; i++) d += dist({ lat: pts[i - 1][0], lng: pts[i - 1][1] }, { lat: pts[i][0], lng: pts[i][1] }); return d; }
  /* απλοποίηση γραμμής (Douglas–Peucker) σε μέτρα */
  function simplify(pts, tol = 1.5) {
    if (pts.length < 3) return pts.slice();
    const k = 111320, c = Math.cos(rad(pts[0][0])), xy = pts.map(p => [p[1] * k * c, p[0] * k]);
    const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
    const st = [[0, pts.length - 1]];
    while (st.length) {
      const [a, b] = st.pop(); let md = 0, mi = -1;
      const [x1, y1] = xy[a], [x2, y2] = xy[b], dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy || 1e-9;
      for (let i = a + 1; i < b; i++) { const tt = Math.max(0, Math.min(1, ((xy[i][0] - x1) * dx + (xy[i][1] - y1) * dy) / L2));
        const d = Math.hypot(xy[i][0] - x1 - tt * dx, xy[i][1] - y1 - tt * dy); if (d > md) { md = d; mi = i; } }
      if (md > tol) { keep[mi] = 1; st.push([a, mi], [mi, b]); }
    }
    return pts.filter((_, i) => keep[i]);
  }
  function routesApi(settings) {
    const url = (settings.routesUrl || "").replace(/\/+$/, ""), key = settings.routesKey;
    if (!url || !key) return null;
    const H = { apikey: key, "Content-Type": "application/json" };
    return {
      async list(placeId) {
        const r = await fetch(`${url}/rest/v1/routes?select=id,start_label,start_lat,start_lng,points,distance_m,duration_s,created_at&status=eq.approved&place_id=eq.${encodeURIComponent(placeId)}&order=created_at.desc&limit=300`, { headers: H });
        if (!r.ok) throw new Error("HTTP " + r.status); return r.json();
      },
      async submit(o) {
        const r = await fetch(`${url}/rest/v1/routes`, { method: "POST", headers: { ...H, Prefer: "return=minimal" }, body: JSON.stringify(o) });
        if (!r.ok) throw new Error("HTTP " + r.status + " " + (await r.text()).slice(0, 200));
      }
    };
  }

  /* ---------- ανώνυμα στατιστικά: σημείο + είδος + πηγή (χωρίς προσωπικά στοιχεία) ---------- */
  function statsApi(settings) {
    const url = (settings.routesUrl || "").replace(/\/+$/, ""), key = settings.routesKey;
    const isAdminDevice = !!lsGet("campusmap.admin.v1");      // οι δοκιμές του διαχειριστή δεν μετράνε
    if (!url || !key || isAdminDevice) return { track() {} };
    const once = k => { try { if (sessionStorage.getItem(k)) return false; sessionStorage.setItem(k, "1"); } catch (e) {} return true; };
    return {
      track(placeId, kind) {
        if (!placeId) return;
        if ((kind === "view" || kind === "link") && !once("cm." + kind + "." + placeId)) return;   // μία προβολή ανά σημείο ανά επίσκεψη
        try {
          fetch(`${url}/rest/v1/events`, { method: "POST", keepalive: true,
            headers: { apikey: key, "Content-Type": "application/json", Prefer: "return=minimal" },
            body: JSON.stringify({ place_id: placeId, kind, src: window.CampusApp ? "app" : "web" }) }).catch(() => {});
        } catch (e) {}
      }
    };
  }

  /* ---------- αξιολόγηση εφαρμογής (ανώνυμη) ---------- */
  async function sendFeedback(settings, rating, comment) {
    const url = (settings.routesUrl || "").replace(/\/+$/, ""), key = settings.routesKey;
    if (!url || !key) throw new Error("off");
    const r = await fetch(`${url}/rest/v1/feedback`, { method: "POST", headers: { apikey: key, "Content-Type": "application/json", Prefer: "return=minimal" },
      body: JSON.stringify({ rating, comment: comment || null, lang: LANG, src: window.CampusApp ? "app" : "web" }) });
    if (!r.ok) throw new Error("HTTP " + r.status);
  }

  /* ---------- ρυθμίσεις προσβασιμότητας (ανά συσκευή) ---------- */
  const A11y = (() => {
    const KEY = "campusmap.a11y";
    let st = { big: false, contrast: false, onlyAcc: false, vibrate: true, ...(lsGet(KEY) || {}) };
    if (window.matchMedia && matchMedia("(prefers-contrast: more)").matches && lsGet(KEY) === null) st.contrast = true;
    const apply = () => { const r = document.documentElement; r.classList.toggle("a-big", !!st.big); r.classList.toggle("a-contrast", !!st.contrast); };
    apply();
    return { get: k => st[k], set(k, v) { st[k] = v; try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) {} apply(); },
      buzz(p) { if (st.vibrate && navigator.vibrate) try { navigator.vibrate(p); } catch (e) {} } };
  })();

  /* ---------- QR code (βιβλιοθήκη qrcode-generator) ---------- */
  function qrMatrix(text) { const q = qrcode(0, "M"); q.addData(text); q.make(); const n = q.getModuleCount(); return { n, dark: (r, c) => q.isDark(r, c) }; }
  function qrSvg(text) { const m = qrMatrix(text), b = 4, N = m.n + b * 2; let d = "";
    for (let r = 0; r < m.n; r++) for (let c = 0; c < m.n; c++) if (m.dark(r, c)) d += `M${c + b} ${r + b}h1v1h-1z`;
    return `<svg viewBox="0 0 ${N} ${N}" role="img" shape-rendering="crispEdges"><rect width="${N}" height="${N}" fill="#fff"/><path d="${d}" fill="#0f3d5e"/></svg>`; }
  function qrPng(text, title, sub) {
    const m = qrMatrix(text), b = 4, sc = 16, N = (m.n + b * 2) * sc, extra = 150;
    const c = document.createElement("canvas"); c.width = N; c.height = N + extra; const g = c.getContext("2d");
    g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.fillStyle = "#0f3d5e";
    for (let r = 0; r < m.n; r++) for (let k = 0; k < m.n; k++) if (m.dark(r, k)) g.fillRect((k + b) * sc, (r + b) * sc, sc, sc);
    g.textAlign = "center"; g.font = "800 40px Manrope, system-ui, sans-serif";
    let tt = title; while (g.measureText(tt).width > N - 40 && tt.length > 4) tt = tt.slice(0, -2) + "…";
    g.fillText(tt, N / 2, N + 30); g.font = "500 24px Manrope, system-ui, sans-serif"; g.fillStyle = "#5b6b78";
    let ss = sub; while (g.measureText(ss).width > N - 40 && ss.length > 4) ss = ss.slice(0, -2) + "…";
    g.fillText(ss, N / 2, N + 80);
    return new Promise(res => c.toBlob(res, "image/png"));
  }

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

  /* ---------- σύρσιμο του κάτω πλαισίου (λειτουργεί και στο Safari) ---------- */
  /* το πλαίσιο στα αριστερά (μεγάλες οθόνες) κλείνει και ανοίγει σαν συρτάρι */
  function sheetDrawer(box) {
    const KEY = "campusmap.drawer";
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "drawerbtn"; btn.setAttribute("aria-controls", box.id);
    const set = closed => {
      box.classList.toggle("collapsed", closed); document.documentElement.classList.toggle("drawer-closed", closed);
      const lbl = closed ? (LANG === "en" ? "Show list" : "Εμφάνιση λίστας") : (LANG === "en" ? "Hide list" : "Απόκρυψη λίστας");
      btn.innerHTML = `<span aria-hidden="true">${closed ? "›" : "‹"}</span><span class="dl">${closed ? (LANG === "en" ? "List" : "Λίστα") : ""}</span>`;
      btn.title = lbl; btn.setAttribute("aria-label", lbl); btn.setAttribute("aria-expanded", String(!closed));
      try { localStorage.setItem(KEY, JSON.stringify(closed)); } catch (e) {}
    };
    btn.addEventListener("click", () => set(!box.classList.contains("collapsed")));
    document.body.appendChild(btn);
    set(lsGet(KEY) === true);
    return { open: () => set(false), close: () => set(true), get closed() { return box.classList.contains("collapsed"); } };
  }
  function sheetDrag(box, handle, onTap) {
    const snaps = () => { const H = window.innerHeight; return [120, Math.round(H * .42), Math.round(H * .78)]; };
    let y0 = 0, h0 = 0, moved = false, active = false, lastY = 0, lastT = 0, v = 0;
    handle.style.touchAction = "none";
    handle.addEventListener("pointerdown", e => {
      if (window.innerWidth >= 820) return;
      active = true; moved = false; y0 = lastY = e.clientY; lastT = performance.now(); h0 = box.getBoundingClientRect().height;
      box.style.transition = "none"; try { handle.setPointerCapture(e.pointerId); } catch (err) {}
    });
    handle.addEventListener("pointermove", e => {
      if (!active) return; const dy = e.clientY - y0; if (Math.abs(dy) > 4) moved = true;
      const now = performance.now(); v = (e.clientY - lastY) / Math.max(1, now - lastT); lastY = e.clientY; lastT = now;
      const s = snaps(); box.style.height = Math.max(80, Math.min(s[2] + 20, h0 - dy)) + "px"; box.classList.remove("small", "big");
    });
    const end = e => {
      if (!active) return; active = false; box.style.transition = "";
      if (!moved) { box.style.height = ""; onTap && onTap(); return; }
      const s = snaps(), h = box.getBoundingClientRect().height;
      let idx = s.reduce((bi, x, i) => Math.abs(x - h) < Math.abs(s[bi] - h) ? i : bi, 0);
      if (v > 0.6) { idx = 0; s.forEach((x, i) => { if (x < h) idx = i; }); }              // γρήγορο σύρσιμο κάτω
      if (v < -0.6) { idx = s.findIndex(x => x > h); if (idx < 0) idx = 2; }              // γρήγορο σύρσιμο πάνω
      box.style.height = ""; box.classList.toggle("small", idx === 0); box.classList.toggle("big", idx === 2);
    };
    handle.addEventListener("pointerup", end); handle.addEventListener("pointercancel", end);
  }

  return { DEFAULTS, DATA_FILE, ARRIVE_M, NEAR_M, MAX_ZOOM, CATS, get LANG() { return LANG; }, t, tf, f, setLang, applyI18n, catLabel,
    BASEMAPS, $, esc, ls, toast, dist, bearing, compass, turn, fmt, norm, Smoother, normalize, newId, loadPublic, makeMap, pinSize, icon, tipOffset, meIcon,
    isApp: !!window.CampusApp, Heading, Voice, Wake, A11y, qrSvg, qrPng, pathLength, simplify, routesApi, statsApi, sendFeedback, mapLinks, sheetDrag, sheetDrawer, isIOS, isAndroid };
})();
