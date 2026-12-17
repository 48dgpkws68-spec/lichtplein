/* Homepage: productkaarten, bespaarcalculator, aanvraagformulier. Winkelwagen zelf staat in app.js (window.LPcart). */
(function () {
  "use strict";
  var D = window.LP_HOME; if (!D) return;
  var T = D.lab, MAX = 100;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
  function eur(v, d) { return new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR", maximumFractionDigits: d, minimumFractionDigits: d }).format(v); }
  function num(v, d) { return new Intl.NumberFormat(T.loc, { maximumFractionDigits: d || 0, minimumFractionDigits: d || 0 }).format(v); }
  function wish(txt) { var f = $("#hf5"); if (f && f.value.indexOf(txt) < 0) f.value = txt + (f.value ? "\n" + f.value : ""); }
  $$("[data-add]").forEach(function (b) { b.addEventListener("click", function () { window.LPcart.add(b.getAttribute("data-add"), 1); }); });
  $$(".h-pc").forEach(function (c) {
    var inp = $("input", c), hint = $(".h-proj-hint", c), sku = c.getAttribute("data-sku");
    function upd() {
      var v = Math.max(1, Math.min(9999, parseInt(inp.value, 10) || 1)); inp.value = v;
      hint.hidden = v < 50; hint.innerHTML = v >= MAX ? T.hint : T.nog.replace("{n}", MAX - v);
      var a = $("a", hint); if (a) a.addEventListener("click", function () { wish(v + " x " + $("h3", c).textContent + " (" + sku + ")"); });
    }
    $$("[data-step]", c).forEach(function (b) { b.addEventListener("click", function () { inp.value = (parseInt(inp.value, 10) || 1) + +b.getAttribute("data-step"); upd(); }); });
    inp.addEventListener("change", upd);
    $(".h-add", c).addEventListener("click", function () { upd(); window.LPcart.add(sku, +inp.value); });
  });
  var cur = "hal", N = $("#c-n"), H = $("#c-h"), K = $("#c-kwh"), M = $("#c-mont"), cta = $("#c-cta");
  function val(el) { return Math.max(0, parseFloat(String(el.value).replace(",", ".")) || 0); }
  function calc() {
    var s = D.calc[cur], n = +N.value, kwh = n * (s.ow - s.nw) * +H.value / 1000, save = kwh * val(K), inv = n * (s.p + val(M)), m = save > 0 ? inv / save * 12 : 0, co = kwh * 0.33;
    $("#c-n-o").textContent = num(n); $("#c-h-o").textContent = num(+H.value);
    $("#r-eur").textContent = eur(save, 0); $("#r-inv").textContent = eur(inv, 0); $("#r-kwh").textContent = num(kwh) + " kWh";
    $("#r-pay").textContent = !m ? "-" : m < 24 ? num(m, 1) + " " + T.mnd : num(m / 12, 1) + " " + T.jr;
    $("#r-co2").textContent = co >= 1000 ? num(co / 1000, 1) + " " + T.ton : num(co) + " kg";
    cta.textContent = (n >= MAX ? T.proj : T.cart).replace("{n}", n).replace("{p}", s.n);
  }
  function pick(k) {
    cur = k; var s = D.calc[k]; N.value = s.q; H.value = s.h;
    $$(".h-tabs button").forEach(function (b) { b.setAttribute("aria-selected", b.getAttribute("data-s") === k); });
    $("#c-old-n").textContent = s.old; $("#c-old-w").textContent = s.ow + " W"; $("#c-new-n").textContent = s.n; $("#c-new-w").textContent = s.nw + " W"; $("#c-new-p").textContent = eur(s.p, 2); $("#c-img").src = s.i;
    calc();
  }
  $$(".h-tabs button").forEach(function (b) { b.addEventListener("click", function () { pick(b.getAttribute("data-s")); }); });
  [N, H, K, M].forEach(function (i) { i.addEventListener("input", calc); });
  cta.addEventListener("click", function () {
    var s = D.calc[cur], n = +N.value;
    if (n >= MAX) { wish(n + " x " + s.n + " (" + s.sku + ")"); $("#projectprijs").scrollIntoView(); } else window.LPcart.add(s.sku, n);
  });
  pick("hal");
  /* licht volgt de muis in de kopfoto */
  var hero = $("#h-hero"), bg = $("#h-hero-bg");
  if (window.matchMedia("(pointer:fine)").matches) hero.addEventListener("pointermove", function (e) { var r = bg.getBoundingClientRect(); bg.style.setProperty("--mx", (e.clientX - r.left) + "px"); bg.style.setProperty("--my", (e.clientY - r.top) + "px"); });
})();
