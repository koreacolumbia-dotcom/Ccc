/* =====================================================================
   COLUMBIA CREATOR CREW — STORM II  ·  45s web opening  ·  v2
   <audio>.currentTime is the master clock. Every plane, camera move,
   letter and scratch is a pure function of that time, so the picture can
   never drift from the record.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------------------------------------------------------- utils */
  var TL = window.TL;
  var DUR = TL.duration;
  var CUE = TL.cue;
  var CUTS = TL.cuts;

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function c01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function tw(t, a, b) { return c01((t - a) / (b - a)); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function r1(v) { return Math.round(v * 10) / 10; }
  function r2(v) { return Math.round(v * 100) / 100; }
  function r3(v) { return Math.round(v * 1000) / 1000; }
  function pad2(n) { return (n < 10 ? '0' : '') + n; }

  var ease = {
    outCubic: function (k) { return 1 - Math.pow(1 - k, 3); },
    inCubic: function (k) { return k * k * k; },
    outQuint: function (k) { return 1 - Math.pow(1 - k, 5); },
    outExpo: function (k) { return k >= 1 ? 1 : 1 - Math.pow(2, -10 * k); },
    inOutCubic: function (k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
    inOutQuint: function (k) { return k < .5 ? 16 * Math.pow(k, 5) : 1 - Math.pow(-2 * k + 2, 5) / 2; },
    inOutSine: function (k) { return -(Math.cos(Math.PI * k) - 1) / 2; },
    outSine: function (k) { return Math.sin((k * Math.PI) / 2); }
  };

  /* deterministic pseudo-random — no Math.random so a seek is repeatable */
  function hash(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  var ONS = TL.onsets;
  function punch(t) {
    var v = 0;
    for (var i = 0; i < ONS.length; i++) {
      var d = t - ONS[i];
      if (d >= 0 && d < 0.55) {
        var a = Math.exp(-d / 0.11);
        if (a > v) v = a;
      }
    }
    return v;
  }

  /* memoised style writes: at rest a frame touches almost nothing */
  function setS(el, prop, val) {
    if (!el) return;
    if (!el.__s) el.__s = {};
    if (el.__s[prop] === val) return;
    el.__s[prop] = val;
    el.style[prop] = val;
  }

  /* ---------------------------------------------------- letter split */
  function splitLetters(el) {
    if (!el || el.__chars) return el ? el.__chars : [];
    var txt = el.textContent;
    var frag = document.createDocumentFragment();
    var chars = [];
    for (var i = 0; i < txt.length; i++) {
      var c = txt.charAt(i);
      if (c === ' ') { frag.appendChild(document.createTextNode('\u00A0')); continue; }
      var s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c;
      frag.appendChild(s);
      chars.push(s);
    }
    el.textContent = '';
    el.appendChild(frag);
    el.__chars = chars;
    return chars;
  }

  /* letters rise out of nothing */
  function letters(chars, t, t0, stagger, dur, dist) {
    if (!chars || !chars.length) return 1;
    var last = 0;
    for (var i = 0; i < chars.length; i++) {
      var k = tw(t, t0 + i * stagger, t0 + i * stagger + dur);
      var ke = ease.outQuint(k);
      setS(chars[i], 'opacity', r2(c01(k * 9)));
      setS(chars[i], 'transform', 'translate3d(0,' + r1((1 - ke) * dist) + 'px,0)');
      if (ke > last) last = ke;
    }
    return last;
  }

  /* ============================================================ PLANES
     One <div class="plane"><video> per source. The panel is the window;
     the video inside is pushed in slowly. Positioning a plane is the
     whole edit — layouts are just rects.
     =================================================================== */
  var PLANES = {};
  var PLANE_ORDER = [];
  var planesBox = $('planes');

  function srcFor(k) {
    if (k === 'hook') return { mp4: 'assets/video/hook.mp4', jpg: '' };
    if (k === 'wall') return { mp4: 'assets/video/wall.mp4', jpg: '' };
    var b = 'assets/video/shots/shot_' + pad2(k);
    return { mp4: b + '.mp4', jpg: b + '.jpg' };
  }

  function makePlane(k) {
    if (PLANES[k]) return PLANES[k];
    var d = document.createElement('div');
    d.className = 'plane';
    var v = document.createElement('video');
    var s = srcFor(k);
    v.src = s.mp4;
    if (s.jpg) v.poster = s.jpg;
    v.muted = true;
    v.playsInline = true;
    v.loop = true;
    v.preload = 'auto';
    v.setAttribute('muted', '');
    v.setAttribute('playsinline', '');
    d.appendChild(v);
    var cm = document.createElement('div');
    cm.className = 'cm';
    for (var i = 0; i < 4; i++) cm.appendChild(document.createElement('i'));
    d.appendChild(cm);
    planesBox.appendChild(d);
    var P = { key: k, el: d, v: v, on: false, want: 0, rate: 1, crop: null };
    PLANES[k] = P;
    PLANE_ORDER.push(P);
    return P;
  }

  /* build every plane used by the edit, in timeline order */
  (function buildPlanes() {
    var seen = {};
    for (var i = 0; i < CUTS.length; i++) {
      var k = CUTS[i].shot;
      if (seen[k]) continue;
      seen[k] = 1;
      makePlane(k);
    }
  })();

  function setWant(P, t, rate) {
    P.on = true;
    var d = P.v.duration || 0;
    var tt = t;
    if (d > 0.05) tt = ((tt % d) + d) % d;
    P.want = clamp(tt, 0, (d || 60) - 0.03);
    if (rate && Math.abs(P.v.playbackRate - rate) > 0.02) P.v.playbackRate = rate;
  }

  function syncPlanes(isPlaying) {
    for (var i = 0; i < PLANE_ORDER.length; i++) {
      var P = PLANE_ORDER[i];
      if (!P.on) {
        if (!P.v.paused) P.v.pause();
        continue;
      }
      var tgt = P.want || 0;
      if (!isPlaying) {
        if (!P.v.paused) P.v.pause();
        if (P.v.readyState >= 1 && Math.abs(P.v.currentTime - tgt) > 0.05) {
          try { P.v.currentTime = tgt; } catch (e) { }
        }
      } else {
        if (P.v.readyState >= 1 && Math.abs(P.v.currentTime - tgt) > 0.26) {
          try { P.v.currentTime = tgt; } catch (e) { }
        }
        if (P.v.paused && P.v.readyState >= 1) {
          var p = P.v.play();
          if (p && p.catch) p.catch(function () { });
        }
      }
    }
  }

  /* the edit: place every active cut for time t */
  function renderPlanes(t) {
    var i, P;
    for (i = 0; i < PLANE_ORDER.length; i++) {
      P = PLANE_ORDER[i];
      P.on = false;
      setS(P.el, 'opacity', '0');
    }

    for (i = 0; i < CUTS.length; i++) {
      var c = CUTS[i];
      var fi = c.fi == null ? 0.2 : c.fi;
      var fo = c.fo == null ? 0.2 : c.fo;
      if (t < c.t0 || t > c.t1 + fo) continue;
      P = PLANES[c.shot];
      if (!P) continue;

      /* opacity: slow in, slow out */
      var kin = fi > 0 ? ease.outCubic(c01((t - c.t0) / fi)) : 1;
      var kout = fo > 0 ? 1 - ease.inCubic(c01((t - c.t1) / fo)) : (t > c.t1 ? 0 : 1);
      var op = Math.min(kin, kout) * (c.dim == null ? 1 : c.dim);
      if (op <= 0.002) continue;

      /* rect: a cut may grow or shrink out of r0 */
      var r = c.r, k = 0;
      if (c.r0) {
        k = ease.outQuint(c01((t - c.t0) / 0.46));
        r = [lerp(c.r0[0], c.r[0], k), lerp(c.r0[1], c.r[1], k),
             lerp(c.r0[2], c.r[2], k), lerp(c.r0[3], c.r[3], k)];
      }
      setS(P.el, 'left', r1(r[0]) + 'px');
      setS(P.el, 'top', r1(r[1]) + 'px');
      setS(P.el, 'width', r1(r[2]) + 'px');
      setS(P.el, 'height', r1(r[3]) + 'px');
      setS(P.el, 'zIndex', String(c.z || 5));
      setS(P.el, 'opacity', r3(op));

      var crop = !!c.crop;
      if (P.crop !== crop) { P.crop = crop; P.el.classList.toggle('crop', crop); }

      /* slow push-in / pull-out of the picture inside the window */
      var pu = (c.push || [1.02, 1.10]);
      var pr = c.t1 > c.t0 ? c01((t - c.t0) / (c.t1 - c.t0)) : 0;
      var sc = lerp(pu[0], pu[1], ease.inOutSine(pr));
      setS(P.v, 'transform', 'scale(' + r3(sc) + ')');
      setS(P.v, 'objectPosition', c.pos || '50% 50%');

      P.on = true;
      setWant(P, (t - c.t0) * (c.rate || 1) + (c.off || 0), c.rate || 1);
    }
  }

  /* ============================================================ SCENE A */
  var stage = $('stage'), viewport = $('viewport');
  var scA = $('sc-name'), scB = $('sc-drop'), scC = $('sc-edit'), scD = $('sc-wall'), scE = $('sc-end');
  var pushA = $('pushA');

  var histEyebrow = $('histEyebrow'), histHair = $('histHair'), histPeriod = $('histPeriod');
  var histItems = [$('h1'), $('h2'), $('h3'), $('h4')];
  var h3typo = $('h3typo'), h3fix = $('h3fix');
  var nm = [$('nm1'), $('nm2'), $('nm3'), $('nm4')];
  var nmSub = nm.map(function (el) { return el ? el.querySelector('.lock-sub') : null; });
  var nmChars = nm.map(function (el, i) {
    if (i === 2) return null;            /* the typewriter owns its own letters */
    var n = el ? el.querySelector('.lock-name') : null;
    return n ? splitLetters(n) : null;
  });
  var nmGhost = nm.map(function (el) { return el ? el.querySelector('.ghost') : null; });
  var nmScr = nm.map(function (el) {
    return el ? Array.prototype.slice.call(el.querySelectorAll('.scr i')) : [];
  });
  var nmStrike = nm.map(function (el) { return el ? el.querySelector('.strike') : null; });

  /* typewriter (#nm3) */
  var typeCharsBox = $('typeChars'), caret3 = $('caret3'), tunder3 = $('tunderline3'), note3 = $('note3');
  var TYPED = { typo: 'COLUMBIA NEXT EXPOLOR', fixed: 'COLUMBIA NEXT EXPLORER', pre: 14 };
  var typeChars = [], typeOffsets = [], typeIsFixed = false;

  function buildTypeString(str) {
    typeCharsBox.textContent = '';
    typeChars = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charAt(i);
      var s = document.createElement('span');
      s.className = 'ch';
      s.textContent = c === ' ' ? '\u00A0' : c;
      typeCharsBox.appendChild(s);
      typeChars.push(s);
    }
  }
  function measureType() {
    typeOffsets = [];
    for (var i = 0; i < typeChars.length; i++) typeOffsets.push(typeChars[i].offsetLeft);
    if (tunder3 && typeChars.length > TYPED.pre) {
      var a = typeChars[TYPED.pre].offsetLeft;
      var last = typeChars[typeChars.length - 1];
      tunder3.style.left = a + 'px';
      tunder3.style.width = (last.offsetLeft + last.offsetWidth - a) + 'px';
    }
  }
  function typeCount_apply(n) {
    for (var i = 0; i < typeChars.length; i++) {
      var on = i < n;
      if (typeChars[i].__on !== on) {
        typeChars[i].__on = on;
        typeChars[i].classList.toggle('on', on);
      }
    }
    var x = n < typeOffsets.length ? typeOffsets[n]
      : (typeChars.length ? typeChars[typeChars.length - 1].offsetLeft + typeChars[typeChars.length - 1].offsetWidth : 0);
    caret3.style.left = (x + 5) + 'px';
  }

  /* ---- the dramatic delete ----------------------------------------
     red + white scratches tear through the word, the word glitches,
     throws an afterimage, then pushes in and dissolves.
     ----------------------------------------------------------------- */
  function dramaChars(chars, el, ghost, scr, t, s, o) {
    var u = t - s;
    if (u < 0) return 0;
    var g = Math.exp(-u / 0.10) * 1.0 + (u > 0.15 ? Math.exp(-(u - 0.15) / 0.055) * 0.55 : 0);
    g = Math.min(g, 1);
    var shake = Math.sin(u * 104) * 17 * Math.exp(-u / 0.13)
              + Math.sin(u * 41) * 6 * Math.exp(-u / 0.28);
    var out = ease.inCubic(tw(u, 0.26, o.outDur || 0.62));

    if (el) {
      el.style.transform =
        'translateY(-50%) translate3d(' + r1(shake) + 'px,' + r1(-out * 10) + 'px,0) ' +
        'scale(' + r3(1 + 0.055 * out) + ')';
      var f = 'blur(' + r2(out * 17 + g * 1.2) + 'px) brightness(' + r3(1 + g * 0.55) + ') contrast(' + r3(1 + g * 0.25) + ')';
      if (el.__f !== f) { el.__f = f; el.style.filter = f; }
      var ts = g > 0.05
        ? r1(g * 9) + 'px 0 rgba(226,58,42,.95), ' + r1(-g * 9) + 'px 0 rgba(79,168,234,.65)'
        : '0 0 60px rgba(0,0,0,.55)';
      if (el.__ts !== ts) {
        el.__ts = ts;
        var word = el.querySelector('.lock-name');
        (word || el).style.textShadow = ts;
      }
      el.style.opacity = r2(1 - out);
    }

    /* per-letter glitch */
    if (chars) for (var i = 0; i < chars.length; i++) {
      var d = (hash(i * 3.7 + Math.floor(t * 30)) - 0.5) * 38 * g;
      var dy = (hash(i * 7.1 + Math.floor(t * 24)) - 0.5) * 11 * g;
      setS(chars[i], 'transform', 'translate3d(' + r1(d) + 'px,' + r1(dy) + 'px,0)');
    }

    /* afterimage */
    if (ghost) {
      var ga = g * 0.62;
      setS(ghost, 'opacity', r2(ga));
      setS(ghost, 'transform',
        'translate3d(' + r1(44 + u * 190) + 'px,' + r1((hash(9) - .5) * 14) + 'px,0) scaleX(1.05)');
      setS(ghost, 'filter', 'blur(' + r1(3 + u * 30) + 'px) saturate(.35)');
      setS(ghost, 'textShadow', '8px 0 rgba(226,58,42,.9), -8px 0 rgba(79,168,234,.7)');
    }

    /* scratches */
    for (var j = 0; j < scr.length; j++) {
      var st = j * 0.022;
      var k = tw(u, st, st + 0.24);
      var x = lerp(-40, 150, ease.outCubic(k));
      var on = k > 0 && k < 1;
      setS(scr[j], 'opacity', on ? String(r2(1 - k * 0.6)) : '0');
      setS(scr[j], 'transform',
        'translate3d(' + r1(x) + '%,' + r1((hash(j + 2) - 0.5) * 24) + 'px,0) ' +
        'rotate(' + r1((hash(j + 5) - 0.5) * 4) + 'deg) scaleX(' + r3(0.35 + hash(j + 8)) + ')');
    }
    return out;
  }

  /* row of the history list glitching as it is deleted */
  function rowGlitch(li, t, s) {
    if (!li) return;
    var u = t - s;
    var nmEl = li.querySelector('.nm');
    if (u < 0 || u > 0.45) {
      if (nmEl && nmEl.__g) {
        nmEl.__g = 0; nmEl.style.transform = ''; nmEl.style.textShadow = ''; nmEl.style.filter = '';
      }
      return;
    }
    var g = Math.exp(-u / 0.12);
    nmEl.__g = g;
    nmEl.style.transform = 'translate3d(' + r1(Math.sin(u * 120) * 5 * g) + 'px,0,0)';
    nmEl.style.textShadow = r1(g * 4) + 'px 0 rgba(226,58,42,.9), ' + r1(-g * 4) + 'px 0 rgba(79,168,234,.5)';
    nmEl.style.filter = 'blur(' + r2(g * 0.8) + 'px)';
  }

  /* ---- the anamorphic gate (stage level) ---- */
  var gate = $('gate'), gateFlare = $('gateFlare');
  var gT = gate.querySelector('.g-t'), gB = gate.querySelector('.g-b'),
      gL = gate.querySelector('.g-l'), gR = gate.querySelector('.g-r');
  var gET = $('gateEdgeT'), gEB = $('gateEdgeB');

  function renderGate(t) {
    if (t > 3.40) {
      if (gate.style.visibility !== 'hidden') { gate.style.visibility = 'hidden'; gate.style.opacity = 0; }
      return;
    }
    if (gate.style.visibility !== 'visible') { gate.style.visibility = 'visible'; gate.style.opacity = 1; }

    /* the slit opens vertically, then the sides part — a camera gate */
    var kv = ease.inOutCubic(tw(t, 0.10, 1.78));
    var kh = ease.inOutCubic(tw(t, 0.34, 2.12));
    gT.style.transform = 'translate3d(0,' + r1(-540 * kv) + 'px,0)';
    gB.style.transform = 'translate3d(0,' + r1(540 * kv) + 'px,0)';
    gL.style.transform = 'translate3d(' + r1(-960 * kh) + 'px,0,0)';
    gR.style.transform = 'translate3d(' + r1(960 * kh) + 'px,0,0)';

    var fx = ease.outCubic(tw(t, 0.02, 0.34));
    gateFlare.style.transform = 'scaleX(' + r3(fx) + ')';
    gateFlare.style.opacity = r2(c01(1 - tw(t, 0.30, 1.05)));

    var ea = 0.5 * c01(1 - tw(t, 0.2, 1.9));
    gET.style.transform = 'translate3d(0,' + r1(-540 * kv) + 'px,0)';
    gEB.style.transform = 'translate3d(0,' + r1(540 * kv) + 'px,0)';
    gET.style.opacity = r2(ea); gEB.style.opacity = r2(ea);
  }

  function sceneA(t) {
    /* slow push-in across the whole prologue */
    var pk = ease.inOutSine(c01(t / CUE.B));
    var micro = Math.sin(t * 0.9) * 1.2;
    setS(pushA, 'transform', 'scale(' + r3(1 + 0.085 * pk) + ') translate3d(0,' + r1(-10 * pk + micro * 0.25) + 'px,0)');

    /* history head */
    var hk = ease.outCubic(tw(t, 0.95, 1.55));
    histEyebrow.style.opacity = r2(hk);
    histEyebrow.style.transform = 'translate3d(0,' + r1((1 - hk) * 12) + 'px,0)';
    histHair.style.transform = 'scaleX(' + r3(ease.inOutCubic(tw(t, 1.05, 1.85))) + ')';
    histPeriod.style.opacity = r2(ease.outCubic(tw(t, 1.30, 1.90)));
    histPeriod.style.transform = 'translate3d(0,' + r1((1 - ease.outCubic(tw(t, 1.30, 1.90))) * 10) + 'px,0)';

    /* history rows: appear — tear — dim */
    var rows = [
      { inT: 1.62, strikeT: 2.46, dimT: 2.78 },
      { inT: 3.58, strikeT: 4.60, dimT: 4.94 },
      { inT: 5.58, strikeT: 8.96, dimT: 9.30 },
      { inT: 9.42, strikeT: -1, dimT: -1 }
    ];
    for (var i = 0; i < 4; i++) {
      var el = histItems[i], r = rows[i];
      var ai = ease.outCubic(tw(t, r.inT, r.inT + 0.45));
      el.style.opacity = r2(ai * 0.95);
      el.style.transform = 'translate3d(0,' + r1((1 - ai) * 14) + 'px,0)';
      var done = r.dimT > 0 && t >= r.dimT;
      var live = (i === 3) && t >= r.inT;
      if (el.__done !== done) { el.__done = done; el.classList.toggle('done', done); }
      if (el.__live !== live) { el.__live = live; el.classList.toggle('live', live); }
      if (r.strikeT > 0) rowGlitch(el, t, r.strikeT);
    }

    /* row 3 text correction */
    if (h3typo && h3fix) {
      var fixed = t >= 8.14;
      if (h3typo.__f !== fixed) {
        h3typo.__f = fixed;
        h3typo.style.display = fixed ? 'none' : 'inline';
        h3fix.style.display = fixed ? 'inline' : 'none';
      }
    }

    /* ---- 01 EVERYDAY CREW ---- */
    nameA(nm[0], nmChars[0], nmSub[0], t, { inT: 1.30, dist: 46, subT: 1.86, strike: 2.46 });
    /* ---- 02 NEXT GEN ---- */
    nameA(nm[1], nmChars[1], nmSub[1], t, { inT: 3.30, dist: 46, subT: 3.84, strike: 4.60 });
    /* ---- 03 typed + typo'd ---- */
    sceneAType(t);
    nameA(nm[2], null, nmSub[2], t, { inT: 5.52, dist: 46, subT: 5.92, strike: 8.96, typed: true });

    tearStrike(nm[2], t, 8.96);
    var d3 = dramaChars(typeChars, nm[2], nmGhost[2], nmScr[2], t, 8.96, { outDur: 0.58 });
    /* the caret + underline belong to the typewriter, not the drama */
    tunder3.style.transform = 'scaleX(' + r3(ease.outCubic(tw(t, 7.34, 7.54)) * (1 - tw(t, 8.04, 8.18))) + ')';
    var nk = ease.outCubic(tw(t, 7.26, 7.62));
    note3.style.opacity = r2(nk * (1 - tw(t, 8.10, 8.26)));
    note3.style.transform = 'translate3d(0,' + r1((1 - nk) * 8) + 'px,0)';

    /* ---- 04 CREATOR CREW : adopted ---- */
    var n4in = t >= 9.40;
    if (n4in) {
      letters(nmChars[3], t, 9.44, 0.017, 0.52, 52);
      var s4 = ease.outCubic(tw(t, 9.96, 10.30));
      nmSub[3].style.opacity = r2(s4);
      nmSub[3].style.transform = 'translate3d(0,' + r1((1 - s4) * 10) + 'px,0)';
      var grow = 1 + 0.06 * ease.inOutSine(tw(t, 10.06, CUE.B));
      var fade4 = 1 - ease.inCubic(tw(t, 10.34, 10.62));
      nm[3].style.opacity = r2(fade4);
      nm[3].style.filter = fade4 < 0.99 ? 'blur(' + r2((1 - fade4) * 8) + 'px)' : 'none';
      nm[3].style.transform = 'translateY(-50%) scale(' + r3(grow) + ')';
      nm[3].style.transformOrigin = '0% 60%';
    } else {
      nm[3].style.opacity = 0;
    }

    /* darken into the drop */
    var dim = tw(t, 10.28, CUE.B);
    scA.style.filter = dim > 0 ? 'brightness(' + r3(1 - 0.32 * dim) + ')' : 'none';
  }

  function tearStrike(el, t, s) {
    if (!el) return;
    var st = el.querySelector('.strike');
    if (!st) return;
    var u = t - s;
    if (u < 0) { st.style.opacity = 0; st.style.transform = 'scaleX(0)'; return; }
    st.style.transform = 'scaleX(' + r3(ease.outQuint(tw(u, 0, 0.13))) + ')';
    st.style.opacity = r2(1 - tw(u, 0.34, 0.60));
  }

  function nameA(el, chars, sub, t, o) {
    if (!el) return;
    var a = ease.outCubic(tw(t, o.inT, o.inT + 0.42));
    el.style.opacity = r2(a);
    if (chars) letters(chars, t, o.inT + 0.02, 0.019, 0.50, o.dist * 1.5);
    if (sub) {
      var sk = ease.outCubic(tw(t, o.subT, o.subT + 0.42));
      sub.style.opacity = r2(sk);
      sub.style.transform = 'translate3d(0,' + r1((1 - sk) * 10) + 'px,0)';
    }
    if (!o.typed) {
      tearStrike(el, t, o.strike);
      dramaChars(chars, el, el.querySelector('.ghost'),
        el.querySelectorAll('.scr i'), t, o.strike, { outDur: 0.62 });
    }
  }

  /* typewriter timing */
  var TYPE = { start: 5.62, iv: 0.058, back: 7.70, backIv: 0.050, retype: 8.24, retypeIv: 0.052 };
  function sceneAType(t) {
    var typoLen = TYPED.typo.length;
    var n;
    if (t < TYPE.start) n = 0;
    else if (t < TYPE.back) n = Math.min(typoLen, Math.floor((t - TYPE.start) / TYPE.iv) + 1);
    else if (t < TYPE.retype) n = Math.max(TYPED.pre, typoLen - Math.floor((t - TYPE.back) / TYPE.backIv));
    else n = Math.min(TYPED.fixed.length, TYPED.pre + Math.floor((t - TYPE.retype) / TYPE.retypeIv) + 1);

    var shouldFix = t >= TYPE.retype;
    if (shouldFix !== typeIsFixed) {
      typeIsFixed = shouldFix;
      buildTypeString(shouldFix ? TYPED.fixed : TYPED.typo);
      measureType();
      for (var i = 0; i < typeChars.length; i++) typeChars[i].__on = false;
    }
    typeCount_apply(n);

    var blink = (Math.floor(t * 2.2) % 2 === 0) ? 1 : 0.12;
    var showing = t >= TYPE.start && t < 8.98;
    caret3.style.opacity = showing ? blink : 0;
  }

  /* ============================================================ SCENE B */
  var bWord = $('bWord'), bCap = $('bCap'), bRule = $('bRule');
  var bTagL = $('bTagL'), bTagR = $('bTagR'), bTagBR = $('bTagBR'), bTC = $('bTC');

  function tagIn(el, t, t0, t1, t2, t3) {
    var a = ease.outCubic(tw(t, t0, t1));
    var b = t2 ? ease.inCubic(tw(t, t2, t3)) : 0;
    el.style.opacity = r2(a * (1 - b));
    el.style.transform = 'translate3d(0,' + r1((1 - a) * 10 - b * 10) + 'px,0)';
  }

  function sceneB(t) {
    tagIn(bTagL, t, 10.76, 11.10, 0, 0);
    tagIn(bTagR, t, 10.80, 11.14, 0, 0);
    tagIn(bTagBR, t, 10.88, 11.22, 0, 0);

    /* the word: a clip reveal on the drop, then it withdraws */
    var wk = ease.outQuint(tw(t, 10.78, 11.42));
    var wout = ease.inCubic(tw(t, 13.30, 13.78));
    bWord.style.clipPath = 'inset(0 ' + r1((1 - wk) * 100) + '% 0 0)';
    bWord.style.opacity = r2(c01(wk) * (1 - wout));
    var push = 1 + 0.05 * ease.inOutSine(tw(t, 10.9, 13.3));
    bWord.style.transform = 'translate3d(0,' + r1(wout * -26) + 'px,0) scale(' + r3(push) + ')';
    bWord.style.transformOrigin = '0% 70%';

    var ck = ease.outCubic(tw(t, 11.10, 11.50));
    var cout = ease.inCubic(tw(t, 12.30, 12.66));
    bCap.style.opacity = r2(ck * (1 - cout));
    bCap.style.transform = 'translate3d(0,' + r1((1 - ck) * 10) + 'px,0)';

    bRule.style.transform = 'scaleX(' + r3(ease.outCubic(tw(t, 10.94, 11.40)) * (1 - tw(t, 12.30, 12.66))) + ')';

    /* timecode readout rolls with the clock */
    var fr = Math.floor((t % 1) * 24);
    var secs = Math.floor(t);
    var tc = 'TC 00:00:' + pad2(secs) + ':' + pad2(fr);
    if (bTC.textContent !== tc) bTC.textContent = tc;
  }

  /* ============================================================ SCENE C */
  var chs = [$('ch1'), $('ch2'), $('ch3'), $('ch4')];
  var CH = [
    { t0: 15.64, t1: 18.60 },
    { t0: 18.60, t1: 21.18 },
    { t0: 21.18, t1: 23.80 },
    { t0: 23.80, t1: 26.46 }
  ];

  var cCoord = $('cCoord');
  function sceneC(t) {
    var ck2 = ease.outCubic(tw(t, CUE.C + 0.10, CUE.C + 0.52)) * (1 - tw(t, 26.10, 26.42));
    cCoord.style.opacity = r2(ck2);
    for (var i = 0; i < 4; i++) {
      var el = chs[i], c = CH[i];
      var on = t >= c.t0 && t <= c.t1 + 0.2;
      el.style.display = on ? 'block' : 'none';
      if (!on) continue;
      var a = ease.outCubic(tw(t, c.t0 + 0.16, c.t0 + 0.62));
      var b = ease.inCubic(tw(t, c.t1 - 0.24, c.t1 + 0.06));
      el.style.opacity = r2(a * (1 - b));
      el.style.transform = 'translate3d(0,' + r1((1 - a) * 22 - b * 14) + 'px,0)';
      var hair = el.querySelector('.ch-hair');
      hair.style.width = r1(96 * ease.inOutCubic(tw(t, c.t0 + 0.22, c.t0 + 0.72))) + 'px';
      var nmEl = el.querySelector('.ch-name');
      nmEl.style.opacity = r2(ease.outCubic(tw(t, c.t0 + 0.34, c.t0 + 0.78)));
      nmEl.style.letterSpacing = r3(lerp(0.26, 0.14, ease.outCubic(tw(t, c.t0 + 0.34, c.t0 + 0.9)))) + 'em';
      var tech = el.querySelector('.ch-tech');
      tech.style.opacity = r2(ease.outCubic(tw(t, c.t0 + 0.46, c.t0 + 0.9)));
    }
  }

  /* ============================================================ SCENE D */
  var wTl = $('wTl'), wTr = $('wTr'), wCount = $('wCount'), wNum = $('wNum'), wRule = $('wRule');
  var wIdx = $('wIdx'), wIdxNum = $('wIdxNum');
  var IDX = [34.06, 34.66, 35.24, 35.91, 36.51, 36.89];

  function sceneD(t) {
    tagIn(wTl, t, 26.58, 26.94, 33.6, 33.9);
    tagIn(wTr, t, 26.62, 26.98, 33.6, 33.9);

    var ck = ease.outCubic(tw(t, 26.60, 26.96)) * (1 - ease.inCubic(tw(t, 33.62, 33.92)));
    wCount.style.opacity = r2(ck);
    wCount.style.transform = 'translate3d(0,' + r1((1 - ease.outCubic(tw(t, 26.6, 27.0))) * 18) + 'px,0)';
    var count = Math.floor(clamp((t - 26.55) / 0.062, 0, 80));
    var cs = ('00' + count).slice(-3);
    if (wNum.textContent !== cs) wNum.textContent = cs;

    wRule.style.width = r1(280 * ease.inOutCubic(tw(t, 26.70, 27.30)) * (1 - tw(t, 33.62, 33.92))) + 'px';

    /* montage index */
    var idxA = ease.outCubic(tw(t, 34.08, 34.30));
    wIdx.style.opacity = r2(idxA);
    var ci = 0;
    for (var i = 0; i < IDX.length; i++) if (t >= IDX[i]) ci = i;
    var s = pad2(ci + 1);
    if (wIdxNum.textContent !== s) wIdxNum.textContent = s;
  }

  /* ============================================================ SCENE E */
  var endStack = $('endStack'), endLogo = $('endLogo'), endRule = $('endRule');
  var endW1 = $('endW1'), endKicker = $('endKicker'), endSig = $('endSig'), endLight = $('endLight');

  function sceneE(t) {
    /* the word arrives like a title card: clip left→right, out of blur */
    var wk = ease.outQuint(tw(t, 38.02, 39.16));
    var wb = 1 - ease.outCubic(tw(t, 38.02, 38.78));
    endW1.style.clipPath = 'inset(-14% ' + r1((1 - wk) * 100) + '% -14% 0)';
    endW1.style.opacity = r2(c01(tw(t, 38.00, 38.16)));
    endW1.style.filter = wb > 0.01 ? 'blur(' + r1(wb * 16) + 'px)' : 'none';
    endW1.style.transform = 'scale(' + r3(1 + 0.18 * (1 - ease.outCubic(tw(t, 38.02, 39.5)))) + ')';

    /* logo clips up from its own baseline */
    var lk = ease.outQuint(tw(t, 37.74, 38.50));
    endLogo.style.opacity = r2(c01(tw(t, 37.72, 38.10)));
    endLogo.style.transform = 'translate3d(0,' + r1((1 - lk) * 14) + 'px,0)';
    endLogo.style.clipPath = 'inset(' + r1((1 - lk) * 100) + '% 0 0 0)';

    /* warm hairline opens under the word */
    endRule.style.width = r1(430 * ease.inOutCubic(tw(t, 38.86, 39.56))) + 'px';
    endRule.style.opacity = r2(1 - tw(t, 43.0, 43.8));

    var kk = ease.outCubic(tw(t, 39.24, 39.76));
    endKicker.style.opacity = r2(kk * (1 - tw(t, 43.0, 43.7)));
    endKicker.style.letterSpacing = r3(lerp(0.60, 0.46, ease.outCubic(tw(t, 39.24, 40.0)))) + 'em';

    var sg = ease.outCubic(tw(t, 39.90, 40.46));
    endSig.style.opacity = r2(sg * (1 - tw(t, 42.9, 43.5)));

    /* gold light passes across the blue, twice */
    var lp = 0, lx = -40;
    if (t > 39.40 && t < 42.10) { var u = (t - 39.40) / 2.70; lp = Math.sin(u * Math.PI); lx = lerp(-38, 38, u); }
    else if (t > 42.30 && t < 44.40) { var v = (t - 42.30) / 2.10; lp = Math.sin(v * Math.PI) * 0.75; lx = lerp(-38, 38, v); }
    endLight.style.opacity = r2(lp * 0.9);
    endLight.style.transform = 'translate3d(' + r1(lx) + '%,0,0)';

    /* the dark halo goes before the dissolve, so the word never reads as a shadow */
    endW1.style.textShadow = t > 42.9
      ? '0 0 0 rgba(0,0,0,0)'
      : '0 0 58px rgba(245,214,138,.34), 0 12px 34px rgba(0,73,128,.55)';

    /* the lockup keeps pushing in, then dissolves by 45s */
    var s = 1 + 0.052 * ease.inOutSine(tw(t, 39.40, 44.70));
    setS(endStack, 'transform', 'scale(' + r3(s) + ')');
    setS(endStack, 'opacity', String(r3(c01(1 - tw(t, 43.60, 44.90)))));
  }

  /* ======================================================== TRANSITIONS */
  var flashEl = $('flash'), fadeEl = $('fadeout'), curtain = $('curtain');
  var sweepEl = $('sweep'), sweepCore = sweepEl.querySelector('.sw-core'), sweepTrail = sweepEl.querySelector('.sw-trail');

  var FLASHES = [
    { t: 10.69, a: 1.00, k: 0.070 },
    { t: 11.62, a: 0.24, k: 0.055 },
    { t: 13.38, a: 0.20, k: 0.050 },
    { t: 14.38, a: 0.20, k: 0.050 },
    { t: 15.64, a: 0.26, k: 0.060 },
    { t: 18.60, a: 0.18, k: 0.050 },
    { t: 21.18, a: 0.18, k: 0.050 },
    { t: 23.80, a: 0.18, k: 0.050 },
    { t: 26.46, a: 0.36, k: 0.065 },
    { t: 31.48, a: 0.16, k: 0.050 },
    { t: 34.06, a: 0.20, k: 0.045 },
    { t: 34.66, a: 0.12, k: 0.040 },
    { t: 35.24, a: 0.12, k: 0.040 },
    { t: 35.91, a: 0.12, k: 0.040 },
    { t: 36.51, a: 0.12, k: 0.040 },
    { t: 36.89, a: 0.16, k: 0.045 },
    { t: 37.41, a: 0.50, k: 0.070 }
  ];

  function flashValue(t) {
    var v = 0;
    if (t >= 10.40 && t < CUE.B) v = 0.55 * Math.pow(tw(t, 10.40, CUE.B), 2.4);
    for (var i = 0; i < FLASHES.length; i++) {
      var f = FLASHES[i];
      if (t >= f.t && t < f.t + 0.45) {
        var a = f.a * Math.exp(-(t - f.t) / f.k);
        if (a > v) v = a;
      }
    }
    return clamp(v, 0, 1);
  }

  function renderCurtain(t) {
    var vis = false;
    for (var i = 0; i < TL.curtains.length; i++) {
      var c = TL.curtains[i];
      var u = t - (c - 0.14);
      if (u < 0 || u > 0.56) continue;
      vis = true;
      var x;
      if (u < 0.14) x = lerp(-101, 0, ease.inOutCubic(u / 0.14));
      else x = lerp(0, 101, ease.inOutCubic(c01((u - 0.14) / 0.42)));
      curtain.style.transform = 'translate3d(' + r2(x) + '%,0,0)';
      break;
    }
    if (!vis && curtain.__v) { curtain.style.transform = 'translate3d(-101%,0,0)'; }
    curtain.__v = vis;
    var v = vis ? 'visible' : 'hidden';
    if (curtain.style.visibility !== v) curtain.style.visibility = v;
  }

  function renderSweep(t) {
    var hit = null;
    for (var i = 0; i < TL.sweeps.length; i++) {
      var s = TL.sweeps[i];
      var u = t - s.t;
      if (u >= 0 && u <= 0.40) { hit = { s: s, u: u }; break; }
    }
    if (!hit) {
      if (sweepEl.style.visibility !== 'hidden') sweepEl.style.visibility = 'hidden';
      return;
    }
    if (sweepEl.style.visibility !== 'visible') sweepEl.style.visibility = 'visible';
    sweepEl.style.top = (hit.s.y - 2) + 'px';
    var k = ease.outCubic(hit.u / 0.32);
    var x = lerp(-100, 100, k);
    var op = c01(hit.u / 0.03) * c01(1 - tw(hit.u, 0.24, 0.40)) * (hit.s.len || 1);
    sweepEl.style.opacity = r2(op);
    sweepCore.style.transform = 'translate3d(' + r2(x) + '%,0,0)';
    sweepTrail.style.transform = 'translate3d(' + r2(x - 3) + '%,0,0)';
  }

  /* optical bed: grain, gate weave, projector flicker, scan */
  var grain = $('grain'), scan = $('scan'), flicker = $('flicker');
  function renderOptics(t) {
    var f = Math.floor(t * 24);
    grain.style.backgroundPosition = ((f * 37) % 200) + 'px ' + ((f * 61) % 200) + 'px';
    scan.style.transform = 'translate3d(0,' + r1(((t * 190) % 1600) - 300) + 'px,0)';
    var fl = 0.012 + 0.020 * hash(f * 1.7) + 0.006 * Math.sin(t * 31.0);
    flicker.style.opacity = r3(fl);
    /* gate weave */
    var wx = (hash(f * 3.1) - 0.5) * 1.1;
    var wy = (hash(f * 5.3) - 0.5) * 1.1;
    setS(planesBox, 'transform', 'translate3d(' + r2(wx) + 'px,' + r2(wy) + 'px,0)');
  }

  /* ======================================================== ORCHESTRA */
  var curScene = '';
  function setScene(name) {
    if (name === curScene) return;
    curScene = name;
    scA.classList.toggle('on', name === 'A');
    scB.classList.toggle('on', name === 'B');
    scC.classList.toggle('on', name === 'C');
    scD.classList.toggle('on', name === 'D');
    scE.classList.toggle('on', name === 'E');
  }

  function render(t) {
    tNow = t;
    var name = 'A';
    if (t >= CUE.B) name = 'B';
    if (t >= CUE.C) name = 'C';
    if (t >= CUE.D) name = 'D';
    if (t >= CUE.E) name = 'E';
    setScene(name);

    renderPlanes(t);
    renderCurtain(t);
    renderSweep(t);
    renderGate(t);

    if (name === 'A') sceneA(t);
    else if (name === 'B') sceneB(t);
    else if (name === 'C') sceneC(t);
    else if (name === 'D') sceneD(t);
    else sceneE(t);

    renderOptics(t);
    flashEl.style.opacity = flashValue(t).toFixed(3);
    fadeEl.style.opacity = r2(ease.inOutSine(tw(t, 43.25, 44.80)));
    applyAudioFade(t);

    syncPlanes(playing);
    drawHUD(t);
  }

  /* audio fade 43.0 → 45.0 */
  function applyAudioFade(t) {
    if (!audio) return;
    var v = 1;
    if (t > 43.0) v = clamp(1 - (t - 43.0) / 1.85, 0, 1);
    v *= masterGain;
    if (Math.abs(audio.volume - v) > 0.002) audio.volume = v;
  }

  /* ============================================================ CLOCK */
  var audio = $('audio');
  var playing = false;
  var fallback = false;
  var fbBase = 0, fbStart = 0;
  var tNow = 0;
  var masterGain = 1;
  var lastRendered = -1;

  function audioUsable() { return !fallback && audio && audio.readyState >= 1; }

  function getT() {
    if (audioUsable()) return audio.currentTime;
    if (playing) return fbBase + (performance.now() - fbStart) / 1000;
    return fbBase;
  }

  function seek(t) {
    t = clamp(t, 0, DUR);
    if (audioUsable()) { try { audio.currentTime = t; } catch (e) { } }
    fbBase = t; fbStart = performance.now();
    tNow = t;
    render(t);
    lastRendered = t;
  }

  function play() {
    if (tNow >= DUR - 0.02) seek(0);
    playing = true;
    document.body.classList.add('playing');
    if (audioUsable()) {
      var p = audio.play();
      if (p && p.catch) p.catch(function () { goFallback(); });
    } else {
      fbBase = getT(); fbStart = performance.now();
    }
  }
  function goFallback() {
    if (fallback) return;
    fallback = true;
    fbBase = (audio && audio.readyState >= 1) ? audio.currentTime : tNow;
    fbStart = performance.now();
    toast('오디오를 재생할 수 없어 무음 시계로 전환했습니다. 시간 동기화는 유지됩니다.');
  }
  function pause() {
    playing = false;
    document.body.classList.remove('playing');
    if (audioUsable()) audio.pause();
    else fbBase = getT();
    for (var i = 0; i < PLANE_ORDER.length; i++) if (!PLANE_ORDER[i].v.paused) PLANE_ORDER[i].v.pause();
    render(getT());
    lastRendered = getT();
    showHUD(true);
  }
  function toggle() { if (playing) pause(); else play(); }

  function finish() {
    playing = false;
    document.body.classList.remove('playing');
    if (audioUsable()) { audio.pause(); try { audio.currentTime = DUR; } catch (e) { } }
    fbBase = DUR;
    showHUD(true);
    if (recording) stopRecording();
  }

  function loop() {
    requestAnimationFrame(loop);
    var t = getT();
    if (playing && t >= DUR - 0.008) { render(DUR); lastRendered = DUR; finish(); return; }
    if (Math.abs(t - lastRendered) > 0.0008) { render(t); lastRendered = t; }
  }

  /* ============================================================== HUD */
  var hud = $('hud'), trackEl = $('track'), trackFill = $('trackFill'), trackHead = $('trackHead');
  var timeNow = $('timeNow'), cuesBox = $('cues'), marksBox = $('marks');

  function fmt(t) {
    t = clamp(t, 0, DUR);
    var m = Math.floor(t / 60), s = t - m * 60;
    return (m < 10 ? '0' + m : m) + ':' + (s < 10 ? '0' : '') + s.toFixed(2);
  }
  function drawHUD(t) {
    var k = clamp(t / DUR, 0, 1);
    trackFill.style.width = (k * 100) + '%';
    trackHead.style.left = (k * 100) + '%';
    timeNow.textContent = fmt(t);
    var act = -1;
    for (var i = 0; i < TL.markers.length; i++) if (t >= TL.markers[i].t) act = i;
    if (act !== drawHUD.__act) {
      drawHUD.__act = act;
      var ch = cuesBox.children;
      for (var j = 0; j < ch.length; j++) ch[j].classList.toggle('on', j === act);
    }
  }

  function buildHUD() {
    $('timeEnd').textContent = fmt(DUR);
    for (var i = 0; i < TL.markers.length; i++) {
      var m = TL.markers[i];
      var b = document.createElement('button');
      b.className = 'cue';
      b.textContent = m.label + ' ' + m.hint;
      b.title = m.label + ' — ' + m.hint;
      (function (tt) { b.addEventListener('click', function () { seek(tt); }); })(m.t);
      cuesBox.appendChild(b);
      var mk = document.createElement('i');
      mk.className = 'mk big';
      mk.style.left = (m.t / DUR * 100) + '%';
      marksBox.appendChild(mk);
    }
    for (var s = 0; s <= 45; s += 5) {
      if (s === 0 || s === 45) continue;
      var tick = document.createElement('i');
      tick.className = 'mk';
      tick.style.left = (s / DUR * 100) + '%';
      marksBox.appendChild(tick);
    }
  }

  function showHUD(on) {
    if (recording) { hud.classList.add('hide'); return; }
    hud.classList.toggle('hide', !on);
  }
  var hudTimer = null;
  function bumpHUD() {
    if (recording) return;
    showHUD(true);
    clearTimeout(hudTimer);
    hudTimer = setTimeout(function () { showHUD(false); }, 2400);
  }

  var toastEl = $('toast'), toastTimer = null;
  function toast(msg, ms) {
    toastEl.textContent = msg;
    toastEl.classList.add('on');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove('on'); }, ms || 4200);
  }

  /* ============================================================ TRACK */
  function trackSeek(e) {
    var r = trackEl.getBoundingClientRect();
    var x = clamp((e.clientX - r.left) / r.width, 0, 1);
    seek(x * DUR);
    bumpHUD();
  }
  var dragging = false;
  trackEl.addEventListener('pointerdown', function (e) {
    dragging = true; trackEl.setPointerCapture(e.pointerId); trackSeek(e);
  });
  trackEl.addEventListener('pointermove', function (e) { if (dragging) trackSeek(e); });
  window.addEventListener('pointerup', function () { dragging = false; });

  /* ========================================================= RECORDER */
  var recorder = null, recChunks = [], recording = false, recStream = null;

  function pickMime() {
    var list = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
    for (var i = 0; i < list.length; i++) {
      if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(list[i])) return list[i];
    }
    return '';
  }

  function startRecording() {
    if (recording) { stopRecording(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getDisplayMedia) {
      toast('이 브라우저는 화면 녹화를 지원하지 않습니다. 전체화면(F)으로 재생하고 macOS/Windows 화면 녹화 또는 OBS로 캡처하세요.', 7000);
      return;
    }
    toast('공유 창에서 "이 탭"을 선택하고, 가능하면 "탭 오디오 공유"를 켜세요. 확인 후 자동으로 0초부터 녹화합니다.', 6500);
    var opts = {
      video: { frameRate: { ideal: 60, max: 60 } }, audio: true,
      preferCurrentTab: true, selfBrowserSurface: 'include',
      surfaceSwitching: 'exclude', systemAudio: 'include'
    };
    navigator.mediaDevices.getDisplayMedia(opts).then(function (stream) {
      recStream = stream;
      var mime = pickMime();
      var bits = 24000000;
      try {
        recorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: bits } : { videoBitsPerSecond: bits });
      } catch (err) { recorder = new MediaRecorder(stream); }
      recChunks = [];
      recorder.ondataavailable = function (e) { if (e.data && e.data.size) recChunks.push(e.data); };
      recorder.onstop = function () {
        var blob = new Blob(recChunks, { type: recorder.mimeType || 'video/webm' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'CCC_STORM_II_Opening_v2.' + ((recorder.mimeType || '').indexOf('mp4') >= 0 ? 'mp4' : 'webm');
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 8000);
        toast('녹화가 저장되었습니다: ' + a.download + ' (' + Math.round(blob.size / 1048576) + ' MB)', 7000);
      };
      stream.getVideoTracks()[0].addEventListener('ended', function () { stopRecording(); });
      recording = true;
      document.body.classList.add('rec');
      document.body.classList.add('no-hud');
      pause();
      seek(0);
      setTimeout(function () { recorder.start(200); play(); }, 260);
    }).catch(function () {
      toast('화면 공유가 취소되었습니다. 전체화면(F)으로 재생한 뒤 OS 화면 녹화를 쓰셔도 됩니다.', 6000);
    });
  }

  function stopRecording() {
    if (!recording) return;
    recording = false;
    document.body.classList.remove('rec');
    document.body.classList.remove('no-hud');
    try { if (recorder && recorder.state !== 'inactive') recorder.stop(); } catch (e) { }
    if (recStream) {
      recStream.getTracks().forEach(function (t) { try { t.stop(); } catch (e) { } });
      recStream = null;
    }
    showHUD(true);
    pause();
  }

  /* =========================================================== EVENTS */
  function resize() {
    var s = Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
    document.documentElement.style.setProperty('--s', s.toFixed(5));
  }
  window.addEventListener('resize', resize);

  $('btnPlay').addEventListener('click', function () { toggle(); });
  $('btnStart').addEventListener('click', function () {
    $('start').classList.add('gone');
    seek(0);
    play();
    bumpHUD();
  });
  $('btnMute').addEventListener('click', function () {
    audio.muted = !audio.muted;
    document.body.classList.toggle('muted', audio.muted);
  });
  $('btnFull').addEventListener('click', function () {
    if (!document.fullscreenElement) (document.documentElement.requestFullscreen || function () { })();
    else document.exitFullscreen();
  });
  $('btnRec').addEventListener('click', startRecording);

  document.addEventListener('keydown', function (e) {
    var k = e.key;
    if (k === ' ' || k === 'Spacebar') { e.preventDefault(); toggle(); }
    else if (k === 'ArrowRight') { e.preventDefault(); seek(getT() + (e.shiftKey ? 5 : 1)); }
    else if (k === 'ArrowLeft') { e.preventDefault(); seek(getT() - (e.shiftKey ? 5 : 1)); }
    else if (k === 'ArrowUp') { e.preventDefault(); masterGain = clamp(masterGain + 0.1, 0, 1); render(getT()); }
    else if (k === 'ArrowDown') { e.preventDefault(); masterGain = clamp(masterGain - 0.1, 0, 1); render(getT()); }
    else if (k === 'f' || k === 'F') { $('btnFull').click(); }
    else if (k === 'r' || k === 'R') { startRecording(); }
    else if (k === 'm' || k === 'M') { $('btnMute').click(); }
    else if (k === 'Home') { seek(0); }
    else if (k >= '1' && k <= '4') {
      var i = parseInt(k, 10) - 1;
      if (TL.markers[i]) seek(TL.markers[i].t);
    }
    if (k === ' ') bumpHUD();
  });

  viewport.addEventListener('mousemove', bumpHUD);
  viewport.addEventListener('click', function (e) {
    if (e.target.closest && e.target.closest('#hud')) return;
    if ($('start').classList.contains('gone')) toggle();
  });

  /* ============================================================ BOOT */
  var FONT_OK = false;

  function preload() {
    var list = [];
    if (document.fonts && document.fonts.load) {
      list.push(document.fonts.load('700 100px GerTT').then(function (f) { FONT_OK = f && f.length > 0; return f; })
        .catch(function () { FONT_OK = false; }));
      list.push(document.fonts.load('600 12px InterV'));
    }
    if (audio && audio.readyState < 1) {
      list.push(new Promise(function (res) {
        audio.addEventListener('loadedmetadata', function () { res(); }, { once: true });
        audio.addEventListener('error', function () { res(); }, { once: true });
        setTimeout(res, 8000);
      }));
    }
    if (audio) audio.addEventListener('error', function () { goFallback(); });

    /* first paint only needs the first few sources decoded */
    var soon = [1, 2, 5, 6, 'hook'];
    soon.forEach(function (k) {
      var P = PLANES[k];
      if (!P) return;
      list.push(new Promise(function (res) {
        if (P.v.readyState >= 1) return res();
        P.v.addEventListener('loadedmetadata', function () { res(); }, { once: true });
        setTimeout(res, 5000);
      }));
    });
    return Promise.all(list.map(function (p) { return p && p.catch ? p.catch(function () { }) : null; }));
  }

  function init() {
    resize();
    buildHUD();
    buildTypeString(TYPED.typo);
    preload().then(function () {
      measureType();
      typeCount_apply(0);
      var note = $('preloadNote');
      if (note) note.style.display = 'none';
      render(0);
      lastRendered = 0;
      drawHUD(0);
      document.body.classList.remove('playing');
      if (!FONT_OK) {
        document.body.classList.add('no-gertt');
        console.warn('[CCC] GerTT did not report as loaded; falling back to system sans.');
      }
    });
    requestAnimationFrame(loop);
  }

  /* debug / test hook */
  window.CCC = {
    seek: function (t) { seek(t); },
    render: function (t) { render(t); },
    play: play, pause: pause, getT: getT,
    duration: DUR,
    fontOK: function () { return FONT_OK; },
    state: function () { return { scene: curScene, t: tNow, playing: playing, fallback: fallback }; },
    planes: function () {
      return PLANE_ORDER.map(function (P) {
        return { shot: P.key, on: P.on, w: P.el.style.width, h: P.el.style.height, op: P.el.style.opacity };
      });
    }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
