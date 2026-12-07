/* Neto y Bruto · cartel rotativo «Anuncios». JS propio, sin dependencias ni scripts de terceros, sin cookies ni almacenamiento.
   - Rota cada data-seg segundos (7) solo si el cartel está a la vista; se pausa al pasar el ratón, al enfocarlo, con «Pausar»
     o con la pestaña oculta. Con prefers-reduced-motion empieza en pausa (no rota solo salvo que se pulse «Reanudar»).
   - Flechas, puntos, teclas ← → y deslizar el dedo en el móvil.
   - Lee /anuncios/anuncios.json (lo edita /panel/) y repinta si cambió desde el build.
   - Medición anónima: impresión = anuncio visible (≥50 % del cartel) durante 1 s, una vez por anuncio, cartel y visita de página;
     clic = pulsación en el anuncio. Se envía con window.NBM (assets/ui.js), que respeta DNT/GPC y no usa cookies. */
(function () {
  "use strict";
  var d = document, w = window;
  var cs = d.querySelectorAll("[data-anuncios]");
  if (!cs.length || !d.querySelector) return;
  var RM = w.matchMedia ? w.matchMedia("(prefers-reduced-motion: reduce)") : { matches: false };
  var hoy = (function () {
    try { return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date()); }
    catch (e) { return new Date().toISOString().slice(0, 10); }
  })();
  var HEX = /^#[0-9A-Fa-f]{6}$/, ID = /^[a-z0-9\-]{1,40}$/;
  var pref = (function () { var s = d.querySelector('script[src*="assets/anuncios.js"]'); return s ? s.getAttribute("src").split("assets/anuncios.js")[0] : "/"; })();
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function track(o) { try { if (typeof w.NBM === "function") w.NBM(o); } catch (e) {} }

  function slideHTML(a, i, n, slot) {
    var c = a.colores || {}, col = function (k, def) { return HEX.test(c[k] || "") ? c[k] : def; };
    var b = col("barra", "#ff5410");
    var st = "--f:" + col("fondo", "#ffffff") + ";--b:" + b + ";--ac:" + col("acento", b) + ";--m:" + col("marca", b) + ";--t:" + col("tinta", "#0b0e11") +
      ";--ap:" + col("apoyo", "#4a5560") + ";--cb:" + col("boton_fondo", "#ff5410") + ";--ci:" + col("boton_texto", "#0b0e11");
    var img = function (f) { return pref + "anuncios/img/" + encodeURIComponent(f); };
    var logo = a.logo ? '<span class="anc-logo"><img src="' + esc(img(a.logo)) + '" alt="' + esc(a.logo_alt) + '" width="150" height="80" loading="lazy" decoding="async"></span>'
      : '<span class="anc-logo anc-logo--txt">' + esc(a.anunciante) + "</span>";
    var foto = a.imagen ? '<span class="anc-ph"><img src="' + esc(img(a.imagen)) + '" alt="' + esc(a.imagen_alt) + '" width="240" height="100" loading="lazy" decoding="async"></span>' : "";
    return '<div class="anc-s' + (foto ? " anc-s--foto" : "") + '" role="group" aria-roledescription="anuncio" aria-label="' + (i + 1) + " de " + n + ": " + esc(a.anunciante) +
      '" data-a="' + esc(a.id) + '" data-peso="' + (Math.max(1, Math.min(10, parseInt(a.peso, 10) || 1))) + '" style="' + st + '" aria-hidden="true" inert>' +
      '<a class="anc-a" href="' + esc(a.url) + '" rel="sponsored noopener" target="_blank">' + logo +
      '<span class="anc-tx"><span class="anc-m">' + esc(a.anunciante) + '</span><span class="anc-t">' + esc(a.titulo) + '</span><span class="anc-d">' + esc(a.texto) + "</span>" +
      '<span class="anc-cta">' + esc(a.boton || "Ver más") + ' <span aria-hidden="true">→</span><span class="sr-only"> (se abre en una pestaña nueva)</span></span></span>' + foto + "</a></div>";
  }
  function vigentes(cfg, slot) {
    return (cfg.anuncios || []).filter(function (a) {
      return a && a.activo && ID.test(a.id || "") && /^https:\/\//.test(a.url || "") && (a.posiciones || []).indexOf(slot) >= 0 &&
        !(a.inicio && hoy < a.inicio) && !(a.fin && hoy > a.fin);
    });
  }

  function Cartel(root) {
    var self = this, slot = root.getAttribute("data-anuncios");
    var vp = root.querySelector(".anc-vp"), sl = root.querySelector(".anc-sl");
    var btnP = root.querySelector(".anc-pausa"), num = root.querySelector(".anc-n"), dotsBox = root.querySelector(".anc-dots");
    var seg = Math.max(4, parseInt(root.getAttribute("data-seg"), 10) || 7) * 1000;
    var S = [], seq = [], pos = 0, timer = 0, impT = 0, vista = false, sobre = false, foco = false, pausa = !!RM.matches, vistos = {};
    function build() {
      S = Array.prototype.slice.call(sl.querySelectorAll(".anc-s"));
      // Secuencia ponderada (peso 2 = sale el doble de veces), repartida con round-robin suave.
      var wts = S.map(function (s) { return +s.getAttribute("data-peso") || 1; }), tot = wts.reduce(function (x, y) { return x + y; }, 0), cur = wts.map(function () { return 0; });
      seq = [];
      for (var k = 0; k < tot; k++) {
        var best = 0;
        for (var j = 0; j < S.length; j++) { cur[j] += wts[j]; if (cur[j] > cur[best]) best = j; }
        cur[best] -= tot; seq.push(best);
      }
      root.classList.toggle("anc--uno", S.length < 2);
    }
    function idx() { return seq[pos] || 0; }
    function render(i, anim) {
      S.forEach(function (s, j) {
        var on = j === i;
        s.classList.toggle("is-on", on);
        if (on) { s.removeAttribute("aria-hidden"); s.removeAttribute("inert"); } else { s.setAttribute("aria-hidden", "true"); s.setAttribute("inert", ""); }
      });
      var dots = dotsBox.querySelectorAll(".anc-dot");
      for (var j = 0; j < dots.length; j++) { if (j === i) dots[j].setAttribute("aria-current", "true"); else dots[j].removeAttribute("aria-current"); }
      if (num) num.textContent = (i + 1) + " de " + S.length;
      // precarga la imagen del siguiente para que no aparezca vacío
      var nx = S[seq[(pos + 1) % seq.length]];
      if (nx) Array.prototype.forEach.call(nx.querySelectorAll("img[loading=lazy]"), function (im) { im.loading = "eager"; });
      impresion();
    }
    function go(p, user) {
      if (!seq.length) return;
      pos = (p % seq.length + seq.length) % seq.length;
      render(idx(), true);
      if (user) sl.setAttribute("aria-live", "polite");
      plan();
    }
    function to(i) { var p = seq.indexOf(i); go(p < 0 ? 0 : p, true); }
    function auto() { return S.length > 1 && vista && !sobre && !foco && !pausa && !d.hidden; }
    function plan() {
      clearTimeout(timer); timer = 0;
      if (auto()) { sl.setAttribute("aria-live", "off"); timer = setTimeout(function () { go(pos + 1, false); }, seg); }
      if (btnP) { btnP.textContent = pausa ? "Reanudar" : "Pausar"; btnP.setAttribute("aria-pressed", pausa ? "true" : "false"); }
    }
    function impresion() {
      clearTimeout(impT); impT = 0;
      if (!vista || d.hidden || !S.length) return;
      var s = S[idx()], id = s && s.getAttribute("data-a");
      if (!id || vistos[id]) return;
      impT = setTimeout(function () {
        if (vista && !d.hidden && S[idx()] === s && !vistos[id]) { vistos[id] = 1; track({ e: "ai", a: id, s: slot }); }
      }, 1000);
    }
    function dots() {
      dotsBox.innerHTML = S.map(function (s, i) {
        var n = s.querySelector(".anc-m");
        return '<button type="button" class="anc-dot" aria-label="Ir al anuncio ' + (i + 1) + ": " + esc(n ? n.textContent : "") + '"></button>';
      }).join("");
    }
    this.refresh = function (cfg) {
      var ads = vigentes(cfg, slot);
      if (!ads.length) { root.hidden = true; clearTimeout(timer); return; }
      root.hidden = false;
      sl.innerHTML = ads.map(function (a, i) { return slideHTML(a, i, ads.length, slot); }).join("");
      root.setAttribute("data-ver", cfg.version || "");
      build(); dots();
      go(Math.max(0, seq.indexOf(Math.floor(Math.random() * S.length))) || 0, false);
    };
    build();
    var ini = parseInt(root.getAttribute("data-ini"), 10) || 0;
    pos = Math.max(0, seq.indexOf(ini));
    root.addEventListener("click", function (ev) {
      var t = ev.target;
      if (t.closest(".anc-prev")) { go(pos - 1, true); return; }
      if (t.closest(".anc-next")) { go(pos + 1, true); return; }
      var dt = t.closest(".anc-dot");
      if (dt) { to(Array.prototype.indexOf.call(dotsBox.children, dt)); return; }
      if (t.closest(".anc-pausa")) { pausa = !pausa; plan(); return; }
      var a = t.closest(".anc-a");
      if (a) { var s = a.closest(".anc-s"); if (s) track({ e: "ac", a: s.getAttribute("data-a"), s: slot }); }
    });
    root.addEventListener("auxclick", function (ev) {
      var a = ev.button === 1 && ev.target.closest(".anc-a");
      if (a) { var s = a.closest(".anc-s"); if (s) track({ e: "ac", a: s.getAttribute("data-a"), s: slot }); }
    });
    vp.addEventListener("keydown", function (ev) {
      if (ev.key === "ArrowRight") { ev.preventDefault(); go(pos + 1, true); }
      else if (ev.key === "ArrowLeft") { ev.preventDefault(); go(pos - 1, true); }
    });
    root.addEventListener("mouseenter", function () { sobre = true; plan(); });
    root.addEventListener("mouseleave", function () { sobre = false; plan(); });
    root.addEventListener("focusin", function () { foco = true; plan(); });
    root.addEventListener("focusout", function (ev) { if (!root.contains(ev.relatedTarget)) { foco = false; plan(); } });
    var x0 = null, y0 = 0;
    vp.addEventListener("touchstart", function (ev) { var t = ev.touches[0]; x0 = t.clientX; y0 = t.clientY; sobre = true; plan(); }, { passive: true });
    vp.addEventListener("touchend", function (ev) {
      sobre = false;
      if (x0 !== null) { var t = ev.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0; if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) go(pos + (dx < 0 ? 1 : -1), true); }
      x0 = null; plan();
    }, { passive: true });
    if (w.IntersectionObserver) {
      new IntersectionObserver(function (es) { es.forEach(function (e) { vista = e.isIntersecting && e.intersectionRatio >= 0.5; }); plan(); impresion(); }, { threshold: [0, 0.5, 1] }).observe(vp);
    } else { vista = true; }
    d.addEventListener("visibilitychange", function () { plan(); impresion(); });
    if (RM.addEventListener) RM.addEventListener("change", function () { pausa = !!RM.matches; plan(); });
    root.classList.add("anc--ok");
    render(idx(), false); plan();
  }

  var Cs = Array.prototype.map.call(cs, function (c) { return new Cartel(c); });
  // Anuncios al día: si el JSON publicado (editado desde /panel/) es distinto del del build, se repintan los carteles.
  if (w.fetch && location.protocol === "https:") {
    fetch(pref + "anuncios/anuncios.json", { cache: "no-cache", credentials: "omit" }).then(function (r) { return r.ok ? r.json() : null; }).then(function (cfg) {
      if (!cfg || !cfg.anuncios) return;
      Array.prototype.forEach.call(cs, function (c, i) {
        var ids = Array.prototype.map.call(c.querySelectorAll(".anc-s"), function (s) { return s.getAttribute("data-a"); }).join(",");
        var nuevos = vigentes(cfg, c.getAttribute("data-anuncios")).map(function (a) { return a.id; }).join(",");
        if (c.getAttribute("data-ver") !== String(cfg.version || "") || ids !== nuevos) Cs[i].refresh(cfg);
      });
    }).catch(function () {});
  }
})();
