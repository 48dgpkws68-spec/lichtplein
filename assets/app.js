/* Lichtplein: navigatie, zoeken, offertelijst, filters, productpagina. Geen frameworks. */
(function () {
  "use strict";
  var LANG = { en: "en", de: "de" }[document.documentElement.lang] || "nl";
  var P = { en: "/en", de: "/de" }[LANG] || "";
  var LOC = "nl-NL";
  var T = {
    nl: { added: "Toegevoegd aan winkelwagen", none: "Geen resultaten", each: "per stuk", set: "per set", req: "op aanvraag", results: "resultaten", empty: "Uw offertelijst is nog leeg", rm: "Verwijder", art: "Kennisbank", proj: "projectprijs op aanvraag", versions: "uitvoeringen", from: "vanaf", unknown: "onbekend artikelnummer", min: "min.", added_n: "artikelen toegevoegd aan uw offerte", note: "Graag een projectprijs voor de aantallen in deze lijst.", add: "+ Toevoegen" },
    en: { added: "Added to cart", none: "No results", each: "each", set: "per set", req: "on request", results: "results", empty: "Your quote list is still empty", rm: "Remove", art: "Knowledge base", proj: "project price on request", versions: "versions", from: "from", unknown: "unknown item number", min: "min.", added_n: "items added to your quote", note: "Please quote a project price for the quantities in this list.", add: "+ Add" },
    de: { added: "Zum Warenkorb hinzugefügt", none: "Keine Ergebnisse", each: "je Stück", set: "je Set", req: "auf Anfrage", results: "Ergebnisse", empty: "Ihre Angebotsliste ist noch leer", rm: "Entfernen", art: "Wissen", proj: "Projektpreis auf Anfrage", versions: "Ausführungen", from: "ab", unknown: "unbekannte Artikelnummer", min: "mind.", added_n: "Artikel zum Angebot hinzugefügt", note: "Bitte einen Projektpreis für die Mengen in dieser Liste.", add: "+ Hinzufügen" }
  }[LANG];
  var KEY = "lp-offerte";
  var VARIANTS = window.LP_VARIANTS || {};
  var SHOP = "djtprm-a1.myshopify.com";
  /* kassa in de taal van de pagina; zonder locale opent Shopify altijd Engels (25 dec 2026) */
  var kassa = function (regels, korting) { var q = []; if (korting) q.push("discount=" + encodeURIComponent(korting)); if (document.documentElement.lang !== "en") q.push("locale=" + (document.documentElement.lang === "de" ? "de" : "nl")); return "https://" + SHOP + "/cart/" + regels + (q.length ? "?" + q.join("&") : ""); };

  /* ---- eerlijk totaal (25 dec 2026): onderdelen, setkorting, verzending en btw zoals de kassa rekent. Tarieven: TARIEF in pakketten.py ----
     Shopify rondt de setkorting per stuk naar beneden af op hele centen en de btw per regel; hier hetzelfde, dus gelijk tot op de cent. */
  var TAR = window.LP_TARIEF || {};
  function som(rows) { /* rows: [{sku, q, p (prijs of null), v (verzendklasse)}] */
    var n = {}, masten = 0, lampen = 0, kast = 0, S = TAR.set || { sku: [], arm: [], pct: 0, max: 0 }, m4 = 0, m6 = 0, adap = false, rest = false, r = { som: 0, korting: 0, ship: 0, btw: 0, delen: [], vraag: 0, groot: false, mastvracht: true };
    rows.forEach(function (x) {
      n[x.sku] = (n[x.sku] || 0) + x.q;
      if (x.v === "m4") m4 += x.q; if (x.v === "m6") m6 += x.q;
      if (S.arm.indexOf(x.sku) >= 0) lampen += x.q;
      if (x.sku === "LP-NX101" || x.sku === "LP-NX102") kast += x.q;
      if (x.q >= (/^m/.test(x.v || "") ? 20 : 100)) r.groot = true;
    });
    masten = m4 + m6; r.masten = masten;
    r.set = masten > 0 && masten <= S.max && lampen >= masten && kast >= masten && (n["LP-NX106"] || 0) >= masten && (n["LP-NX103"] || 0) >= masten && (n["LP-NX107"] || 0) >= masten;
    var kl = {};
    rows.forEach(function (x) {
      if (x.p == null) { r.vraag++; return; }
      var c = Math.round(x.p * 100), k = r.set && S.sku.indexOf(x.sku) >= 0 ? Math.floor((c * S.pct + 0.001) / 100) : 0, regel = (c - k) * x.q;
      r.som += c * x.q; r.korting += k * x.q; r.btw += Math.floor((regel * 21 + 50) / 100);
      kl[x.v || "p"] = 1; if (S.sku.indexOf(x.sku) < 0) { if (x.sku === "LP-VI520") adap = true; else rest = true; }
    });
    if (kl.m4 || kl.m6) { if (m4 > 10 || m6 > 10) { r.mastvracht = false; r.groot = true; } else r.delen.push(["m", kl.m6 ? TAR.m6 : TAR.m4]); }
    if (kl.p) r.delen.push(["p", TAR.p]);
    if (kl.s) r.delen.push(["s", TAR.s]);
    if (kl.k) r.delen.push(["k", r.som - r.korting >= TAR.kvrij * 100 ? 0 : TAR.k]); /* gratis zodra de hele wagen 200 euro is (gemeten 25 dec 2026) */
    r.knoot = rest ? "o" : adap ? "a" : "";
    r.delen.forEach(function (d) { r.ship += Math.round(d[1] * 100); });
    r.btw += Math.floor((r.ship * 21 + 50) / 100);
    r.ex = r.som - r.korting + r.ship; r.inc = r.ex + r.btw; r.code = r.set ? S.code : "";
    return r;
  }
  var TT = { nl: { a: "Artikelen", k: "Setkorting 5%", v: "Verzending", ex: "Totaal excl. btw", b: "Btw 21%", inc: "Totaal incl. btw", m: "vrachtwagen voor de masten", p: "toebehoren en merkartikelen", s: "standaardassortiment", kk: "schakelmateriaal", vm: "vracht van de masten staat in uw offerte", ka: "geldt niet voor de mastadapter", ko: "geldt alleen voor de onderdelen van de set", vo: "Verzending overige artikelen", mv: "Vracht van de masten", mo: "in uw offerte", z: ", zonder vracht van de masten" },
    en: { a: "Items", k: "Set discount 5%", v: "Shipping within the Netherlands", ex: "Total excl. VAT", b: "VAT 21%", inc: "Total incl. VAT", m: "truck for the columns", p: "accessories and brand items", s: "standard range", kk: "wiring accessories", vm: "column freight is stated in your quote", ka: "does not apply to the column adapter", ko: "applies to the set items only", vo: "Shipping of other items", mv: "Column freight", mo: "in your quote", z: ", without column freight" },
    de: { a: "Artikel", k: "Set-Rabatt 5%", v: "Versand innerhalb der Niederlande", ex: "Gesamt zzgl. MwSt.", b: "MwSt. 21%", inc: "Gesamt inkl. MwSt.", m: "Lkw für die Masten", p: "Zubehör und Markenartikel", s: "Standardsortiment", kk: "Schaltermaterial", vm: "die Fracht der Masten steht in Ihrem Angebot", ka: "gilt nicht für den Mastadapter", ko: "gilt nur für die Teile des Sets", vo: "Versand der übrigen Artikel", mv: "Fracht der Masten", mo: "in Ihrem Angebot", z: ", ohne Fracht der Masten" } }[LANG];
  function verzendTekst(r) { var l = { m: TT.m, p: TT.p, s: TT.s, k: TT.kk }, d = r.delen.filter(function (x) { return x[1] > 0; }).map(function (x) { return eur(x[1]) + " " + l[x[0]]; }); if (!r.mastvracht) d.push(TT.vm); return d.join(" + "); }
  /* totaalblok voor lade, offerte, prijsopgave, pakketten en sets */
  function totHtml(r, zonderShip) { /* zelfde blok als tot_html() in pakketten.py */
    var x = function (k, a, b, c) { return '<div class="' + k + '"><span>' + a + (c ? "<small>" + c + "</small>" : "") + "</span><b>" + b + "</b></div>"; };
    var kort = x("a", TT.a, eur(r.som / 100)) + (r.korting ? x("k", TT.k, "&minus; " + eur(r.korting / 100), r.knoot ? TT["k" + r.knoot] : "") : ""), det = r.delen.filter(function (d) { return d[1] > 0; }).length > 1 ? verzendTekst({ delen: r.delen, mastvracht: true }) : "", z = r.mastvracht ? "" : TT.z;
    if (zonderShip) return kort + x("x", { nl: "Totaal excl. btw en verzending", en: "Total excl. VAT and shipping", de: "Gesamt zzgl. MwSt. und Versand" }[LANG], eur((r.som - r.korting) / 100));
    return kort + (r.mastvracht ? x("v", TT.v, eur(r.ship / 100), det) : (r.ship ? x("v", TT.vo, eur(r.ship / 100), det) : "") + x("v vr", TT.mv, TT.mo)) + x("x", TT.ex + z, eur(r.ex / 100)) + x("b", TT.b, eur(r.btw / 100)) + x("i", TT.inc + z, eur(r.inc / 100));
  }
  /* straatlamp op een rechte mast zonder mastadapter: hoeveel adapters ontbreken er */
  function adapterTekort(items) { var m = 0, l = 0, a = 0; items.forEach(function (i) { if (/^LP-TU10[1-4]$/.test(i.sku)) m += i.qty; if (/^LP-VI5(03|04|05|10)$/.test(i.sku)) l += i.qty; if (i.sku === "LP-VI520") a += i.qty; }); return Math.max(0, Math.min(m, l) - a); }
  function rijen(items, by) { return items.filter(function (i) { return by[i.sku]; }).map(function (i) { var p = by[i.sku]; return { sku: i.sku, q: i.qty, p: p.p, v: p.v }; }); }
  function lijstCode(items) { return items.map(function (i) { return i.sku + ":" + i.qty; }).join(","); }
  function leesLijst(t) { var uit = [], zie = {}; String(t || "").toUpperCase().split(",").slice(0, 40).forEach(function (x) { if (!/^LP-[A-Z]{2}\d{3}:\d{1,4}$/.test(x)) return; var a = x.split(":"), q = parseInt(a[1], 10); if (!q || zie[a[0]]) return; zie[a[0]] = 1; uit.push({ sku: a[0], qty: q }); }); return uit; }
  function passend(items, by) { return items.filter(function (i) { return by[i.sku]; }).map(function (i) { return { sku: i.sku, qty: norm(i.qty, by[i.sku].m) }; }); }
  function kopieer(tekst, melding) {
    var klaar = function () { toast(melding); }, oud = function () { var t = document.createElement("textarea"); t.value = tekst; t.style.cssText = "position:fixed;opacity:0;top:0"; document.body.appendChild(t); t.select(); try { if (document.execCommand("copy")) klaar(); else prompt("", tekst); } catch (e) { prompt("", tekst); } t.remove(); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(tekst).then(klaar, oud); else oud();
  }
  var LJ = { nl: { cp: "Kopieer link naar deze lijst", ok: "Link gekopieerd", po: "Maak prijsopgave", t: "Lijst uit uw link", vr: "Er staat al iets in uw winkelwagen. Wat wilt u met de lijst uit de link doen?", bij: "Toevoegen aan winkelwagen", ver: "Winkelwagen vervangen", nee: "Niets doen", weg: "Deze artikelen zijn niet meer leverbaar en zijn overgeslagen: " },
    en: { cp: "Copy link to this list", ok: "Link copied", po: "Create price statement", t: "List from your link", vr: "There are already items in your cart. What would you like to do with the list from the link?", bij: "Add to cart", ver: "Replace cart", nee: "Do nothing", weg: "These items are no longer available and were skipped: " },
    de: { cp: "Link zu dieser Liste kopieren", ok: "Link kopiert", po: "Preisaufstellung erstellen", t: "Liste aus Ihrem Link", vr: "In Ihrem Warenkorb liegen bereits Artikel. Was möchten Sie mit der Liste aus dem Link tun?", bij: "Zum Warenkorb hinzufügen", ver: "Warenkorb ersetzen", nee: "Nichts tun", weg: "Diese Artikel sind nicht mehr lieferbar und wurden übersprungen: " } }[LANG];
  function lijstLink(items, pad) { return location.origin + P + (pad || "/offerte/") + "?lijst=" + lijstCode(items); }

  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function eur(v) { return v == null ? T.req : new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" }).format(v); }
  var PACK = { nl: "verpakt per", en: "packed per", de: "verpackt je" }[LANG], ROUNDED = { nl: "afgerond naar", en: "rounded up to", de: "aufgerundet auf" }[LANG];
  function norm(q, moqv) { moqv = moqv || 1; q = Math.max(1, parseInt(q, 10) || 1); if (q < moqv) return moqv; return moqv > 1 ? Math.ceil(q / moqv) * moqv : q; }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ---- offertelijst (localStorage) ---- */
  function readQ() { try { return JSON.parse(localStorage.getItem(KEY) || "[]"); } catch (e) { return []; } }
  function writeQ(items) { try { localStorage.setItem(KEY, JSON.stringify(items)); } catch (e) {} badge(); }
  function addQ(sku, qty, moqv) { if (moqv) { var n2 = norm(qty, moqv); if (n2 !== qty) { toast(T.added + " (" + ROUNDED + " " + n2 + ", " + PACK + " " + moqv + ")"); qty = n2; } else toast(T.added); } else toast(T.added); var it = readQ(), ex = it.filter(function (i) { return i.sku === sku; })[0]; if (ex) ex.qty += qty; else it.push({ sku: sku, qty: qty }); writeQ(it); }
  function badge() { var n = readQ().length; $$(".quote-link .n").forEach(function (b) { b.textContent = n; b.classList.toggle("show", n > 0); }); }
  var toastEl;
  function toast(msg) { if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "toast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl); } toastEl.textContent = msg; toastEl.classList.add("show"); clearTimeout(toastEl.t); toastEl.t = setTimeout(function () { toastEl.classList.remove("show"); }, 3200); }
  badge();

  /* ---- menu ---- */
  var burger = $(".burger"), drawer = $(".drawer");
  if (burger && drawer) {
    var toggle = function (open) { drawer.classList.toggle("open", open); burger.setAttribute("aria-expanded", open); document.body.style.overflow = open ? "hidden" : ""; };
    burger.addEventListener("click", function () { toggle(!drawer.classList.contains("open")); });
    $$(".drawer .scrim, .drawer .close", drawer).forEach(function (el) { el.addEventListener("click", function () { toggle(false); }); });
  }

  /* ---- zoekindex ---- */
  var INDEX = null, loading = null;
  function index() {
    if (INDEX) return Promise.resolve(INDEX);
    if (!loading) loading = fetch("/data/zoek.json").then(function (r) { return r.json(); }).then(function (d) { INDEX = d; return d; });
    return loading;
  }
  function name(p) { return (LANG !== "nl" && p[LANG]) ? p[LANG] : p.nl; }
  function url(p) { if (p.a) return P + "/kennis/" + p.a + "/"; if (p.fam) return P + "/product/" + p.fam + "/"; if (p.l) return P + "/product/" + p.l + "/?v=" + p.sku; return P + "/product/" + p.sku.toLowerCase() + "/"; }
  function isMast(p) { return p.s === "TURRIS" || (p.s === "CIVIS" && /mast/i.test(p.nl)); }
  /* artikelnummers: ons LP-nummer of de leverancierscode (p.c, sinds 16 nov 2026 het getoonde nummer) */
  function ck(s) { return String(s || "").toUpperCase().replace(/\s+/g, ""); }
  function byIndex(cb) { index().then(function (idx) { var by = {}; idx.forEach(function (p) { if (p.sku) { by[p.sku] = p; if (p.c && !by["#" + ck(p.c)]) by["#" + ck(p.c)] = p; } }); cb(by, idx); }); }
  function look(by, tok) { var u = ck(tok), lp = u.replace(/^([A-Z]{2})([A-Z]{2}\d)/, "$1-$2$3"); return by[lp] || by["#" + u] || null; }
  function nr(p) { return p.c || p.sku; }
  function miniHtml(p, qty) {
    return '<div class="mini" data-sku="' + p.sku + '" data-moq="' + p.m + '"><a class="shot" href="' + url(p) + '">' + (p.i ? '<img src="/img/p/' + p.i + '" alt="" loading="lazy" width="120" height="120">' : "") + '</a><div class="mb"><a class="name" href="' + url(p) + '">' + esc(name(p)) + '</a><div class="pr">' + (p.p != null ? eur(p.p) + " <small>" + (p.u === "set" ? T.set : T.each) + "</small>" : T.req) + '</div></div><button class="btn btn-sm add-bundle" type="button" data-sku="' + p.sku + '" data-qty="' + (qty || p.m) + '">' + T.add + "</button></div>";
  }
  /* zoeken: tolerant voor typefouten (prefix, 1 of 2 letters fout), families eerst */
  function fold(s) { return String(s).toLowerCase().replace(/[éèë]/g, "e").replace(/[üû]/g, "u").replace(/ö/g, "o").replace(/ß/g, "ss").replace(/[^a-z0-9]+/g, " ").trim(); }
  function lev(a, b, max) {
    if (Math.abs(a.length - b.length) > max) return max + 1;
    var prev = [], cur = [], i, j;
    for (j = 0; j <= b.length; j++) prev[j] = j;
    for (i = 1; i <= a.length; i++) {
      cur[0] = i; var best = cur[0];
      for (j = 1; j <= b.length; j++) { cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); if (cur[j] < best) best = cur[j]; }
      if (best > max) return max + 1;
      prev = cur.slice();
    }
    return prev[b.length];
  }
  function hayOf(p) {
    if (!p._h) { p._h = fold(p.sku + " " + (p.c || "") + " " + p.nl + " " + (p.en || "") + " " + (p.de || "") + " " + p.s + " " + p.g + " " + (p.f || "") + " " + (p.k || "") + (p.a ? " " + T.art : "") + (p.o ? " outlet" : "")); p._w = p._h.split(" "); }
    return p._h;
  }
  function termScore(p, t) {
    var hay = hayOf(p);
    if (hay.indexOf(t) >= 0) return 3;
    var w = p._w, max = t.length >= 7 ? 2 : t.length >= 4 ? 1 : 0, best = 0;
    for (var i = 0; i < w.length; i++) {
      if (w[i].indexOf(t) === 0) return 2;
      if (max && (w[i].length >= 3 && lev(t, w[i], max) <= max || t.length >= 5 && w[i].length > t.length && lev(t, w[i].slice(0, t.length), max) <= max)) { var k = 0; while (k < t.length && t[k] === w[i][k]) k++; best = Math.max(best, 1 + k * 0.1); }
    }
    return best;
  }
  function search(q, items, limit) {
    var terms = fold(q).split(" ").filter(Boolean);
    if (!terms.length) return [];
    var hits = [];
    for (var i = 0; i < items.length; i++) {
      var p = items[i]; if (p.h) continue;
      var score = 0, ok = true;
      for (var j = 0; j < terms.length; j++) { var sc = termScore(p, terms[j]); if (!sc) { ok = false; break; } score += sc; }
      if (ok) hits.push({ p: p, s: score + (p.fam ? 0.5 : 0) + (p.a ? -1 : 0) });
    }
    hits.sort(function (a, b) { return b.s - a.s; });
    return hits.slice(0, limit).map(function (h) { return h.p; });
  }
  function suggest(q, items) {
    var terms = fold(q).split(" ").filter(Boolean), vocab = {}, out = [];
    items.forEach(function (p) { if (p.h || p.a) return; hayOf(p); p._w.forEach(function (w) { if (w.length >= 4 && !/^\d/.test(w) && !/^lp-/.test(w)) vocab[w] = (vocab[w] || 0) + 1; }); });
    terms.forEach(function (t) {
      if (t.length < 3) return;
      var best = Object.keys(vocab).filter(function (w) { return lev(t, w, 2) <= 2 || (w.indexOf(t) === 0); }).sort(function (a, b) { return (lev(t, a, 3) - lev(t, b, 3)) || (vocab[b] - vocab[a]); }).slice(0, 3);
      best.forEach(function (w) { if (out.indexOf(w) < 0) out.push(w); });
    });
    return out.slice(0, 4);
  }
  var POP = { nl: ["LED paneel 60x60", "UFO hallenlamp", "Straatlamp", "Schijnwerper", "Lichtmast", "Waterdichte TL-armatuur", "Stopcontact", "Outlet"], en: ["LED panel 60x60", "UFO high bay", "Street light", "Floodlight", "Lighting column", "Waterproof batten", "Socket outlet", "Outlet"], de: ["LED-Panel 60x60", "UFO-Hallenleuchte", "Straßenleuchte", "Flutlichtstrahler", "Lichtmast", "Feuchtraumleuchte", "Steckdose", "Outlet"] }[LANG];
  function noneHtml(q, items, cls) {
    var sug = suggest(q, items), T2 = { nl: ["Geen resultaten voor", "Bedoelde u", "Populair"], en: ["No results for", "Did you mean", "Popular"], de: ["Keine Ergebnisse für", "Meinten Sie", "Beliebt"] }[LANG];
    return '<div class="' + (cls || "none") + '"><b>' + T2[0] + ' “' + esc(q) + '”</b>' + (sug.length ? '<div class="sug">' + T2[1] + ': ' + sug.map(function (w) { return '<a href="#" data-q="' + esc(w) + '">' + esc(w) + "</a>"; }).join(" ") + "</div>" : "") + '<div class="sug">' + T2[2] + ': ' + POP.map(function (w) { return '<a href="#" data-q="' + esc(w) + '">' + esc(w) + "</a>"; }).join(" ") + "</div></div>";
  }
  function row(p) {
    if (p.a) return '<a href="' + url(p) + '"><img src="' + (p.i ? "/img/p/" + p.i : "/img/blank.svg") + '" alt="" loading="lazy"><span>' + esc(name(p)) + '<small>' + T.art + (p.s ? " · " + esc(p.s) : "") + '</small></span><span class="price">&rarr;</span></a>';
    return '<a href="' + url(p) + '"><img src="' + (p.i ? "/img/p/" + p.i : "/img/blank.svg") + '" alt="" loading="lazy"><span>' + esc(name(p)) + '<small>' + esc(p.s) + " · " + (p.sku ? esc(nr(p)) : p.n + " " + T.versions) + '</small></span><span class="price">' + (p.p != null ? (p.fam ? T.from + " " : "") + eur(p.p) : T.req) + "</span></a>";
  }
  $$(".search").forEach(function (box) {
    var inp = $("input", box), res = document.createElement("div"); res.className = "results"; box.appendChild(res);
    var run = function () {
      var q = inp.value.trim();
      if (q.length < 2) { res.classList.remove("open"); return; }
      index().then(function (items) {
        var hits = search(q, items, 12);
        res.innerHTML = hits.length ? hits.map(row).join("") : noneHtml(q, items);
        res.classList.add("open");
        $$("a[data-q]", res).forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); inp.value = a.getAttribute("data-q"); run(); }); });
      });
    };
    inp.addEventListener("input", run);
    inp.addEventListener("focus", function () { index(); if (inp.value.trim().length >= 2) run(); });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); location.href = P + "/assortiment/?q=" + encodeURIComponent(inp.value.trim()); } if (e.key === "Escape") res.classList.remove("open"); });
    document.addEventListener("click", function (e) { if (!box.contains(e.target)) res.classList.remove("open"); });
  });

  /* ---- assortiment: zoeken over alles ---- */
  var all = $("#zoek-alles");
  if (all) {
    var q = new URLSearchParams(location.search).get("q") || "";
    var inp2 = $("#zoek-input"), out2 = $("#zoek-resultaten");
    inp2.value = q;
    var render = function () {
      var v = inp2.value.trim();
      if (v.length < 2) { out2.innerHTML = ""; all.hidden = true; return; }
      index().then(function (items) {
        var hits = search(v, items, 60);
        all.hidden = false;
        $("#zoek-aantal").textContent = hits.length + " " + T.results;
        out2.innerHTML = hits.length ? hits.filter(function (p) { return !p.a; }).map(function (p) { return card(p); }).join("") : noneHtml(v, items, "empty");
        $$("a[data-q]", out2).forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); inp2.value = a.getAttribute("data-q"); render(); }); });
      });
    };
    inp2.addEventListener("input", render);
    $$("#zoek-populair a").forEach(function (a) { a.addEventListener("click", function (e) { e.preventDefault(); inp2.value = a.getAttribute("data-q"); render(); inp2.focus(); }); });
    render();
    if (q) inp2.focus();
  }
  function card(p) {
    return '<a class="card' + (p.o ? " is-outlet" : "") + '" href="' + url(p) + '"><div class="shot">' + (p.i ? '<img src="/img/p/' + p.i + '" alt="" loading="lazy" width="480" height="480">' : '<span class="none">' + esc(p.s) + "</span>") + (p.o ? '<span class="tag tag-outlet">OUTLET</span>' : '<span class="tag">' + esc(p.s) + '</span>') + '</div><div class="body"><div class="name">' + esc(name(p)) + '</div>' + (p.fam ? '<div class="chips"><span class="chip chip-n">' + p.n + " " + T.versions + '</span></div>' : "") + '<div class="foot"><div><div class="from">' + (p.fam ? T.from : esc(p.g)) + '</div><div class="price">' + (p.p != null ? eur(p.p) : T.req) + "</div></div></div></div></a>";
  }

  /* ---- slimme 404 en balk bij oude artikelnummers (25 dec 2026) ---- */
  function meld(naam, d) { var n = 0, f = function () { try { if (window.umami && umami.track) { umami.track(naam, d); return; } } catch (e) {} if (++n < 20) setTimeout(f, 300); }; f(); }
  function oudLijst() { return fetch("/data/oud.json").then(function (r) { return r.ok ? r.json() : {}; }).catch(function () { return {}; }); }
  var nf = $("#nf");
  if (nf) {
    var pad = location.pathname;
    if (/\/404\.html$/.test(pad)) { try { pad = new URLSearchParams(location.search).get("pad") || pad; } catch (e) {} }
    pad = String(pad).slice(0, 200);
    /* alleen adressen op deze site: anders zou ?pad= bezoekers naar een vreemde site kunnen sturen */
    var eigen = function (x) { try { if (!/^\/[a-z0-9\-_.\/%]*$/i.test(x) || /^\/\//.test(x)) return ""; var u = new URL(x, location.origin); return u.origin === location.origin && !/^\/\//.test(u.pathname) ? u.pathname : ""; } catch (e) { return ""; } };
    var veld = $("#nf-pad"); if (veld) veld.value = pad;
    var nfForm = $(".nf-vraag", nf); if (nfForm) nfForm.addEventListener("submit", function () { meld("offerte-kort", { taal: LANG, plek: "404" }); });
    var eerstPrijs = function (l) { return l.filter(function (p) { return p.p != null && !p.o; }).concat(l.filter(function (p) { return p.p == null || p.o; })); };  /* eerst wat direct te bestellen is */
    var tips = function (items) {
      var ws = []; try { ws = fold(decodeURIComponent(pad)).split(" "); } catch (e) { ws = fold(pad).split(" "); }
      ws = ws.filter(function (w) { return w.length > 2 && !/^(en|de|www|html?|php|product|serie|kennis|toepassing|collections?|products?|pages?|van|voor|met|het|een|the|and|for|und|mit|der|die|das|index|404|lp|led|verlichting)$/.test(w) && !/^\d+$/.test(w); });
      var uit = [], zie = {}, erbij = function (l) { l.forEach(function (p) { var u = url(p); if (!zie[u] && uit.length < 4) { zie[u] = 1; uit.push(p); } }); };
      if (ws.length) erbij(eerstPrijs(search(ws.join(" "), items, 24)));
      ws.filter(function (w) { return w.length > 3; }).sort(function (a, b) { return b.length - a.length; }).forEach(function (w) { if (uit.length < 4) erbij(eerstPrijs(search(w, items, 24))); });
      meld("404", { pad: pad, taal: LANG, voorstellen: uit.length });
      if (!uit.length) return;
      $(".nf-lijst", nf).innerHTML = uit.map(row).join(""); $("#nf-tips").hidden = false;
    };
    var kaal = function () { index().then(tips).catch(function () { meld("404", { pad: pad, taal: LANG, voorstellen: 0 }); }); };
    var m404 = /lp-([a-z]{2})(\d{3})(?!\d)/i.exec(pad);
    if (m404) {
      var nr404 = ("LP-" + m404[1] + m404[2]).toUpperCase();
      Promise.all([index(), oudLijst()]).then(function (r) {
        var p = r[0].filter(function (x) { return x.sku === nr404; })[0], o = r[1][nr404];
        if (p) location.replace(url(p)); else if (o) location.replace(P + o[1] + "?oud=" + nr404); else tips(r[0]);
      }).catch(kaal);
    } else if (eigen(pad) && pad !== pad.toLowerCase() && window.fetch) {
      var laag = eigen(pad.toLowerCase().replace(/([^\/])$/, "$1/"));
      fetch(laag, { method: "HEAD" }).then(function (r) { if (r.ok) location.replace(laag); else kaal(); }).catch(kaal);
    } else kaal();
  }
  var oudNr = (/[?&]oud=(LP-[A-Z]{2}\d{3})(?:&|$)/.exec(location.search) || [])[1];
  if (oudNr) oudLijst().then(function (d) {
    var o = d[oudNr], main = $("#main"); if (!o || !main) return;
    var nm = { nl: o[0], en: o[2], de: o[3] }[LANG] || "", prod = /\/product\//.test(location.pathname);
    var B2 = { nl: ["U zocht", "artikel", "Dit artikel zit niet meer in ons assortiment.", "Het artikel op deze pagina komt er het dichtst bij.", "Hieronder ziet u wat wij nu wel leveren.", "Vraag een passend alternatief", "Let op: de beschermklasse (IP) kan afwijken."],
      en: ["You were looking for", "item", "This item is no longer in our range.", "The item on this page is the closest match.", "Below is what we do supply now.", "Ask for a suitable alternative", "Please note: the protection rating (IP) may differ."],
      de: ["Sie suchten", "Artikel", "Dieser Artikel ist nicht mehr in unserem Sortiment.", "Der Artikel auf dieser Seite kommt ihm am nächsten.", "Unten sehen Sie, was wir jetzt liefern.", "Passende Alternative anfragen", "Bitte beachten: Die Schutzart (IP) kann abweichen."] }[LANG];
    var el = document.createElement("div"); el.className = "oudbalk"; el.setAttribute("role", "status");
    el.innerHTML = '<div class="frame"><p>' + B2[0] + " <b>" + (nm ? esc(nm) + " (" + oudNr + ")" : B2[1] + " " + oudNr) + "</b>. " + B2[2] + " " + (prod ? B2[3] : B2[4]) + (/IP(4[4-9]|[56]\d)/.test(o[0]) && !/ip(4[4-9]|[56]\d)/.test(location.pathname) ? " " + B2[6] : "") + ' <a href="' + P + '/contact/" data-umami-event="oud-alternatief" data-umami-event-nummer="' + oudNr + '">' + B2[5] + "</a></p></div>";
    main.insertBefore(el, main.firstChild);
    meld("oud-artikel", { nummer: oudNr, doel: location.pathname });
  });

  /* ---- seriepagina: filters ---- */
  var cat = $("[data-catalog]");
  if (cat) {
    var cards = $$(".card[data-sku]", cat), count = $("#aantal"), sort = $("#sort"), text = $("#filter-tekst"), empty = $("#leeg");
    var boxes = $$(".filters input[type=checkbox]");
    var apply = function () {
      var active = {};
      boxes.forEach(function (b) { if (b.checked) (active[b.name] = active[b.name] || []).push(b.value); });
      var t = (text ? text.value : "").trim().toLowerCase();
      var shown = 0;
      cards.forEach(function (c) {
        var ok = true;
        Object.keys(active).forEach(function (k) { var vs = (c.getAttribute("data-" + k) || "").split(k === "afw" ? "|" : " "); if (!active[k].some(function (a) { return vs.indexOf(a) >= 0; })) ok = false; });
        if (ok && t && (c.getAttribute("data-zoek") || "").indexOf(t) < 0) ok = false;
        c.style.display = ok ? "" : "none";
        var cm = c.getAttribute("data-cimg"), im = c.querySelector(".shot img");
        if (cm && im) { cm = JSON.parse(cm); if (!im.dataset.orig) im.dataset.orig = im.getAttribute("src"); var col = (active.afw || []).filter(function (a) { return cm[a]; })[0]; im.src = col ? "/img/p/" + cm[col] : im.dataset.orig; }
        if (ok) shown++;
      });
      if (count) count.textContent = shown + " " + T.results;
      if (empty) empty.hidden = shown > 0;
      if (sort && sort.value !== "std") {
        var grid = cards[0] && cards[0].parentNode, dir = sort.value === "up" ? 1 : -1;
        cards.slice().sort(function (a, b) { var pa = parseFloat(a.getAttribute("data-prijs")) || 1e9, pb = parseFloat(b.getAttribute("data-prijs")) || 1e9; return (pa - pb) * dir; }).forEach(function (c) { grid.appendChild(c); });
      } else if (sort) {
        var g2 = cards[0] && cards[0].parentNode; cards.forEach(function (c) { g2.appendChild(c); });
      }
    };
    boxes.forEach(function (b) { b.addEventListener("change", apply); });
    if (sort) sort.addEventListener("change", apply);
    if (text) text.addEventListener("input", apply);
    var clr = $(".filters .clear"); if (clr) clr.addEventListener("click", function (e) { e.preventDefault(); boxes.forEach(function (b) { b.checked = false; }); if (text) text.value = ""; apply(); });
    var ft = $(".filter-toggle"); if (ft) ft.addEventListener("click", function () { $(".filters").classList.toggle("open"); });
    var pre = new URLSearchParams(location.search).get("groep");
    if (pre) boxes.forEach(function (b) { if (b.name === "groep" && b.value === pre) b.checked = true; });
    apply();
  }

  /* ---- productpagina ---- */
  var pdp = $("[data-product]");
  if (pdp) {
    var sku = pdp.getAttribute("data-product"), price = parseFloat(pdp.getAttribute("data-prijs")), moq = parseInt(pdp.getAttribute("data-moq"), 10) || 1, step = parseInt(pdp.getAttribute("data-step"), 10) || 1;
    var out = $("#qty"), sub = $("#subtotaal"), qty = moq, packEl = $("#pack");
    var tier2 = parseInt(pdp.getAttribute("data-tier2"), 10) || 100, hint = parseInt(pdp.getAttribute("data-hint"), 10) || 10, ups = $("#upsell-qty"), shipmax = parseInt(pdp.getAttribute("data-shipmax"), 10) || 0;
    var maxq = parseInt(pdp.getAttribute("data-max"), 10) || 0; /* outlet: niet meer dan de voorraad */
    /* afdekraam-keuze (20 nov 2026): schakelmateriaal zonder raam krijgt een duidelijke keuze bij de koopknop */
    var FR = window.LP_FRAMES || null, frN = 1;
    var FRL = { none: { nl: "Zonder afdekraam", en: "No cover frame", de: "Ohne Abdeckrahmen" }[LANG], g: { nl: "-voudig", en: "-gang", de: "-fach" }[LANG], warn: { nl: "Let op: zonder afdekraam kunt u het artikel niet monteren.", en: "Note: the item cannot be fitted without a cover frame.", de: "Hinweis: ohne Abdeckrahmen ist keine Montage möglich." }[LANG] };
    var frInfo = function () { return FR && FR[sku] ? FR[sku] : null; };
    var frPick = function () { var f = frInfo(); if (!f || !frN) return null; var o = f.opts.filter(function (x) { return x.n === frN; })[0]; return o ? { o: o, q: Math.ceil(qty * f.mul / o.n) } : null; };
    var frCost = function () { var f = frPick(); return f ? f.o.p * f.q : 0; };
    var frCart = function () { var f = frPick(); return f && VARIANTS[f.o.sku] ? "," + VARIANTS[f.o.sku] + ":" + f.q : ""; };
    var frSum = function () { var el = $("#fc-sum"); if (!el) return; var f = frPick(); el.innerHTML = f ? "+ " + f.q + "x " + esc(f.o.name) + " (" + esc(f.o.c) + ") = <b>" + eur(f.o.p * f.q) + "</b>" : FRL.warn; el.classList.toggle("warn", !f); };
    var frRender = function () { var box = $("#framechoice"); if (!box) return; var f = frInfo(); box.hidden = !f; if (!f) return; $("#fc-col").textContent = f.col; if (frN && !f.opts.some(function (o) { return o.n === frN; })) frN = f.opts[0].n;
      $("#fc-opts").innerHTML = '<button type="button" class="opt-btn' + (frN === 0 ? " on" : "") + '" data-n="0">' + FRL.none + "</button>" + f.opts.map(function (o) { return '<button type="button" class="opt-btn' + (frN === o.n ? " on" : "") + '" data-n="' + o.n + '">' + o.n + FRL.g + " · " + eur(o.p) + "</button>"; }).join("");
      $$("#fc-opts .opt-btn").forEach(function (b) { b.addEventListener("click", function () { frN = parseInt(b.getAttribute("data-n"), 10); frRender(); upd(); }); }); frSum(); };
    var addAll = function () { addQ(sku, qty); var f = frPick(); if (f) addQ(f.o.sku, f.q); };
    var upd = function () { out.value = qty; if (sub) sub.textContent = isNaN(price) ? T.req : (qty >= tier2 ? T.proj : eur(price * qty + frCost())); var co = $("#checkout"); if (co) { var fp = frPick(); co.href = kassa(VARIANTS[sku] + ":" + qty + frCart()); co.hidden = !VARIANTS[sku] || qty >= tier2 || (shipmax && qty > shipmax) || (fp && !VARIANTS[fp.o.sku]); } var sn = $("#ship-note"); if (sn) sn.hidden = !(shipmax && qty > shipmax); frSum(); $$(".pricebox tr").forEach(function (tr) { var min = parseInt(tr.getAttribute("data-min"), 10); if (!isNaN(min)) tr.classList.toggle("on", qty >= min && qty < parseInt(tr.getAttribute("data-max"), 10)); }); if (ups) ups.hidden = qty < hint; $$(".mini[data-sync] .add-bundle").forEach(function (b) { b.setAttribute("data-qty", qty); }); samenUpd(); };
    var samenUpd = function () { var any = false; $$(".samen[data-for]").forEach(function (g) { var on = g.getAttribute("data-for") === sku; g.hidden = !on; if (!on) return; any = true; var mu = parseInt(g.getAttribute("data-mult"), 10) || 1, fr = g.getAttribute("data-frame"); $$(".add-bundle", g).forEach(function (b) { b.setAttribute("data-qty", b.getAttribute("data-sku") === fr ? qty * mu : mu); }); var go = $(".samen-go", g); if (go) { go.hidden = !(VARIANTS[sku] && VARIANTS[fr]) || qty >= tier2; go.href = kassa(VARIANTS[sku] + ":" + qty + "," + VARIANTS[fr] + ":" + (qty * mu)); } }); var w = $("#samen"); if (w) w.hidden = !any; };
    var minus = $("#min"), plus = $("#plus");
    if (minus) minus.addEventListener("click", function () { qty = Math.max(moq, qty - step); upd(); });
    if (plus) plus.addEventListener("click", function () { qty = maxq ? Math.min(maxq, qty + step) : qty + step; upd(); });
    out.addEventListener("change", function () { var v = norm(out.value, moq); if (maxq && v > maxq) v = maxq; if (packEl) packEl.hidden = moq <= 1; qty = v; upd(); });
    out.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); out.blur(); } });
    var add = $("#add"); if (add) add.addEventListener("click", function () { addAll(); });
    var quick = $("#quick"); if (quick) quick.addEventListener("click", function () { addAll(); location.href = P + "/offerte/"; });
    document.body.classList.add("has-sticky");
    var go = $("#upsell-go"); if (go) go.addEventListener("click", function () { addQ(sku, qty); location.href = P + "/offerte/?project=1"; });
    var pr = $("#print"); if (pr) pr.addEventListener("click", function () { window.print(); });
    /* varianten (productfamilie) */
    var FAMD = window.LP_FAM, curV = null;
    if (FAMD && FAMD.v && FAMD.v.length) {
      var bySku = {}; FAMD.v.forEach(function (v) { bySku[v.sku] = v; });
      var matches = function (v, sel, skip) { return FAMD.keys.every(function (k) { return k === skip || sel[k] == null || v.o[k] === sel[k]; }); };
      var pick = function (sel) {
        var best = null, score = -1;
        FAMD.v.forEach(function (v) { var n = 0; FAMD.keys.forEach(function (k) { if (sel[k] != null && v.o[k] === sel[k]) n++; }); if (n > score) { score = n; best = v; } });
        return best;
      };
      var setV = function (v, push) {
        curV = v; sku = v.sku; price = v.p == null ? NaN : v.p; moq = v.m || 1; step = moq > 1 ? moq : 1; qty = moq;
        pdp.setAttribute("data-product", sku);
        var nm = $("#p-name"); if (nm) nm.textContent = v.name;
        var sk = $("#p-sku"); if (sk) sk.textContent = v.c || v.sku;
        var t1 = $("#p-tier1"); if (t1) t1.textContent = v.p != null ? eur(v.p) : T.req;
        var rg = $("#p-reg"); if (rg) rg.textContent = v.reg != null ? eur(v.reg) : "";
        var l1 = $("#lab1"); if (l1) l1.textContent = l1.textContent.replace(/^\d+/, String(moq));
        if (out) { out.min = moq; out.step = step; out.value = moq; }
        var pk = $("#pack"); if (pk) { pk.hidden = moq <= 1; var pn = $("#pack-n"); if (pn) pn.textContent = moq; }
        var sp = $("#sticky-price"); if (sp) sp.textContent = v.p != null ? eur(v.p) + " " + { nl: "excl. btw", en: "excl. VAT", de: "zzgl. MwSt." }[LANG] : T.req;
        var wr = $("#p-warranty"); if (wr && v.w) wr.textContent = v.w;
        var dsr = $("#p-ds-row"), ds = $("#p-ds"); if (dsr && ds) { dsr.hidden = !v.ds; if (v.ds) ds.href = v.ds; }
        var st = $("#p-specs"); if (st) st.innerHTML = v.specs.map(function (r) { return "<tr><td>" + esc(r[0]) + "</td><td>" + esc(r[1]) + "</td></tr>"; }).join("");
        var us = $("#p-usps"); if (us && v.usps) us.innerHTML = v.usps.map(function (u) { return "<li>" + esc(u) + "</li>"; }).join("");
        if (v.imgs && v.imgs.length) {
          var g = $("#gallery"), mainImg = $(".main img", g);
          if (mainImg && mainImg.getAttribute("src") !== "/img/p/" + v.imgs[0][1]) {
            mainImg.src = "/img/p/" + v.imgs[0][1];
            var th = $(".thumbs", g);
            if (th) { th.innerHTML = v.imgs.map(function (im, i) { return '<button type="button" data-src="/img/p/' + im[1] + '"' + (i === 0 ? ' aria-current="true"' : "") + '><img src="/img/p/' + im[0] + '" alt="" loading="lazy" width="66" height="66"></button>'; }).join(""); th.hidden = v.imgs.length < 2; bindThumbs(); }
          }
        }
        $$(".opt-btn", pdp).forEach(function (b) {
          var k = b.getAttribute("data-key"), val = b.getAttribute("data-v");
          b.classList.toggle("on", v.o[k] === val);
          var sel = {}; FAMD.keys.forEach(function (kk) { sel[kk] = v.o[kk]; }); sel[k] = val;
          b.classList.toggle("dim", !FAMD.v.some(function (x) { return matches(x, sel); }));
        });
        if (push && history.replaceState) { var u = new URL(location.href); u.searchParams.set("v", sku); history.replaceState(null, "", u.toString()); }
        frRender();
        upd();
      };
      $$(".opt-btn", pdp).forEach(function (b) {
        b.addEventListener("click", function () {
          var k = b.getAttribute("data-key"), val = b.getAttribute("data-v"), sel = {};
          FAMD.keys.forEach(function (kk) { sel[kk] = curV ? curV.o[kk] : null; }); sel[k] = val;
          var exact = FAMD.v.filter(function (x) { return matches(x, sel); })[0];
          if (!exact) { var s2 = {}; s2[k] = val; FAMD.keys.forEach(function (kk) { if (kk !== k) s2[kk] = sel[kk]; }); exact = pick(s2); if (exact.o[k] !== val) { var only = {}; only[k] = val; exact = FAMD.v.filter(function (x) { return x.o[k] === val; })[0] || pick(only); } }
          setV(exact, true);
        });
      });
      var want = new URLSearchParams(location.search).get("v");
      setV(bySku[want] || bySku[sku] || FAMD.v[0], false);
    }
    frRender();
    var st = $("#sticky-buy"), sa = $("#sticky-add"), act = $(".actions");
    if (st && act && "IntersectionObserver" in window) { new IntersectionObserver(function (es) { st.classList.toggle("show", !es[0].isIntersecting && es[0].boundingClientRect.top < 0); }).observe(act); }
    if (sa) sa.addEventListener("click", function () { addAll(); });
    $$(".add-all").forEach(function (b) { b.addEventListener("click", function () { addQ(sku, qty); var first = $('.minis[data-group="' + b.getAttribute("data-group") + '"] .mini'); if (first) { addQ(first.getAttribute("data-sku"), qty, parseInt(first.getAttribute("data-moq"), 10) || 1); } location.href = P + "/offerte/"; }); });
    upd();
    function bindThumbs() {
      var main = $(".gallery .main img"), thumbs = $$(".gallery .thumbs button");
      thumbs.forEach(function (b) { b.addEventListener("click", function () { main.src = b.getAttribute("data-src"); thumbs.forEach(function (x) { x.removeAttribute("aria-current"); }); b.setAttribute("aria-current", "true"); }); });
    }
    bindThumbs();
  }

  /* ---- bundelknoppen (productpagina, offertepagina) ---- */
  document.addEventListener("click", function (ev) {
    var b = ev.target.closest && ev.target.closest(".add-bundle"); if (!b) return;
    var mini = b.closest(".mini"), moqv = parseInt(mini && mini.getAttribute("data-moq"), 10) || 1, q = parseInt(b.getAttribute("data-qty"), 10) || moqv;
    addQ(b.getAttribute("data-sku"), q, moqv); b.textContent = "\u2713"; setTimeout(function () { b.textContent = T.add; }, 1400);
    if (typeof window.__qdraw === "function") window.__qdraw();
  });

  /* na een verstuurde offerte is de lijst leeg; pas op de bedankpagina, zodat een mislukte verzending niets wist */
  try { if (/\/bedankt\/$/.test(location.pathname) && sessionStorage.getItem("lp-verstuurd")) { sessionStorage.removeItem("lp-verstuurd"); writeQ([]); } } catch (e) {}

  /* ---- winkelwagen-lade (17 dec 2026): zelfde lijst als /offerte/, met direct afrekenen via Shopify ---- */
  var C = { nl: { t: "Winkelwagen", e: "Uw winkelwagen is nog leeg.", s: "Subtotaal", x: "excl. btw", v: "Direct afrekenen kan voor levering in Nederland; voor andere landen vraagt u een offerte aan.", pay: "Afrekenen", q: "Als offerte aanvragen", big: "U bestelt een groot aantal. Vraag een projectprijs aan, u krijgt binnen 48 uur antwoord.", no: "Een van deze artikelen is alleen via een offerte te bestellen. U krijgt binnen 48 uur een prijs.", go: "Bekijk het assortiment", c: "Sluiten" },
    en: { t: "Cart", e: "Your cart is still empty.", s: "Subtotal", x: "excl. VAT", v: "Direct checkout is available for delivery in the Netherlands; for other countries, request a quote.", pay: "Checkout", q: "Request as a quote", big: "You are ordering a large quantity. Request a project price, answer within 48 hours.", no: "One of these items can only be ordered through a quote. You get a price within 48 hours.", go: "Browse the range", c: "Close" },
    de: { t: "Warenkorb", e: "Ihr Warenkorb ist noch leer.", s: "Zwischensumme", x: "zzgl. MwSt.", v: "Direkt bezahlen ist für Lieferung in die Niederlande möglich; für andere Länder fragen Sie bitte ein Angebot an.", pay: "Zur Kasse", q: "Als Angebot anfragen", big: "Sie bestellen eine große Menge. Fragen Sie einen Projektpreis an, Antwort innerhalb von 48 Stunden.", no: "Einer dieser Artikel ist nur über ein Angebot bestellbar. Sie erhalten innerhalb von 48 Stunden einen Preis.", go: "Sortiment ansehen", c: "Schließen" } }[LANG];
  var cartEl = null, cartBack = null;
  function cartDraw() {
    if (!cartEl) return;
    byIndex(function (by) {
      var rows = readQ().filter(function (i) { return by[i.sku]; }), R = som(rijen(rows, by)), big = R.groot, all = true;
      rows.forEach(function (i) { if (!VARIANTS[i.sku]) all = false; });
      var ok = rows.length && all && !big;
      $(".cd-list", cartEl).innerHTML = rows.length ? rows.map(function (i) { var p = by[i.sku];
        return '<div class="cd-row"><img src="' + (p.i ? "/img/p/" + p.i : "/img/blank.svg") + '" alt="" width="56" height="56"><div><a href="' + url(p) + '">' + esc(name(p)) + "</a><small>" + (p.p != null ? eur(p.p) + " " + (p.u === "set" ? T.set : T.each) : T.req) + '</small></div><input type="number" min="' + p.m + '" step="' + (p.m > 1 ? p.m : 1) + '" value="' + i.qty + '" data-sku="' + p.sku + '" data-m="' + p.m + '" aria-label="' + esc(name(p)) + '"><b>' + (p.p != null ? eur(p.p * i.qty) : T.req) + '</b><button type="button" class="cd-rm" data-sku="' + p.sku + '" aria-label="' + T.rm + '">&times;</button></div>'; }).join("")
        : '<div class="cd-empty"><p>' + C.e + '</p><a class="btn" href="' + P + '/assortiment/">' + C.go + "</a></div>";
      $(".cd-foot", cartEl).hidden = !rows.length;
      $(".cd-tot", cartEl).innerHTML = totHtml(R);
      var msg = $(".cd-msg", cartEl); msg.hidden = !rows.length || ok; msg.textContent = big ? C.big : C.no;
      var pay = $(".cd-pay", cartEl); pay.hidden = !ok; $(".cd-foot>small", cartEl).hidden = !ok; pay.href = kassa(rows.map(function (i) { return VARIANTS[i.sku] + ":" + i.qty; }).join(","), R.code);
      $(".cd-po", cartEl).href = P + "/prijsopgave/";
      var q = $(".cd-quote", cartEl); q.href = P + "/offerte/" + (big ? "?project=1" : ""); q.classList.toggle("btn-buy", !ok);
    });
  }
  function cartOpen(on) {
    if (on && !cartEl) {
      cartEl = document.createElement("div"); cartEl.className = "cd";
      cartEl.innerHTML = '<div class="cd-scrim"></div><div class="cd-panel" role="dialog" aria-modal="true" aria-label="' + C.t + '"><div class="cd-head"><b>' + C.t + '</b><button type="button" class="cd-x" aria-label="' + C.c + '">&times;</button></div><div class="cd-list"></div><div class="cd-foot"><p class="cd-msg" hidden></p><div class="cd-tot tt"></div><a class="btn btn-buy cd-pay" href="#" data-umami-event="afrekenen-lade">' + C.pay + '</a><a class="btn cd-po" href="#" data-umami-event="prijsopgave-klik" data-umami-event-plek="lade">' + LJ.po + '</a><a class="btn cd-quote" href="#">' + C.q + '</a><button type="button" class="cd-link">' + LJ.cp + "</button><small>" + C.v + "</small></div></div>";
      document.body.appendChild(cartEl);
      cartEl.addEventListener("click", function (e) {
        if (e.target.closest(".cd-x") || e.target.classList.contains("cd-scrim")) return cartOpen(false);
        if (e.target.closest(".cd-link")) { meld("lijst-link", { plek: "lade" }); return kopieer(lijstLink(readQ()), LJ.ok); }
        var rm = e.target.closest(".cd-rm"); if (rm) { writeQ(readQ().filter(function (i) { return i.sku !== rm.getAttribute("data-sku"); })); cartDraw(); }
      });
      cartEl.addEventListener("change", function (e) { var s = e.target.getAttribute("data-sku"); if (!s) return; var v = norm(e.target.value, parseInt(e.target.getAttribute("data-m"), 10) || 1); writeQ(readQ().map(function (i) { return i.sku === s ? { sku: s, qty: v } : i; })); cartDraw(); });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape" && cartEl.classList.contains("open")) cartOpen(false); });
    }
    if (!cartEl) return;
    if (on) { cartBack = document.activeElement; cartDraw(); }
    cartEl.classList.toggle("open", on); document.body.style.overflow = on ? "hidden" : "";
    if (on) $(".cd-x", cartEl).focus(); else if (cartBack) cartBack.focus();
  }
  window.LPcart = { add: function (sku, qty) { addQ(sku, qty); cartOpen(true); }, open: function () { cartOpen(true); } };
  if (!$("#offerte")) $$(".quote-link").forEach(function (a) { a.addEventListener("click", function (e) { if (e.metaKey || e.ctrlKey) return; e.preventDefault(); cartOpen(true); }); });

  /* ---- kennisbank: categorietabs ---- */
  var kt = $("#ktabs");
  if (kt) {
    var want = new URLSearchParams(location.search).get("cat") || "";
    var applyK = function () { var n = 0; $$("#kgrid .art-card").forEach(function (c) { var ok = !want || c.getAttribute("data-cat") === want; c.hidden = !ok; if (ok) n++; }); $$("#ktabs .tab").forEach(function (t) { t.classList.toggle("on", (t.getAttribute("data-cat") || "") === want); }); var le = $("#kleeg"); if (le) le.hidden = n > 0; };
    $$("#ktabs .tab").forEach(function (t) { t.addEventListener("click", function () { want = t.getAttribute("data-cat") || ""; history.replaceState(null, "", want ? "?cat=" + want : location.pathname); applyK(); }); });
    applyK();
  }

  /* ---- snel bestellen ---- */
  var sin = $("#snel-in");
  if (sin) {
    var sout = $("#snel-uit"), sadd = $("#snel-add"), parsed = [];
    var parse = function (by) {
      parsed = [];
      return sin.value.split(/\n/).map(function (l) { return l.trim(); }).filter(Boolean).map(function (l) {
        var toks = l.split(/[\s;,\t]+/).filter(Boolean), p = null, q = NaN, hit = -1;
        toks.forEach(function (tk, i) { if (!p) { var f = look(by, tk); if (f) { p = f; hit = i; } } });
        if (p) toks.forEach(function (tk, i) { if (i !== hit && isNaN(q) && /^\d+$/.test(tk)) q = parseInt(tk, 10); });
        var sku = p ? p.sku : "";
        if (p) { var qq = isNaN(q) || q < 1 ? p.m : norm(q, p.m); parsed.push({ sku: sku, qty: qq }); return { ok: true, p: p, q: qq, line: l, rounded: !isNaN(q) && qq !== q }; }
        return { ok: false, line: l };
      });
    };
    $("#snel-check").addEventListener("click", function () {
      byIndex(function (by) {
        var rows = parse(by);
        sout.innerHTML = '<table class="snel specs"><thead><tr><th scope="col">#</th><th scope="col">' + (LANG === "en" ? "Item" : "Artikel") + '</th><th scope="col">' + (LANG === "en" ? "Qty" : LANG === "de" ? "Menge" : "Aantal") + '</th><th scope="col">' + (LANG === "en" ? "Price" : LANG === "de" ? "Preis" : "Prijs") + '</th></tr></thead><tbody>' + rows.map(function (r, i) {
          return r.ok ? '<tr><td>' + (i + 1) + '</td><td><a href="' + url(r.p) + '">' + esc(nr(r.p)) + '</a> ' + esc(name(r.p)) + '</td><td>' + r.q + ' <small class="muted">(' + (r.rounded ? ROUNDED + " " + r.q + ", " : "") + T.min + " " + r.p.m + ')</small></td><td>' + (r.p.p != null ? eur(r.p.p * r.q) : T.req) + '</td></tr>'
                      : '<tr class="bad"><td>' + (i + 1) + '</td><td colspan="3">' + esc(r.line) + ' <small>' + T.unknown + "</small></td></tr>";
        }).join("") + "</tbody></table>";
        sadd.hidden = !parsed.length; sadd.textContent = (LANG === "en" ? "Add " : LANG === "de" ? "" : "Zet ") + parsed.length + (LANG === "en" ? " items to cart" : LANG === "de" ? " Artikel in den Warenkorb" : " artikelen in winkelwagen");
      });
    });
    sadd.addEventListener("click", function () { parsed.forEach(function (x) { addQ(x.sku, x.qty); }); if ($(".nh")) { window.LPcart.open(); return; } location.href = P + "/offerte/"; });
  }

  /* ---- offertepagina ---- */
  var qp = $("#offerte");
  if (qp) {
    var list = $("#qlist"), form = $("#qform"), tot = $("#qtotaal"), emptyBox = $("#qleeg"), hidden = $("#q-artikelen"), totIn = $("#q-totaal");
    var BUND = null;
    var suggest = function (rows, by) {
      var box = $("#q-sugg"), list = $("#q-sugg-list"); if (!box) return;
      var go = function (B) {
        var have = {}; rows.forEach(function (r) { have[r.sku] = r.qty; });
        var out = [], seen = {};
        var at = adapterTekort(rows);
        var push = function (sku, qty) { if (!have[sku] && !seen[sku] && by[sku]) { seen[sku] = 1; out.push(miniHtml(by[sku], qty)); } };
        if (at) push("LP-VI520", at);
        rows.forEach(function (r) {
          var b = B[r.sku]; if (!b) return;
          if (b.lum && !rows.some(function (x) { return B[x.sku] && B[x.sku].mast; })) b.lum.slice(0, 2).forEach(function (s) { push(s, r.qty); });
          if (b.box && !rows.some(function (x) { return /^LP-NX10[12]$/.test(x.sku); })) push(b.box[0], r.qty);
          if (b.mast && !rows.some(function (x) { return B[x.sku] && B[x.sku].lum; })) b.mast.slice(0, 2).forEach(function (s) { push(s, r.qty); });
        });
        list.innerHTML = out.slice(0, 4).join(""); box.hidden = !out.length;
      };
      if (BUND) go(BUND); else fetch("/data/bundels.json").then(function (r) { return r.json(); }).then(function (B) { BUND = B; go(B); }).catch(function () {});
    };
    var draw = function () {
      var items = readQ();
      index().then(function (idx) {
        var by = {}; idx.forEach(function (p) { if (p.sku) by[p.sku] = p; });
        var rows = items.filter(function (i) { return by[i.sku]; });
        var pj = $("#q-project");
        if (!rows.length) { emptyBox.hidden = false; qp.hidden = true; return; }
        emptyBox.hidden = true; qp.hidden = false;
        var big = rows.some(function (i) { return i.qty >= (isMast(by[i.sku]) ? 20 : 100); }), tot0 = 0; rows.forEach(function (i) { if (by[i.sku].p != null) tot0 += by[i.sku].p * i.qty; });
        var wantProj = big || tot0 >= 2500 || new URLSearchParams(location.search).get("project") === "1";
        if (pj) pj.hidden = !wantProj;
        var opm = $("#f5"); if (wantProj && opm && !opm.value) opm.value = T.note;
        if (opm && !opm.value && new URLSearchParams(location.search).get("set") === "1") opm.value = { nl: "Lichtpunt-set(s): graag met setkorting.", en: "Lighting point set(s): please apply the set discount.", de: "Lichtpunkt-Set(s): bitte mit Set-Rabatt." }[LANG];
        suggest(rows, by);
        var lines = [];
        list.innerHTML = rows.map(function (i) {
          var p = by[i.sku], line = p.p != null ? p.p * i.qty : null;
          lines.push(i.qty + "x " + nr(p) + " " + name(p) + (p.p != null ? " (" + eur(p.p) + ")" : " (" + T.req + ")"));
          return '<div class="qrow"><img src="' + (p.i ? "/img/p/" + p.i : "/img/blank.svg") + '" alt=""><div><a class="name" href="' + url(p) + '">' + esc(name(p)) + '</a><small>' + esc(nr(p)) + " · " + (p.p != null ? eur(p.p) + " " + (p.u === "set" ? T.set : T.each) : T.req) + '</small></div><input type="number" min="' + p.m + '" step="' + (p.m > 1 ? p.m : 1) + '" value="' + i.qty + '" data-sku="' + p.sku + '" aria-label="Aantal"><div class="line">' + (line != null ? eur(line) : T.req) + '</div><button class="rm" data-sku="' + p.sku + '" aria-label="' + T.rm + '">&times;</button></div>';
        }).join("");
        var R = som(rijen(rows, by)); tot.innerHTML = totHtml(R);
        if (hidden) hidden.value = lines.join("\n");
        if (totIn) totIn.value = eur(R.ex / 100) + ({ nl: " excl. btw, inclusief verzending ", en: " excl. VAT, including shipping ", de: " zzgl. MwSt., inklusive Versand " }[LANG]) + eur(R.ship / 100) + (R.korting ? " (" + TT.k + ": " + eur(R.korting / 100) + ")" : "") + (R.mastvracht ? "" : ", " + TT.vm);
        var ids = rows.filter(function (i) { return VARIANTS[i.sku]; }).map(function (i) { return VARIANTS[i.sku] + ":" + i.qty; });
        var allOk = ids.length === rows.length && !R.groot; // verzending masten: 170/210 euro per zending van 1 t/m 10 (26 nov 2026)
        var co = $("#q-checkout"); if (co) { co.hidden = !allOk; co.href = kassa(ids.join(","), R.code); }
        var cn = $("#q-chk-note"); if (cn) cn.hidden = allOk || !ids.length;
        $$("input[data-sku]", list).forEach(function (inp) { inp.addEventListener("change", function () { var v = norm(inp.value, by[inp.getAttribute("data-sku")].m); writeQ(readQ().map(function (x) { return x.sku === inp.getAttribute("data-sku") ? { sku: x.sku, qty: v } : x; })); draw(); }); });
        $$(".rm", list).forEach(function (b) { b.addEventListener("click", function () { writeQ(readQ().filter(function (x) { return x.sku !== b.getAttribute("data-sku"); })); draw(); }); });
      });
    };
    var ql = $("#q-link"); if (ql) ql.addEventListener("click", function () { meld("lijst-link", { plek: "offerte" }); kopieer(lijstLink(readQ()), LJ.ok); });
    var clear = $("#qclear"); if (clear) clear.addEventListener("click", function () { if (confirm(clear.getAttribute("data-confirm") || "?")) { writeQ([]); draw(); } });
    var pjb = $("#q-project-btn"); if (pjb) pjb.addEventListener("click", function () { var f = $("#f1"); if (f) f.focus(); });
    window.__qdraw = draw;
    var qa = $("#q-add"); if (qa) qa.addEventListener("click", function () { var v = ($("#q-sku").value || "").trim(), n = parseInt($("#q-qty").value, 10) || 1; byIndex(function (by) { var f = look(by, v); if (f) { addQ(f.sku, n, f.m); $("#q-sku").value = ""; draw(); } else toast(T.unknown); }); });
    var qs = $("#q-sku"); if (qs) qs.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); qa.click(); } });
    draw();
    if (form) form.addEventListener("submit", function () { try { sessionStorage.setItem("lp-verstuurd", "1"); } catch (e) {} });
  }
  /* ---- lijst uit een link (?lijst=LP-TU103:4,LP-VI504:4) in de winkelwagen zetten (25 dec 2026) ---- */
  (function () {
    var q = new URLSearchParams(location.search).get("lijst"); if (!q || $("#po")) return;
    var schoon = function () { try { var u = new URL(location.href); u.searchParams.delete("lijst"); history.replaceState(null, "", u.pathname + u.search + u.hash); } catch (e) {} };
    var gevraagd = leesLijst(q); if (!gevraagd.length) { schoon(); return; }
    byIndex(function (by) {
      var nieuw = passend(gevraagd, by), weg = gevraagd.filter(function (i) { return !by[i.sku]; }).map(function (i) { return i.sku; });
      schoon(); if (weg.length) toast(LJ.weg + weg.join(", ")); if (!nieuw.length) return;
      var toon = function () { badge(); if ($("#offerte")) { if (window.__qdraw) window.__qdraw(); } else cartOpen(true); };
      var oud = readQ().filter(function (i) { return by[i.sku]; });
      if (!oud.length || lijstCode(oud) === lijstCode(nieuw)) { writeQ(nieuw); toon(); return; }
      var d = document.createElement("div"); d.className = "lm";
      d.innerHTML = '<div class="lm-box" role="dialog" aria-modal="true" aria-label="' + LJ.t + '"><b>' + LJ.t + "</b><p>" + LJ.vr + "</p><ul>" + nieuw.slice(0, 6).map(function (i) { return "<li>" + i.qty + " &times; " + esc(name(by[i.sku])) + "</li>"; }).join("") + (nieuw.length > 6 ? "<li>+ " + (nieuw.length - 6) + "</li>" : "") + '</ul><button type="button" class="btn btn-buy" data-k="bij">' + LJ.bij + '</button><button type="button" class="btn" data-k="ver">' + LJ.ver + '</button><button type="button" class="lm-nee" data-k="nee">' + LJ.nee + "</button></div>";
      document.body.appendChild(d); $("button", d).focus();
      d.addEventListener("click", function (e) {
        var k = e.target === d ? "nee" : e.target.getAttribute("data-k"); if (!k) return; d.remove();
        if (k === "nee") return;
        if (k === "ver") writeQ(nieuw); else { var it = readQ(); nieuw.forEach(function (n) { var ex = it.filter(function (i) { return i.sku === n.sku; })[0]; if (ex) ex.qty += n.qty; else it.push(n); }); writeQ(it); }
        toon();
      });
      document.addEventListener("keydown", function f(e) { if (e.key === "Escape") { d.remove(); document.removeEventListener("keydown", f); } });
    });
  })();
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".lijst-add"); if (!b) return;
    e.preventDefault(); var l = leesLijst(b.getAttribute("data-lijst")); if (!l.length) return;
    var kq = b.parentNode.querySelector(".kw-q"), km = kq ? Math.max(1, Math.min(9999, parseInt(kq.value, 10) || 1)) : 1; if (km > 1) l.forEach(function (i) { i.qty *= km; });  // aantal naast de knop (koopwoordpagina's)
    meld("pakket-add", { pakket: b.getAttribute("data-pakket") || "", taal: LANG });
    byIndex(function (by) { var it = readQ(); passend(l, by).forEach(function (n) { var ex = it.filter(function (i) { return i.sku === n.sku; })[0]; if (ex) ex.qty += n.qty; else it.push(n); }); writeQ(it); if ($("#offerte")) { if (window.__qdraw) window.__qdraw(); } else cartOpen(true); });
  });

  /* ---- mijn lijsten: bewaard in deze browser ---- */
  (function () {
    var box = $("#mijn-lijsten"); if (!box) return;
    var K = "lp-lijsten", ML = { nl: { n: "Naam van de lijst, bv. Rijbak Jansen", s: "Winkelwagen bewaren", l: "In winkelwagen", w: "Verwijder", ok: "Lijst bewaard", leeg: "Uw winkelwagen is nog leeg", r: "regels", geen: "U heeft nog geen lijsten bewaard." }, en: { n: "Name of the list, e.g. Arena Jones", s: "Save cart", l: "Add to cart", w: "Remove", ok: "List saved", leeg: "Your cart is still empty", r: "lines", geen: "You have not saved any lists yet." }, de: { n: "Name der Liste, z. B. Reitplatz Meier", s: "Warenkorb speichern", l: "In den Warenkorb", w: "Entfernen", ok: "Liste gespeichert", leeg: "Ihr Warenkorb ist noch leer", r: "Zeilen", geen: "Sie haben noch keine Listen gespeichert." } }[LANG];
    var lees = function () { try { var x = JSON.parse(localStorage.getItem(K) || "[]"); return Array.isArray(x) ? x : []; } catch (e) { return []; } }, schrijf = function (x) { try { localStorage.setItem(K, JSON.stringify(x.slice(0, 30))); } catch (e) {} };
    var teken = function () {
      var x = lees();
      box.innerHTML = '<div class="ml-nieuw"><input id="ml-naam" maxlength="60" placeholder="' + ML.n + '" aria-label="' + ML.n + '"><button type="button" class="btn btn-sm" id="ml-ok">' + ML.s + "</button></div>" + (x.length ? "<ul>" + x.map(function (l, i) { return "<li><span><b>" + esc(l.n) + "</b><small>" + esc(l.d || "") + " · " + leesLijst(l.l).length + " " + ML.r + '</small></span><button type="button" class="btn btn-sm lijst-add" data-pakket="mijn-lijst" data-lijst="' + esc(l.l) + '">' + ML.l + '</button><a class="btn btn-sm" href="' + P + "/prijsopgave/?lijst=" + esc(l.l) + '">' + LJ.po + '</a><button type="button" class="ml-weg" data-i="' + i + '" aria-label="' + ML.w + '">&times;</button></li>'; }).join("") + "</ul>" : '<p class="muted">' + ML.geen + "</p>");
    };
    box.addEventListener("click", function (e) {
      if (e.target.id === "ml-ok") { var q = readQ(), n = ($("#ml-naam").value || "").trim(); if (!q.length) return toast(ML.leeg); if (!n) { $("#ml-naam").focus(); return; } var x = lees().filter(function (l) { return l.n !== n; }); x.unshift({ n: n, l: lijstCode(q), d: new Date().toLocaleDateString(LANG === "en" ? "en-GB" : LANG === "de" ? "de-DE" : "nl-NL") }); schrijf(x); meld("lijst-bewaard", {}); toast(ML.ok); teken(); }
      if (e.target.classList.contains("ml-weg")) { var y = lees(); y.splice(parseInt(e.target.getAttribute("data-i"), 10), 1); schrijf(y); teken(); }
    });
    teken();
  })();

  /* ---- prijsopgave (25 dec 2026) ---- */
  (function () {
    var po = $("#po"); if (!po) return;
    var X = JSON.parse(po.getAttribute("data-lab")), qs = new URLSearchParams(location.search), K = "lp-prijs", form = $("#po-form");
    var bewaard = {}; try { bewaard = JSON.parse(localStorage.getItem(K) || "{}") || {}; } catch (e) {}
    var uitLink = leesLijst(qs.get("lijst")), basis = uitLink.length ? uitLink : readQ(), eigen = !uitLink.length;
    var datum = function (d) { return d.toLocaleDateString(LANG === "en" ? "en-GB" : LANG === "de" ? "de-DE" : "nl-NL", { day: "numeric", month: "long", year: "numeric" }); };
    var twee = function (n) { return ("0" + n).slice(-2); };
    var maakNr = function () { var a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789", s = "", d = new Date(), r = new Uint32Array(4); if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(r); else for (var j = 0; j < 4; j++) r[j] = Math.random() * 1e9; for (var i = 0; i < 4; i++) s += a[r[i] % a.length]; return "LP-" + d.getFullYear() + twee(d.getMonth() + 1) + twee(d.getDate()) + "-" + s; };
    var nrDatum = function (n) { var m = /^LP-(20\d\d)(\d\d)(\d\d)-[A-HJ-NP-Z2-9]{4}$/.exec(n || ""); if (!m) return null; var d = new Date(+m[1], +m[2] - 1, +m[3]); return isNaN(d) || d.getMonth() !== +m[2] - 1 || d > new Date() ? null : d; };
    var geldigTot = function (d) { var e = new Date(d); e.setDate(e.getDate() + 14); return e; }, voorbij = function (d) { var e = geldigTot(d); e.setHours(23, 59, 59); return e < new Date(); };
    byIndex(function (by) {
      var items = passend(basis, by), weg = basis.filter(function (i) { return !by[i.sku]; }).map(function (i) { return i.sku; });
      $("#po-laden").hidden = true;
      if (!items.length) { $("#po-leeg").hidden = false; if (weg.length) { $("#po-leegm").hidden = false; $("#po-leegm").textContent = X.wegalles.replace("{l}", weg.join(", ")); $("#po-leeg .empty").hidden = true; } return; }
      po.hidden = false;
      var nr, dat, melding = [], linkNr = qs.get("nr"), ld = nrDatum(linkNr), code0 = lijstCode(items);
      if (ld && !voorbij(ld)) { nr = linkNr; dat = ld; }
      else {
        if (ld) melding.push(X.verlopen.replace("{nr}", linkNr).replace("{d}", datum(geldigTot(ld))));
        var bd = nrDatum(bewaard.nr); if (bewaard.lijst === code0 && bd && !voorbij(bd)) { nr = bewaard.nr; dat = bd; } else { nr = maakNr(); dat = nrDatum(nr) || new Date(); }
      }
      if (weg.length) melding.push(LJ.weg + weg.join(", "));
      var bewaar = function () { var v = {}; $$("[data-f]", form).forEach(function (i) { v[i.getAttribute("data-f")] = i.value; }); try { localStorage.setItem(K, JSON.stringify({ nr: nr, lijst: lijstCode(items), v: v })); } catch (e) {} };
      if (bewaard.v) $$("[data-f]", form).forEach(function (i) { var w = bewaard.v[i.getAttribute("data-f")]; if (w && i.getAttribute("data-f") !== "land") i.value = w; });
      if (qs.get("ref") && !$("#po-ref").value) $("#po-ref").value = qs.get("ref").slice(0, 80);
      var land = $("#po-land");
      var link = function () { var R = som(rijen(items, by)); return location.origin + P + "/prijsopgave/?lijst=" + lijstCode(items) + "&nr=" + nr + "&t=" + R.ex; };
      var teken = function () {
        var R = som(rijen(items, by)), nl = land.value === "NL", vast = R.vraag === 0, bestel = nl && vast && R.mastvracht && !R.groot;
        var t0 = parseInt(qs.get("t"), 10), m2 = melding.slice();
        if (nr === linkNr && nl && t0 && t0 !== R.ex && lijstCode(items) === code0) m2.push(X.anders.replace("{o}", eur(t0 / 100)).replace("{n}", eur(R.ex / 100)));
        var mb = $("#po-melding"); mb.hidden = !m2.length; mb.innerHTML = m2.map(function (x) { return "<p>" + esc(x) + "</p>"; }).join("");
        $("#po-nr").textContent = nr; $("#po-dat").textContent = datum(dat); $("#po-tot").textContent = datum(geldigTot(dat));
        var g = function (id) { return ($("#po-" + id).value || "").trim(); }, voor = [g("bedrijf"), g("naam"), g("straat"), [g("postcode"), g("plaats")].filter(Boolean).join(" "), nl ? "" : land.options[land.selectedIndex].text].filter(Boolean);
        $("#po-voor").innerHTML = voor.length ? voor.map(esc).join("<br>") : '<span class="po-hint">' + X.voorleeg + "</span>";
        $("#po-refr").hidden = !g("ref"); $("#po-refv").textContent = g("ref");
        $("#po-rijen").innerHTML = items.filter(function (i) { return by[i.sku].p != null; }).map(function (i) { var p = by[i.sku];
          return '<tr><td class="f"><img src="' + (p.i ? "/img/p/" + p.i : "/img/blank.svg") + '" alt="" width="52" height="52"></td><td class="n"><a href="' + url(p) + '">' + esc(name(p)) + "</a><small>" + X.art + " " + esc(nr2(p)) + '</small><small class="ps">' + eur(p.p) + " " + X.stuk + '</small></td><td class="q"><input type="number" min="' + p.m + '" step="' + (p.m > 1 ? p.m : 1) + '" value="' + i.qty + '" data-sku="' + p.sku + '" aria-label="' + X.aantal + ": " + esc(name(p)) + '"><span>' + i.qty + '</span></td><td class="s">' + eur(p.p) + '</td><td class="r">' + eur(p.p * i.qty) + "</td></tr>"; }).join("");
        var vr = items.filter(function (i) { return by[i.sku].p == null; }), vb = $("#po-vraag"); vb.hidden = !vr.length;
        vb.innerHTML = vr.length ? "<b>" + X.vraag + "</b><ul>" + vr.map(function (i) { return "<li>" + i.qty + " &times; " + esc(name(by[i.sku])) + " (" + esc(nr2(by[i.sku])) + ")</li>"; }).join("") + "</ul>" : "";
        $("#po-totaal").innerHTML = totHtml(R, !nl);
        $("#po-lev").textContent = !nl ? X.buiten : R.masten ? (R.mastvracht ? X.levmast : X.mastveel) : X.lev;
        $("#po-niet").hidden = !R.masten;
        $("#po-groot").hidden = !(R.groot || R.som - R.korting >= 250000 || R.masten >= 20);
        var ids = items.map(function (i) { return VARIANTS[i.sku] ? VARIANTS[i.sku] + ":" + i.qty : null; }), kan = bestel && ids.every(Boolean), pay = $("#po-pay");
        [pay, $("#po-pay2")].forEach(function (a) { a.hidden = !kan; if (kan) a.href = kassa(ids.join(","), R.code); });
        $("#po-akkoord").hidden = !bestel; $("#po-akkoord").disabled = !bestel; $("#po-akuitleg").hidden = !bestel;
        var vr0 = !nl || !R.mastvracht, ga = $("#po-geenak"); ga.hidden = bestel; ga.textContent = vr0 || !vast ? X.gmet.replace("{w}", X.gw[vr0 && !vast ? 2 : vr0 ? 0 : 1]) : X.ggroot;
        var at = adapterTekort(items), ab = $("#po-adap"); ab.hidden = !at; if (at) { $("span", ab).textContent = X.adap; $("button", ab).textContent = at === 1 ? X.adap1 : X.adapk.replace("{n}", at); }
        /* taalkeuze houdt de lijst vast */
        $$('a[href^="/prijsopgave/"],a[href^="/en/prijsopgave/"],a[href^="/de/prijsopgave/"]').forEach(function (a) { if (!a._u) a._u = a.getAttribute("href").split("?")[0]; if (a._u === P + "/prijsopgave/") return; a.setAttribute("href", a._u + (eigen ? "" : "?lijst=" + lijstCode(items) + "&nr=" + nr + "&t=" + R.ex)); });
        $("#po-kop").textContent = nl ? eur(R.ex / 100) : eur((R.som - R.korting) / 100); $("#po-kopi").textContent = nl ? (R.mastvracht ? X.incl : X.inclmast).replace("{i}", eur(R.inc / 100)) : X.buitenkort;
        var regels = items.map(function (i) { var p = by[i.sku]; return i.qty + "x " + nr2(p) + " " + p.nl + (p.p != null ? " (" + eur(p.p) + ")" : " (op aanvraag)"); }), d1 = "", d2 = "";
        regels.forEach(function (x) { if (!d2 && (d1 + x).length < 2800) d1 += x + "\n"; else d2 += x + "\n"; });
        $("#po-artikelen").value = d1.trim(); var h2 = $("#po-artikelen2"); h2.value = d2.trim(); h2.disabled = !d2;
        $("#po-totaalv").value = (nl ? "Totaal excl. btw " + eur(R.ex / 100) + ", btw " + eur(R.btw / 100) + ", incl. btw " + eur(R.inc / 100) + ", waarvan verzending " + eur(R.ship / 100) : "Totaal excl. btw en verzending " + eur((R.som - R.korting) / 100)) + (R.korting ? ", setkorting " + eur(R.korting / 100) : "") + (R.mastvracht ? "" : ", vracht masten nog te bepalen");
        $("#po-nummerv").value = nr; $("#po-linkv").value = link();
      };
      var nieuw = function () { nr = maakNr(); dat = nrDatum(nr) || new Date(); melding = []; if (eigen) writeQ(items); teken(); bewaar(); };
      $("#po-rijen").addEventListener("change", function (e) {
        var s = e.target.getAttribute("data-sku"); if (!s) return; var v = parseInt(e.target.value, 10);
        items = v === 0 ? items.filter(function (i) { return i.sku !== s; }) : items.map(function (i) { return i.sku === s ? { sku: s, qty: norm(v, by[s].m) } : i; });
        if (!items.length) { location.href = P + "/prijsopgave/"; return; }
        nieuw();
      });
      $("#po-adap button").addEventListener("click", function () {
        var at = adapterTekort(items), ex = items.filter(function (i) { return i.sku === "LP-VI520"; })[0]; if (!at) return;
        if (ex) ex.qty += at; else { var plek = items.map(function (i) { return /^LP-VI5/.test(i.sku); }).lastIndexOf(true); items = items.slice(0, plek + 1).concat([{ sku: "LP-VI520", qty: at }], items.slice(plek + 1)); }
        nieuw();
      });
      /* Enter in een veld verstuurt niets: alleen een klik op een knop doet dat */
      form.addEventListener("keydown", function (e) { if (e.key === "Enter" && /^(INPUT|SELECT)$/.test(e.target.tagName)) e.preventDefault(); });
      $("#po-wis").addEventListener("click", function () { $$("[data-f]", form).forEach(function (i) { i.value = i.tagName === "SELECT" ? "NL" : ""; }); $("#po-opm").value = ""; teken(); bewaar(); toast(X.gewist); });
      form.addEventListener("input", function () { teken(); bewaar(); });
      $("#po-print").addEventListener("click", function () { meld("prijsopgave-druk", { taal: LANG }); var t = document.title; document.title = nr + " Lichtplein"; window.print(); setTimeout(function () { document.title = t; }, 1500); });
      $("#po-link").addEventListener("click", function () { meld("lijst-link", { plek: "prijsopgave" }); kopieer(link(), LJ.ok); });
      $("#po-wagen").hidden = eigen; $("#po-wagen").addEventListener("click", function () { writeQ(items); eigen = true; this.hidden = true; cartOpen(true); });
      $$("[data-soort]", form).forEach(function (b) { b.addEventListener("click", function () {
        var s = b.getAttribute("data-soort"), ak = s === "akkoord", groot = !$("#po-groot").hidden;
        $$("[data-ak]", form).forEach(function (i) { i.required = ak; });
        $("#po-aanvraag").value = (ak ? "Akkoord op prijsopgave " : groot ? "Projectprijs gevraagd bij prijsopgave " : "Offerte op naam gevraagd bij prijsopgave ") + nr;
        form.querySelector('[name="_subject"]').value = (ak ? "Bestelling op factuur " : groot ? "Projectprijs " : "Offerte ") + nr + " via lichtplein.nl";
      }); });
      form.addEventListener("submit", function () { if (!$("#po-aanvraag").value) $("#po-aanvraag").value = "Offerte op naam gevraagd bij prijsopgave " + nr; bewaar(); try { if (eigen) sessionStorage.setItem("lp-verstuurd", "1"); } catch (e) {} meld(/^Akkoord/.test($("#po-aanvraag").value) ? "prijsopgave-akkoord" : "prijsopgave-offerte", { taal: LANG }); });
      teken(); bewaar(); meld("prijsopgave-maak", { taal: LANG, bron: eigen ? "winkelwagen" : "link" });
    });
    function nr2(p) { return p.c || p.sku; }
  })();

  /* ---- projectpakketten: maat, uitvoering en aantal kiezen (25 dec 2026) ---- */
  (function () {
    var D = window.LP_PAK, box = $("#pak"); if (!D || !box) return;
    var keus = D.begin.slice(), n = D.n ? D.n.begin : 1, m2 = D.m2 ? D.m2.begin : 0;
    var teken = function () {
      var V = D.v[keus.join("|")]; if (!V) { /* combinatie bestaat niet: eerste passende bij de laatste keuze */ return; }
      var lijst = V.l.map(function (x) { return { sku: x[0], qty: x[1] * n }; });
      $$("[data-dim]", box).forEach(function (b) { var on = keus[+b.getAttribute("data-dim")] === b.getAttribute("data-w"); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      var veel = D.n && n > D.n.max, R = som(lijst.map(function (i) { var it = D.items[i.sku]; return { sku: i.sku, q: i.qty, p: it.p, v: it.v }; }));
      $("#pak-rijen").innerHTML = lijst.map(function (i) { var it = D.items[i.sku]; return "<tr><td>" + i.qty + "&times;</td><td><a href=\"" + it.u + "\">" + esc(it.n) + "</a><small>" + esc(it.c) + "</small></td><td>" + eur(it.p * i.qty) + "</td></tr>"; }).join("");
      $("#pak-tot").innerHTML = totHtml(R);
      var h = $("#pak-kop"); if (h) h.textContent = D.n ? n + " " + (n === 1 ? V.t1 : V.t) : V.t;
      var lx = $("#pak-lux"); if (lx) { var opp = D.m2 ? m2 : V.m2; lx.innerHTML = D.pad ? D.pad.replace("{a}", n * V.af[0]).replace("{b}", n * V.af[1]).replace("{c}", V.af[0]).replace("{d}", V.af[1]) : V.lm && opp ? D.lux.replace("{x}", Math.round(V.lm * n * D.f / opp)).replace("{m}", new Intl.NumberFormat(LANG === "en" ? "en-GB" : "nl-NL").format(opp)) : ""; }
      var nt = $("#pak-noot"); if (nt) { nt.innerHTML = V.noot || ""; nt.hidden = !V.noot; }
      if (D.n) { $("#pak-n").value = n; $$("[data-n]", box).forEach(function (b) { b.classList.toggle("on", +b.getAttribute("data-n") === n); }); }
      var pl = $("#pak-plan"); if (pl) { var s = D.plan && D.plan[V.pl || Math.min(n, D.n.max)]; if (s) pl.innerHTML = s; }
      $("#pak-veel").hidden = !veel;
      var add = $("#pak-add"); add.setAttribute("data-lijst", lijstCode(lijst)); add.setAttribute("data-pakket", D.id);
      $("#pak-po").href = P + "/prijsopgave/?lijst=" + lijstCode(lijst); $("#pak-po").classList.toggle("btn-buy", !!veel);
    };
    box.addEventListener("click", function (e) {
      var b = e.target.closest("[data-dim],[data-n],[data-stap]"); if (!b) return;
      if (b.hasAttribute("data-dim")) keus[+b.getAttribute("data-dim")] = b.getAttribute("data-w");
      else if (b.hasAttribute("data-n")) n = +b.getAttribute("data-n");
      else n = Math.max(1, n + +b.getAttribute("data-stap"));
      teken();
    });
    var ni = $("#pak-n"); if (ni) ni.addEventListener("change", function () { n = Math.min(999, Math.max(1, parseInt(ni.value, 10) || 1)); teken(); });
    var mi = $("#pak-m2"); if (mi) mi.addEventListener("input", function () { m2 = Math.max(0, parseInt(mi.value, 10) || 0); teken(); });
    teken();
  })();

  /* ---- /masten/: hoogte en kleur kiezen in het eerste scherm ---- */
  (function () {
    var D = window.LP_MAST, box = $("#mk"); if (!D || !box) return;
    var h = "6", k = "b", n = 1, inp = $("#mk-n");
    var teken = function () {
      var it = D[h + k];
      $$("[data-h]", box).forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-h") === h); b.setAttribute("aria-pressed", b.getAttribute("data-h") === h); });
      $$("[data-k]", box).forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-k") === k); b.setAttribute("aria-pressed", b.getAttribute("data-k") === k); });
      var R = som([{ sku: it.s, q: n, p: it.p, v: it.v }]); inp.value = n;
      $("#mk-p").textContent = eur(it.p); $("#mk-img").src = it.i; $("#mk-img").alt = it.n; $("#mk-meer").href = it.u;
      $("#mk-tot").innerHTML = totHtml(R); $("#mk-veel").hidden = n <= 10;
      $("#mk-add").setAttribute("data-lijst", it.s + ":" + n); $("#mk-po").href = P + "/prijsopgave/?lijst=" + it.s + ":" + n;
    };
    box.addEventListener("click", function (e) { var b = e.target.closest("[data-h],[data-k],[data-stap]"); if (!b) return; if (b.hasAttribute("data-h")) h = b.getAttribute("data-h"); else if (b.hasAttribute("data-k")) k = b.getAttribute("data-k"); else n = Math.max(1, n + +b.getAttribute("data-stap")); teken(); });
    inp.addEventListener("change", function () { n = Math.min(999, Math.max(1, parseInt(inp.value, 10) || 1)); teken(); });
    teken();
  })();

  /* ---- korte aanvraag op lege offertelijst (27 nov 2026) ---- */
  var qk = $("#qkort"); if (qk) qk.addEventListener("submit", function () { try { if (window.umami && umami.track) umami.track("offerte-kort", { taal: LANG }); } catch (e) {} });
  /* ---- rem tegen scripts: formulier binnen 3 s na laden of met gevuld controleveld gaat niet weg en telt niet mee ---- */
  var T0 = Date.now();
  window.addEventListener("submit", function (e) {
    var f = e.target; if (!f || !/formsubmit\.co|formulier\.1v1battles\.com/.test(f.getAttribute("action") || "")) return;
    var h = f.querySelector('input[name="_honey"]');
    if (Date.now() - T0 < 3000 || (h && h.value)) { e.preventDefault(); e.stopImmediatePropagation(); }
  }, true);
  if (new URLSearchParams(location.search).get("verzonden")) { var n = $("#verzonden"); if (n) n.hidden = false; }

  /* ---- beweging: sterrenveld, parallax, tilt, stagger ---- */
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var cv = $(".hero .stars");
  if (cv && !reduce && cv.getContext) {
    var ctx = cv.getContext("2d"), pts = [], W, H, mx = -1, my = -1;
    var size = function () { W = cv.width = cv.offsetWidth * devicePixelRatio; H = cv.height = cv.offsetHeight * devicePixelRatio; };
    size(); window.addEventListener("resize", size);
    for (var i = 0; i < 90; i++) pts.push({ x: Math.random(), y: Math.random(), r: Math.random() * 1.6 + .4, vx: (Math.random() - .5) * .00025, vy: (Math.random() - .5) * .00025, a: Math.random() * Math.PI * 2 });
    cv.parentNode.addEventListener("mousemove", function (e) { var b = cv.getBoundingClientRect(); mx = (e.clientX - b.left) / b.width; my = (e.clientY - b.top) / b.height; });
    cv.parentNode.addEventListener("mouseleave", function () { mx = my = -1; });
    var t = 0, draw = function () {
      t += .016; ctx.clearRect(0, 0, W, H);
      if (mx >= 0) { var g = ctx.createRadialGradient(mx * W, my * H, 0, mx * W, my * H, W * .22); g.addColorStop(0, "rgba(61,139,255,.16)"); g.addColorStop(1, "rgba(61,139,255,0)"); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); }
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i]; p.x += p.vx; p.y += p.vy; if (p.x < 0 || p.x > 1) p.vx *= -1; if (p.y < 0 || p.y > 1) p.vy *= -1;
        var tw = .55 + .45 * Math.sin(t * 1.3 + p.a);
        ctx.beginPath(); ctx.arc(p.x * W, p.y * H, p.r * devicePixelRatio, 0, Math.PI * 2); ctx.fillStyle = "rgba(127,208,255," + (tw * .8) + ")"; ctx.shadowColor = "rgba(61,139,255,.9)"; ctx.shadowBlur = 8 * devicePixelRatio; ctx.fill();
        for (var j = i + 1; j < pts.length; j++) { var q = pts[j], dx = (p.x - q.x) * W, dy = (p.y - q.y) * H, d = dx * dx + dy * dy, lim = (110 * devicePixelRatio) * (110 * devicePixelRatio); if (d < lim) { ctx.shadowBlur = 0; ctx.strokeStyle = "rgba(61,139,255," + (.18 * (1 - d / lim)) + ")"; ctx.lineWidth = devicePixelRatio; ctx.beginPath(); ctx.moveTo(p.x * W, p.y * H); ctx.lineTo(q.x * W, q.y * H); ctx.stroke(); } }
      }
      if (document.visibilityState === "visible" && cv.getBoundingClientRect().bottom > 0) requestAnimationFrame(draw); else setTimeout(function () { requestAnimationFrame(draw); }, 400);
    };
    requestAnimationFrame(draw);
  }
  var par = $("[data-parallax] .hero-cards");
  if (par && !reduce) {
    var hero = $(".hero");
    hero.addEventListener("mousemove", function (e) { var b = hero.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5; par.style.transform = "perspective(900px) rotateY(" + (x * 7) + "deg) rotateX(" + (-y * 7) + "deg) translate3d(" + (x * 10) + "px," + (y * 10) + "px,0)"; });
    hero.addEventListener("mouseleave", function () { par.style.transform = ""; });
  }
  if (!reduce) $$(".tilt").forEach(function (el) {
    el.addEventListener("mousemove", function (e) { var b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width - .5, y = (e.clientY - b.top) / b.height - .5; el.style.setProperty("--ry", (x * 10) + "deg"); el.style.setProperty("--rx", (-y * 10) + "deg"); });
    el.addEventListener("mouseleave", function () { el.style.setProperty("--ry", "0deg"); el.style.setProperty("--rx", "0deg"); });
  });
  $$(".grid, .series, .tiles, .steps, .serie-list").forEach(function (g) { Array.prototype.forEach.call(g.children, function (c, i) { c.style.setProperty("--i", i % 12); if (!c.classList.contains("rv")) c.classList.add("rv"); }); });

  /* ---- marquee: pauzeren (touch, toetsenbord, knop) ---- */
  $$(".marquee").forEach(function (m) {
    var kids = Array.prototype.slice.call(m.querySelector(".track").children), half = kids.length / 2;
    kids.slice(half).forEach(function (c) { c.setAttribute("aria-hidden", "true"); c.setAttribute("tabindex", "-1"); });
    m.addEventListener("touchstart", function () { m.classList.add("paused"); }, { passive: true });
  });
  var mqb = $(".mq-pause");
  if (mqb) mqb.addEventListener("click", function () { var on = !$(".marquee").classList.contains("paused"); $$(".marquee").forEach(function (m) { m.classList.toggle("paused", on); }); mqb.setAttribute("aria-pressed", on); mqb.textContent = on ? mqb.getAttribute("data-play") : mqb.getAttribute("data-pause"); });

  /* ---- filters: aria ---- */
  var ftb = $(".filter-toggle"); if (ftb) ftb.addEventListener("click", function () { ftb.setAttribute("aria-expanded", $(".filters").classList.contains("open")); });

  /* ---- reveal ---- */
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } }); }, { rootMargin: "0px 0px 20% 0px" });
    $$(".rv").forEach(function (el) { io.observe(el); });
    // vangnet: alles wat in beeld staat altijd tonen, ook als de observer laat of niet vuurt
    var sweep = function () { $$(".rv:not(.in)").forEach(function (el) { var r = el.getBoundingClientRect(); if (r.top < innerHeight && r.bottom > 0) { el.classList.add("in"); io.unobserve(el); } }); };
    addEventListener("scroll", sweep, { passive: true }); addEventListener("load", sweep); setTimeout(sweep, 900); setTimeout(sweep, 2500);
  } else { $$(".rv").forEach(function (el) { el.classList.add("in"); }); }

  /* ---- teller ---- */
  $$("[data-count]").forEach(function (el) {
    var to = parseInt(el.getAttribute("data-count"), 10), suf = el.getAttribute("data-suffix") || "", t0 = null;
    var tick = function (ts) { if (!t0) t0 = ts; var k = Math.min(1, (ts - t0) / 1400); var v = Math.round(to * (1 - Math.pow(1 - k, 3))); el.textContent = v.toLocaleString(LOC) + suf; if (k < 1) requestAnimationFrame(tick); };
    if ("IntersectionObserver" in window) { var o = new IntersectionObserver(function (es) { if (es[0].isIntersecting) { requestAnimationFrame(tick); o.disconnect(); } }); o.observe(el); } else el.textContent = to + suf;
  });
  // ---------------------------------------------------------------- lichtpunt-sets (26 nov 2026)
  (function () {
    var D = window.LP_SETS, box = $("#lpset"); if (!D || !box) return;
    var lab = {}; try { lab = JSON.parse(box.getAttribute("data-lab") || "{}"); } catch (e) {}
    var st = { mast: D.mast[0] || null, arm: null, kast: D.kast[0], n: 1 }, nIn = $("#lps-n");
    function ht() { return st.mast ? D.h[st.mast] : null; }
    function armOk(s) { var h = ht(); return !h || (D.arm[String(h)] || []).indexOf(s) >= 0; }
    if (st.mast) st.arm = (D.arm[String(ht())] || [])[0] || null;
    function lines() {
      if (!st.mast || !st.arm) return null;
      var k = st.kast === "LP-NX101" ? 2 : 1;
      return [[st.mast, 1], [st.arm, 1], [D.adap.indexOf(st.arm) >= 0 ? D.adapter : null, 1], [st.kast, 1], [D.zek, k], [D.kop, k], [D.aard, 1]].filter(function (x) { return x[0] && D.items[x[0]]; });
    }
    function draw() {
      $$(".lps-opt[data-mast]", box).forEach(function (b) { var on = b.getAttribute("data-mast") === st.mast; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
      $$(".lps-opt[data-arm]", box).forEach(function (b) { var s = b.getAttribute("data-arm"); b.hidden = !armOk(s); b.classList.toggle("on", s === st.arm); b.setAttribute("aria-pressed", s === st.arm); });
      $$("[data-kast]", box).forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-kast") === st.kast); });
      var an = $("#lps-armnote"); if (an && lab.arm6) { if (!an.getAttribute("data-def")) an.setAttribute("data-def", an.textContent); an.textContent = ht() === 6 ? lab.arm6 : an.getAttribute("data-def"); }
      var L = lines(), wrap = $("#lps-lines"), tot = $("#lps-tot"), ship = $("#lps-ship"), buy = $("#lps-buy"), q = $("#lps-quote"), veel = $("#lps-veel");
      if (!L) { wrap.innerHTML = '<p class="soft">' + esc(lab.kies || "") + "</p>"; tot.innerHTML = ""; ship.textContent = ""; buy.hidden = true; q.disabled = true; veel.hidden = true; return; }
      var sum = 0;
      wrap.innerHTML = '<table class="lps-tab">' + L.map(function (x) { var it = D.items[x[0]], line = it.p * x[1]; sum += line; return "<tr><td>" + x[1] + "&times;</td><td><a href=\"" + it.u + "\">" + esc(it.k) + "</a><small>" + esc(it.c) + "</small></td><td>" + eur(line) + "</td></tr>"; }).join("") + "</table>";
      var n = st.n, reg = function (m) { return som(L.map(function (x) { return { sku: x[0], q: x[1] * m, p: D.items[x[0]].p, v: D.items[x[0]].v }; })); };
      var R1 = reg(1), R = reg(n), disc = R1.korting / 100, per = (R1.som - R1.korting) / 100;
      tot.innerHTML = "<div><span>" + esc(lab.sum) + "</span><s>" + eur(sum) + "</s></div><div class=\"k\"><span>" + esc(lab.korting) + "</span><b>&minus; " + eur(disc) + "</b></div><div class=\"p\"><span>" + esc(lab.per) + "</span><b>" + eur(per) + "</b></div>" + (n > 1 ? "<div class=\"t\"><span>" + n + " &times; " + esc(lab.tot) + "</span><b>" + eur(per * n) + "</b></div>" : "");
      ship.textContent = n > D.max ? "" : (lab.ship || "").replace("{v}", eur(R.ship / 100)).replace("{d}", verzendTekst(R)).replace("{t}", eur(R.ex / 100)).replace("{i}", eur(R.inc / 100));
      var po = $("#lps-po"); if (po) { po.hidden = n > D.max; po.href = P + "/prijsopgave/?lijst=" + lijstCode(L.map(function (x) { return { sku: x[0], qty: x[1] * n }; })); }
      var many = n > D.max; veel.hidden = !many;
      var ids = L.map(function (x) { return VARIANTS[x[0]] ? VARIANTS[x[0]] + ":" + (x[1] * n) : null; });
      var ok = ids.every(Boolean) && !many;
      buy.hidden = !ok; if (ok) buy.href = kassa(ids.join(","), D.code);
      q.disabled = false;
    }
    box.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-mast],[data-arm],[data-kast]"); if (!b) return;
      if (b.hasAttribute("data-mast")) { st.mast = b.getAttribute("data-mast"); if (!st.arm || !armOk(st.arm)) st.arm = (D.arm[String(ht())] || [])[0] || null; }
      else if (b.hasAttribute("data-arm")) st.arm = b.getAttribute("data-arm");
      else st.kast = b.getAttribute("data-kast");
      draw();
    });
    function setN(v) { st.n = Math.max(1, parseInt(v, 10) || 1); if (nIn) nIn.value = st.n; draw(); }
    if (nIn) nIn.addEventListener("change", function () { setN(nIn.value); });
    var mi = $("#lps-min"), pl = $("#lps-plus");
    if (mi) mi.addEventListener("click", function () { setN(st.n - 1); });
    if (pl) pl.addEventListener("click", function () { setN(st.n + 1); });
    var qb = $("#lps-quote");
    if (qb) qb.addEventListener("click", function () {
      var L = lines(); if (!L) return;
      var it = readQ();
      L.forEach(function (x) { var qty = x[1] * st.n, ex = it.filter(function (i) { return i.sku === x[0]; })[0]; if (ex) ex.qty += qty; else it.push({ sku: x[0], qty: qty }); });
      writeQ(it); toast(T.added);
      location.href = P + "/offerte/?" + (st.n > D.max ? "project=1" : "set=1");
    });
    draw();
  })();

  // ---------------------------------------------------------------- lichtscan (10 dec 2026)
  (function () {
    var D = window.LP_SCAN, box = $("#lsc"); if (!D || !box) return;
    var N = {}, num = function (v, d) { v = parseFloat(String(v).replace(",", ".")); return isNaN(v) ? d : v; };
    var qs = new URLSearchParams(location.search);
    D.forEach(function (x) { N[x.k] = Math.max(0, parseInt(qs.get(x.k), 10) || 0); });
    ["u", "d", "e"].forEach(function (k) { var v = qs.get(k), el = $("#lsc-" + k); if (v && el) el.value = v; });
    function fmt(v, dec) { return new Intl.NumberFormat("nl-NL", { maximumFractionDigits: dec || 0, minimumFractionDigits: dec || 0 }).format(v); }
    function calc() {
      var u = Math.min(24, Math.max(1, num($("#lsc-u").value, 10))), d = Math.min(7, Math.max(1, num($("#lsc-d").value, 5)));
      var pr = Math.max(0, num($("#lsc-e").value, 0.25)), mo = Math.max(0, num($("#lsc-m").value, 0)), h = u * d * 52;
      var r = { h: h, pr: pr, kOld: 0, kNew: 0, mat: 0, mon: 0, n: 0, lines: [] };
      D.forEach(function (x) {
        var n = N[x.k] || 0; if (!n) return;
        r.n += n; r.kOld += x.w * n * h / 1000; r.kNew += x.wn * n * h / 1000;
        var q = n * x.n; r.mat += q * x.p; r.mon += n * mo;
        r.lines.push({ x: x, n: n, q: q });
      });
      r.save = (r.kOld - r.kNew) * pr; r.cost = r.mat + r.mon; r.pay = r.save > 0 ? r.cost / r.save * 12 : 0;
      return r;
    }
    function draw() {
      $$("[data-k]", box).forEach(function (i) { i.value = N[i.getAttribute("data-k")] || 0; });
      var r = calc(), out = $("#lsc-out"), qb = $("#lsc-quote"), sum = $("#lsc-sum");
      if (!r.n) { out.innerHTML = '<p class="soft">Vul links het aantal armaturen in.</p>'; qb.disabled = true; if (sum) sum.value = ""; return; }
      var pay = r.pay < 1 ? "minder dan 1 maand" : fmt(Math.ceil(r.pay)) + (Math.ceil(r.pay) === 1 ? " maand" : " maanden");
      var big = r.kOld >= 50000 ? '<p class="lsc-plicht">Uw verlichting alleen verbruikt al meer dan 50.000 kWh per jaar. U valt daarmee onder de energiebesparingsplicht.</p>'
        : (r.pay <= 60 ? '<p class="lsc-plicht">Terugverdientijd binnen 5 jaar: valt uw bedrijf onder de energiebesparingsplicht, dan bent u verplicht deze ombouw uit te voeren.</p>' : "");
      out.innerHTML = '<div class="lsc-big"><span>Besparing per jaar</span><b>&euro; ' + fmt(r.save) + '</b></div>' +
        '<div class="lps-tot"><div><span>Verbruik nu</span><b>' + fmt(r.kOld) + ' kWh</b></div><div><span>Verbruik met LED</span><b>' + fmt(r.kNew) + ' kWh</b></div>' +
        '<div><span>Minder stroom</span><b>' + fmt((1 - r.kNew / r.kOld) * 100) + '%</b></div>' +
        '<div><span>Materiaal' + (r.mon ? " en montage" : "") + '</span><b>' + eur(r.cost) + '</b></div>' +
        '<div class="p"><span>Terugverdiend in' + (r.mon ? "" : " (materiaal)") + '</span><b>' + pay + '</b></div><div><span>Netto over 10 jaar</span><b>&euro; ' + fmt(r.save * 10 - r.cost) + '</b></div></div>' + big +
        '<table class="lps-tab">' + r.lines.map(function (l) { return "<tr><td>" + l.q + "&times;</td><td><a href=\"" + l.x.u + "\">" + esc(l.x.pn) + "</a><small>" + esc(l.x.c) + "</small></td><td>" + eur(l.q * l.x.p) + "</td></tr>"; }).join("") + "</table>";
      qb.disabled = false;
      if (sum) sum.value = r.lines.map(function (l) { return l.n + " x " + l.x.naam + " -> " + l.q + " x " + l.x.c + " " + l.x.pn; }).join("\n") +
        "\nBranduren per jaar: " + fmt(r.h) + ", stroomprijs " + r.pr + "\nVerbruik nu " + fmt(r.kOld) + " kWh, met LED " + fmt(r.kNew) + " kWh\nBesparing per jaar EUR " + fmt(r.save) + ", materiaal EUR " + fmt(r.mat, 2) + ", terugverdiend in " + pay;
    }
    box.addEventListener("click", function (ev) {
      var b = ev.target.closest("[data-min],[data-plus]"); if (!b) return;
      var k = b.getAttribute("data-min") || b.getAttribute("data-plus"), st = b.hasAttribute("data-plus") ? 1 : -1;
      N[k] = Math.max(0, (N[k] || 0) + st); draw();
    });
    box.addEventListener("input", function (ev) {
      var i = ev.target; if (i.hasAttribute("data-k")) N[i.getAttribute("data-k")] = Math.max(0, parseInt(i.value, 10) || 0);
      var r = calc(), out = $("#lsc-out"); if (out) draw();
    });
    $("#lsc-u") && ["#lsc-u", "#lsc-d", "#lsc-e", "#lsc-m"].forEach(function (s) { $(s).addEventListener("input", draw); });
    var qb = $("#lsc-quote");
    if (qb) qb.addEventListener("click", function () {
      var r = calc(); if (!r.n) return;
      var it = readQ();
      r.lines.forEach(function (l) { var ex = it.filter(function (i) { return i.sku === l.x.sku; })[0]; if (ex) ex.qty += l.q; else it.push({ sku: l.x.sku, qty: l.q }); });
      writeQ(it); toast(T.added);
      location.href = P + "/offerte/?project=1";
    });
    draw();
  })();

})();
