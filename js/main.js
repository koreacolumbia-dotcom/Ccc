/* =====================================================================
   COLUMBIA CREATOR CREW — STORM II  ·  30s web opening  ·  v3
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
    v.poster = s.jpg || '';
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
    var P = { key: k, el: d, v: v, on: false, want: 0, rate: 1, crop: null,
              src: s.mp4, loaded: false };
    PLANES[k] = P;
    PLANE_ORDER.push(P);
    return P;
  }

  /* v4 — 43 sources live in one page, so a plane only pulls its file when
     the edit is about to need it (plus a 2.2s look-ahead). The poster
     holds the frame until the file answers. */
  function loadPlane(P) {
    if (!P || P.loaded) return;
    P.loaded = true;
    P.v.src = P.src;
    P.v.load();
    P.v.addEventListener('loadeddata', function () {
      if (P.on) { try { P.v.currentTime = P.want || 0; } catch (e) { } }
    });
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
    loadPlane(P);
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

  /* split-screen seams — Columbia blue hairlines on the panel edges */
  var seamsBox = $('seams');
  var SEAMS = seamsBox ? Array.prototype.slice.call(seamsBox.querySelectorAll('i')) : [];
  function drawSeams(list) {
    for (var i = 0; i < SEAMS.length; i++) {
      var s = list[i];
      if (!s) { setS(SEAMS[i], 'opacity', '0'); continue; }
      setS(SEAMS[i], 'left', r1(s.x) + 'px');
      setS(SEAMS[i], 'top', r1(s.y) + 'px');
      setS(SEAMS[i], 'height', r1(s.h) + 'px');
      setS(SEAMS[i], 'opacity', String(r3(s.op)));
    }
  }

  /* the edit: place every active cut for time t */
  function renderPlanes(t) {
    var i, P;
    var seamList = [];

    /* pull the next two seconds of footage while this frame runs */
    for (i = 0; i < CUTS.length; i++) {
      var cn = CUTS[i];
      if (cn.t0 > t - 0.4 && cn.t0 < t + 2.2) loadPlane(PLANES[cn.shot]);
    }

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

      /* blue hairline on the split edge */
      if (c.seam && seamList.length < SEAMS.length) {
        var sx = c.seam[0];
        for (var si = 0; si < c.seam.length && seamList.length < SEAMS.length; si++) {
          seamList.push({ x: c.seam[si], y: r[1], h: r[3], op: op });
        }
      }

      /* slow push-in / pull-out of the picture inside the window */
      var pu = (c.push || [1.02, 1.10]);
      var pr = c.t1 > c.t0 ? c01((t - c.t0) / (c.t1 - c.t0)) : 0;
      if (c.step) pr = Math.round(pr * c.step) / c.step;
      var sc = lerp(pu[0], pu[1], ease.inOutSine(pr));
      /* X8-style stretch: the panel lands distorted and snaps back */
      var sx = 1, sy = 1;
      if (c.stretch) {
        var ks = ease.outCubic(c01((t - c.t0) / (c.stretchDur || 0.28)));
        sx = lerp(c.stretch[0], 1, ks);
        sy = lerp(c.stretch[1], 1, ks);
      }
      setS(P.v, 'transform', 'scale(' + r3(sc * sx) + ',' + r3(sc * sy) + ')');
      if (P.grade !== (c.grade || 'none')) { P.grade = c.grade || 'none'; P.v.style.filter = P.grade; }
      setS(P.v, 'objectPosition', c.pos || '50% 50%');

      P.on = true;
      setWant(P, (t - c.t0) * (c.rate || 1) + (c.off || 0), c.rate || 1);
    }

    drawSeams(seamList);
  }

  /* ============================================================ SCENE A */
  var stage = $('stage'), viewport = $('viewport');
  var scA = $('sc-name'), scB = $('sc-drop'), scC = $('sc-edit'), scE = $('sc-end');
  var pushA = $('pushA'), aBrand = $('aBrand');

  /* ---- the type stage: grid, glow, credit rail, ticker (0 → 15.6) ---- */
  var typeStage = $('typeStage'), tsGrid = $('tsGrid'), tsGlow1 = $('tsGlow1'), tsGlow2 = $('tsGlow2');
  var tsTicker = $('tsTicker'), aSide = $('aSide'), aGhost = $('aGhost'), tsCol = $('tsCol');
  var tsUnit = 0, sideUnit = 0;

  function measureStage() {
    if (tsTicker) tsUnit = tsTicker.getBoundingClientRect().width / 6 || 0;
    if (aSide) sideUnit = aSide.getBoundingClientRect().height / 3 || 0;
  }

  function renderTypeStage(t) {
    var op = 1 - ease.inOutSine(tw(t, 15.28, 15.60));
    setS(typeStage, 'opacity', r3(op));
    var v = op > 0.01 ? 'visible' : 'hidden';
    if (typeStage.style.visibility !== v) typeStage.style.visibility = v;
    if (op <= 0.01) return;

    /* the grid drifts a hair; the two glows breathe against each other */
    setS(tsGrid, 'transform', 'translate3d(' + r1(-6 + t * 1.6) + 'px,' + r1(-4 + t * 2.2) + 'px,0)');
    setS(tsGlow1, 'transform', 'translate3d(' + r1(Math.sin(t * 0.26) * 54) + 'px,' + r1(Math.cos(t * 0.21) * 38) + 'px,0)');
    setS(tsGlow2, 'transform', 'translate3d(' + r1(Math.cos(t * 0.19) * -62) + 'px,' + r1(Math.sin(t * 0.24) * -40) + 'px,0)');

    if (tsUnit > 4) {
      var x = -((t * 46) % tsUnit);
      setS(tsTicker, 'transform', 'translate3d(' + r2(x) + 'px,0,0)');
    }
    if (sideUnit > 4) {
      var y = -((t * 26) % sideUnit);
      setS(aSide, 'transform', 'translate3d(0,' + r2(y) + 'px,0)');
    }
    if (tsCol) setS(tsCol, 'transform', 'scaleY(' + r3(ease.inOutCubic(tw(t, 1.10, 2.30))) + ')');
  }

  /* the draft number behind the lockup — changes on every rewrite */
  var GHOST_T = [1.62, 3.58, 5.58, 9.18];
  function renderGhost(t) {
    var i = 0, k;
    for (k = 0; k < GHOST_T.length; k++) if (t >= GHOST_T[k]) i = k;
    var s = GHOST_T[i];
    var a = ease.outCubic(tw(t, s, s + 0.55));
    var out = 1 - ease.inCubic(tw(t, 10.16, 10.58));
    var label = '0' + (i + 1);
    if (aGhost.textContent !== label) aGhost.textContent = label;
    setS(aGhost, 'opacity', r3(a * out));
    setS(aGhost, 'transform', 'translate3d(0,' + r1((1 - a) * 40) + 'px,0) scale(' + r3(1.07 - 0.07 * a) + ')');
  }

  var histEyebrow = $('histEyebrow'), histHair = $('histHair'), histPeriod = $('histPeriod'), histList = $('histList');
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
    renderGhost(t);

    /* history head — clears as the adopted name takes over */
    var hk = ease.outCubic(tw(t, 0.95, 1.55));
    var outA = 1 - ease.inOutSine(tw(t, 9.42, 9.88));
    histEyebrow.style.opacity = r2(hk * outA);
    histEyebrow.style.transform = 'translate3d(0,' + r1((1 - hk) * 12) + 'px,0)';
    histHair.style.transform = 'scaleX(' + r3(ease.inOutCubic(tw(t, 1.05, 1.85))) + ')';
    var hp = ease.outCubic(tw(t, 1.30, 1.90));
    histPeriod.style.opacity = r2(hp * outA);
    histPeriod.style.transform = 'translate3d(0,' + r1((1 - hp) * 10) + 'px,0)';
    if (histList) histList.style.opacity = r3(outA);
    if (aBrand) aBrand.style.opacity = r2(ease.outCubic(tw(t, 0.60, 1.30)) * outA);

    /* history rows: appear — tear — dim */
    var rows = [
      { inT: 1.62, strikeT: 2.46, dimT: 2.78 },
      { inT: 3.58, strikeT: 4.60, dimT: 4.94 },
      { inT: 5.58, strikeT: 8.96, dimT: 9.30 },
      { inT: 9.18, strikeT: -1, dimT: -1 }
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

    /* ---- 04 CREATOR CREW : adopted, then absorbed by the drop ---- */
    if (t >= 9.26) {
      letters(nmChars[3], t, 9.28, 0.016, 0.44, 44);
      var s4 = ease.outCubic(tw(t, 9.72, 10.02));
      nmSub[3].style.opacity = r2(s4);
      nmSub[3].style.transform = 'translate3d(0,' + r1((1 - s4) * 10) + 'px,0)';
      /* 9.96 → 10.62 : the name is pulled into the lens; the drop lands on it */
      var ab = ease.inCubic(tw(t, 9.96, 10.62));
      nm[3].style.opacity = r2(1 - ab * 0.96);
      nm[3].style.filter = ab > 0.004 ? 'blur(' + r2(ab * 18) + 'px) brightness(' + r3(1 + ab * 0.5) + ')' : 'none';
      nm[3].style.clipPath = 'inset(' + r1(ab * 20) + '% ' + r1(ab * 12) + '% ' + r1(ab * 20) + '% ' + r1(ab * 6) + '%)';
      nm[3].style.transform = 'translate3d(' + r1(-ab * 130) + 'px,' + r1(-ab * 16) + 'px,0) scale(' + r3(1 + ab * 1.5) + ')';
      nm[3].style.transformOrigin = '50% 55%';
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

  /* ============================================================ SCENE B
     10.69 → 15.64 : the name is set. Five typographic beats, no footage.
     lockup → crop → blue-field stack → repeat → full bleed.
     Every beat is cut on a measured onset.
     =================================================================== */
  var bLock = $('bLock'), bBrand = $('bBrand'), bRule2 = $('bRule2'), bSub2 = $('bSub2');
  var blHead = $('blHead');
  var bChars0 = splitLetters(bBrand), bChars1 = splitLetters($('bNameL1')), bChars2 = splitLetters($('bNameL2'));
  var bCrop = $('bCrop'), bcWord = $('bcWord'), bcGhost = $('bcGhost');
  var bStack = $('bStack'), bsField = $('bsField');
  var bsRows = [$('bs1'), $('bs2'), $('bs3')];
  var bMarq = $('bMarq'), bmRows = [$('bm1'), $('bm2'), $('bm3'), $('bm4')];
  var bFinal = $('bFinal'), bfInner = $('bfInner');
  var bfRows = bfInner ? Array.prototype.slice.call(bfInner.children) : [];
  var bTagL = $('bTagL'), bTagR = $('bTagR'), bTagBR = $('bTagBR'), bTC = $('bTC');

  function show(el, on, disp) {
    if (!el) return;
    var d = on ? (disp || 'block') : 'none';
    if (el.__d !== d) { el.__d = d; el.style.display = d; }
  }

  /* a word that slams out of the lens: falls in, overshoots, settles */
  function slam(chars, t, t0, stagger, dur) {
    if (!chars || !chars.length) return 1;
    var last = 0;
    for (var i = 0; i < chars.length; i++) {
      var k = c01((t - (t0 + i * stagger)) / dur);
      var e = ease.outQuint(k);
      setS(chars[i], 'opacity', r2(c01(k * 14)));
      setS(chars[i], 'transform',
        'translate3d(0,' + r1((1 - e) * -36) + 'px,0) scale(' + r3(1 + (1 - e) * 0.24) + ')');
      if (e > last) last = e;
    }
    return last;
  }

  function tagIn(el, t, t0, t1, t2, t3) {
    if (!el) return;
    var a = ease.outCubic(tw(t, t0, t1));
    var b = t2 ? ease.inCubic(tw(t, t2, t3)) : 0;
    el.style.opacity = r2(a * (1 - b));
    el.style.transform = 'translate3d(0,' + r1((1 - a) * 10 - b * 10) + 'px,0)';
  }

  /* the repeat rows: four centred copies of the name */
  (function buildMarq() {
    for (var i = 0; i < bmRows.length; i++) {
      if (bmRows[i]) bmRows[i].textContent = 'COLUMBIA CREATOR CREW';
    }
  })();

  function sceneB(t) {
    /* corner labels — gone before the tone flip */
    tagIn(bTagL, t, 10.72, 11.06, 15.24, 15.58);
    tagIn(bTagR, t, 10.76, 11.10, 15.24, 15.58);
    tagIn(bTagBR, t, 10.84, 11.18, 15.24, 15.58);

    var p = punch(t);

    /* ---------------- 01 · 10.69 the poster lockup, centred -------- */
    var lockOn = t >= 10.66 && t < 11.96;
    show(bLock, lockOn, 'flex');
    if (lockOn) {
      var bk = ease.outCubic(tw(t, 10.70, 11.04));
      if (blHead) blHead.style.opacity = r2(bk);
      /* one stack, three lines : the brand, then the name */
      slam(bChars0, t, 10.70, 0.014, 0.26);
      slam(bChars1, t, 10.76, 0.017, 0.26);
      slam(bChars2, t, 10.86, 0.019, 0.26);

      var rk = ease.outCubic(tw(t, 11.04, 11.46));
      bRule2.style.transform = 'scaleX(' + r3(rk) + ')';
      var sk = ease.outCubic(tw(t, 11.22, 11.58));
      bSub2.style.opacity = r2(sk);
      bSub2.style.transform = 'translate3d(0,' + r1((1 - sk) * 9) + 'px,0)';

      /* 11.81 — the block lifts off the centre of the frame, hard */
      var ex = ease.inCubic(tw(t, 11.74, 11.94));
      bLock.style.opacity = r2(1 - ex);
      bLock.style.filter = ex > 0.004 ? 'blur(' + r2(ex * 14) + 'px)' : 'none';
      bLock.style.transform = 'scale(' + r3(1 + ex * 0.10 + p * 0.012) + ')';
    }

    /* ---------------- 02 · 11.81 one wordmark line ---------------- */
    var cropOn = t >= 11.76 && t < 12.82;
    show(bCrop, cropOn);
    if (cropOn) {
      var ca = ease.outQuint(tw(t, 11.78, 12.06));
      var cz = 1 + 0.05 * ease.inOutSine(tw(t, 11.78, 12.72));
      /* the line opens out of the centre of the frame, left and right */
      var side = (1 - ca) * 46;
      /* 12.69 — and wipes away upward into the blue field */
      var cx = ease.inCubic(tw(t, 12.64, 12.82));
      bcWord.style.transform = 'translateY(-50%) scale(' + r3(cz * (1 + 0.09 * (1 - ca))) + ')';
      bcWord.style.opacity = r2(c01(tw(t, 11.78, 11.86)) * (1 - cx));
      bcWord.style.clipPath = 'inset(' + r1(cx * 100) + '% ' + r1(side) + '% 0 ' + r1(side) + '%)';
      bcGhost.style.opacity = r2(0.85 * c01(tw(t, 11.80, 12.08)) * (1 - cx));
      bcGhost.style.transform = 'translateX(-50%) translate3d(0,' + r1((t - 11.76) * -8) + 'px,0)';
      bcGhost.style.clipPath = cx > 0.01 ? 'inset(' + r1(cx * 100) + '% 0 0 0)' : 'none';
    }

    /* ---------------- 03 · 12.69 three lines on a blue field -------- */
    var stackOn = t >= 12.62 && t < 13.50;
    show(bStack, stackOn);
    if (stackOn) {
      var fa = ease.inOutCubic(tw(t, 12.62, 12.82));
      bsField.style.transform = 'scaleX(' + r3(fa) + ')';
      for (var i = 0; i < 3; i++) {
        var row = bsRows[i];
        var ti = 12.69 + i * 0.25;
        var kin = ease.outQuint(tw(t, ti, ti + 0.28));
        row.style.opacity = r2(c01(kin * 2));
        row.style.transform = 'translate3d(0,' + r1((1 - kin) * 40) + 'px,0)';
      }
      /* 13.26 — the field flips: white plate, Columbia blue type */
      var inv = t >= 13.26;
      if (bStack.__inv !== inv) { bStack.__inv = inv; bStack.classList.toggle('inv', inv); }
    }

    /* ---------------- 04 · 13.50 the name, repeated ---------------- */
    var marqOn = t >= 13.50 && t < 14.58;
    show(bMarq, marqOn);
    if (marqOn) {
      var q = Math.floor(t * 12) / 12;              /* 12fps held */
      for (var j = 0; j < bmRows.length; j++) {
        var el = bmRows[j];
        if (!el) continue;
        var kin2 = ease.outCubic(tw(t, 13.44 + j * 0.015, 13.52 + j * 0.015));
        var kout2 = ease.inCubic(tw(t, 14.42, 14.56));
        var ph = Math.sin(q * 3.0 + j * 1.15);
        el.style.opacity = r2(kin2 * (1 - kout2) * (1 - kout2 * 0.2));
        el.style.transform = 'translate3d(0,' + r1((1 - kin2) * (j % 2 ? 22 : -22) + ph * 2.5) + 'px,0)';
      }
    }

    /* ---------------- 05 · 14.54 full bleed, then condensed -------- */
    var finalOn = t >= 14.52 && t < 15.68;
    show(bFinal, finalOn);
    if (finalOn) {
      var cond = ease.inOutCubic(tw(t, 15.10, 15.44));
      var pb = 1 + p * 0.010;
      bfInner.style.transform = 'translate3d(0,' + r1(-cond * 20) + 'px,0) scale(' +
        r3(pb * (1 - cond * 0.10)) + ',' + r3(pb * (1 + cond * 0.02)) + ')';
      for (var m = 0; m < 3; m++) {
        var ft = 14.56 + m * 0.015;
        var fk = ease.outQuint(tw(t, ft, ft + 0.22));
        var fo2 = ease.inCubic(tw(t, 15.48, 15.64));
        bfRows[m].style.clipPath = fk >= 0.999 ? 'none' : 'inset(0 ' + r1((1 - fk) * 100) + '% 0 0)';
        bfRows[m].style.transform = 'translate3d(' + r1((1 - fk) * -60) + 'px,0,0)';
        bfRows[m].style.opacity = r2(1 - fo2);
      }
    }

    /* timecode readout rolls with the clock */
    var fr = Math.floor((t % 1) * 24);
    var tc = 'TC 00:00:' + pad2(Math.floor(t)) + ':' + pad2(fr);
    if (bTC.textContent !== tc) bTC.textContent = tc;
  }
  /* ============================================================ SCENE C */
  var chs = [$('ch1'), $('ch2'), $('ch3'), $('ch4')];
  var CH = [
    { t0: 15.64, t1: 17.36 },
    { t0: 17.36, t1: 19.09 },
    { t0: 19.09, t1: 20.47 },
    { t0: 20.47, t1: 21.33 }
  ];

  var cCoord = $('cCoord'), cCut = $('cCut'), cProgFill = $('cProgFill'), cProgTicks = $('cProgTicks');
  var cMetT = document.querySelector('#sc-edit .c-met-t');
  var C_SPAN = CUE.D - CUE.C;             /* 15.64 → 25.00 : the crew montage */

  (function buildProgTicks() {
    if (!cProgTicks) return;
    var b = TL.beats || [];
    var n = 0;
    for (var i = 0; i < b.length; i++) {
      if (b[i] <= CUE.C || b[i] >= CUE.D) continue;
      n++;
      var tk = document.createElement('i');
      tk.style.left = r1(((b[i] - CUE.C) / C_SPAN) * 1000) / 10 + '%';
      cProgTicks.appendChild(tk);
    }
    if (cMetT) cMetT.textContent = '/ ' + (n < 10 ? '0' : '') + n;
  })();

  function sceneC(t) {
    var ck2 = ease.outCubic(tw(t, CUE.C + 0.05, CUE.C + 0.30));
    cCoord.style.opacity = r2(ck2);

    /* motion graphics: the cut counter and the blue rail */
    cProgFill.style.width = r1(c01((t - CUE.C) / C_SPAN) * 100) + '%';
    var n = 1;
    for (var bi = 0; bi < TL.beats.length; bi++) if (t >= TL.beats[bi]) n = bi + 1;
    var ns = (n < 10 ? '0' : '') + n;
    if (cCut.textContent !== ns) cCut.textContent = ns;

    for (var i = 0; i < 4; i++) {
      var el = chs[i], c = CH[i];
      var on = t >= c.t0 && t <= c.t1 + 0.16;
      el.style.display = on ? 'block' : 'none';
      if (!on) continue;
      var a = ease.outCubic(tw(t, c.t0 + 0.04, c.t0 + 0.26));
      var b = ease.inCubic(tw(t, c.t1 - 0.14, c.t1 + 0.06));
      el.style.opacity = r2(a * (1 - b));
      el.style.transform = 'translate3d(0,' + r1((1 - a) * 18 - b * 10) + 'px,0)';
      var hair = el.querySelector('.ch-hair');
      hair.style.width = r1(72 * ease.inOutCubic(tw(t, c.t0 + 0.06, c.t0 + 0.34))) + 'px';
      var nmEl = el.querySelector('.ch-name');
      nmEl.style.opacity = r2(ease.outCubic(tw(t, c.t0 + 0.10, c.t0 + 0.34)));
      nmEl.style.letterSpacing = r3(lerp(0.24, 0.14, ease.outCubic(tw(t, c.t0 + 0.10, c.t0 + 0.40)))) + 'em';
      var tech = el.querySelector('.ch-tech');
      tech.style.opacity = r2(ease.outCubic(tw(t, c.t0 + 0.16, c.t0 + 0.42)));
    }
  }

  /* ============================================================ SCENE E
     25.00 → 30.00 : the 80-reel wall, which exists nowhere before this
     point, is pulled out and then keeps breathing under a three-line
     lockup. Type sits dead centre; the mark sits at the foot.

     v6.1 — the last three words land like a print hit, not a caption:
       25.15 / 25.32 / 25.50  each line drops out of scale 1.42 + blur 14
                              and a hot halo, onto its mark (0.24s), then
                              settles (0.26s) with a hair of rebound;
                              no clip-path anywhere on the type
       25.56                  one anamorphic blue-white flare behind the
                              type, and a low-end camera kick that moves
                              the whole ending card as one piece
       25.62                  the hairline tears out of the centre, hot,
                              and settles square; a gold light runs it
       26.14 / 26.34          FINAL SESSION and the mark land heavy
       30.00                  nothing fades — the frame is held sharp
     =================================================================== */
  var endStack = $('endStack'), endLogo = $('endLogo'), endRule = $('endRule');
  var endYear = $('endYear'), endKicker = $('endKicker'), endLight = $('endLight');
  var endLines = [$('endL1'), $('endL2'), $('endL3')];
  var endHit = $('endHit'), endHitCore = $('endHitCore'), endHitGlow = $('endHitGlow');
  var endHitBar = $('endHitBar');
  var endRuleGlow = $('endRuleGlow'), endRuleHot = $('endRuleHot');
  var endGradeL = $('endGrade');

  var SLAM_T = [25.15, 25.32, 25.50];      /* the three hits, on the record */
  var HIT_T = 25.60;                       /* the flare / the kick */
  /* the resting halo — applied once the line has focused (a shadow under a
     14px blur is invisible, so it is dropped while the filter is live) */
  var REST_SHADOW = '0 14px 60px rgba(0,16,36,.72), 0 0 96px rgba(96,190,255,.34), 0 0 34px rgba(226,244,255,.18)';

  /* one damped low-end punch — a kick, not a shake */
  function endKick(t) {
    var tau = t - HIT_T;
    if (tau < 0 || tau > 0.62) return null;
    var env = Math.exp(-tau / 0.115);
    return { y: 14 * env * Math.sin(tau * Math.PI * 11), s: 1 + 0.011 * env };
  }
  /* the kick moves #planes and #endGrade too, so it is always cleared
     when the end card is left — a scrub back to 24.00 must not find
     the montage still shifted */
  function endReset() {
    if (!endKick.__on) return;
    endKick.__on = false;
    setS(planesBox, 'transform', '');
    setS(endGradeL, 'transform', '');
    setS(scE, 'transform', '');
  }

  function sceneE(t) {
    /* 2026 — sets a beat before the first word */
    var yk = ease.outCubic(tw(t, 25.02, 25.30));
    setS(endYear, 'opacity', r2(c01(tw(t, 25.02, 25.18))));
    setS(endYear, 'transform', 'translate3d(0,' + r1((1 - yk) * 14) + 'px,0)');

    /* the light the type catches at the hit — the flare carries it, so the
       type's own shadow stays a single static pass (a per-frame animated
       text-shadow would re-raster three 198px lines every frame) */

    /* THE SLAM — 1.42 + blur 14 + a hot halo, dropped onto the mark */
    for (var i = 0; i < 3; i++) {
      var ti = SLAM_T[i];
      var el = endLines[i];
      if (!el) continue;
      var tau = t - ti;
      if (tau <= 0) {
        setS(el, 'opacity', '0');
        setS(el, 'transform', 'translate3d(0,-14px,0) scale(1.42)');
        setS(el, 'filter', 'blur(14px)');
        continue;
      }
      var k = ease.outQuint(c01(tau / 0.24));            /* the drop */
      var sc = lerp(1.42, 0.985, k);                      /* a hair past */
      if (tau > 0.24) sc = lerp(0.985, 1, ease.outCubic(c01((tau - 0.24) / 0.26)));
      /* focus follows the whole drop, not the front of it */
      var bl = 14 * Math.pow(1 - c01(tau / 0.14), 2.0);   /* focus pulls in fast */
      var live = bl > 0.12;

      setS(el, 'opacity', r2(c01(tau / 0.07)));
      setS(el, 'transform', 'translate3d(0,' + r1(-14 * (1 - k)) + 'px,0) scale(' + r3(sc) + ')');
      setS(el, 'filter', live ? 'blur(' + r1(bl) + 'px)' : 'none');
      setS(el, 'textShadow', live ? 'none' : REST_SHADOW);
    }

    /* the anamorphic hit — one blue-white flare behind the type */
    var hop = 0, hx = 0.05, hy = 1;
    if (t > 25.50 && t < 26.10) {
      var atk = c01((t - 25.50) / 0.06);
      var dec = Math.exp(-Math.max(0, t - 25.56) / 0.115);
      var tail = 1 - c01((t - 25.52) / 0.52);
      hop = c01(atk * (dec * 0.94 + 0.10 * tail));
      hx = lerp(0.05, 1.32, ease.outExpo(c01((t - 25.52) / 0.34)));
      hy = lerp(0.55, 1.45, ease.outCubic(c01((t - 25.52) / 0.52)));
    }
    setS(endHit, 'opacity', r3(hop));
    /* nothing of the flare is painted when it is not firing */
    var hv = hop > 0.002 ? 'visible' : 'hidden';
    if (endHit.style.visibility !== hv) endHit.style.visibility = hv;
    setS(endHitCore, 'transform', 'scaleX(' + r3(hx) + ')');
    setS(endHitBar, 'opacity', r3(c01(hop * 0.92)));
    setS(endHitBar, 'transform', 'scaleX(' + r3(lerp(0.10, 1.18, ease.outExpo(c01((t - 25.52) / 0.40)))) + ')');
    setS(endHitGlow, 'opacity', r3(c01(hop * 0.8)));
    setS(endHitGlow, 'transform',
      'scale(' + r3(hy) + ',' + r3(lerp(0.55, 1.2, ease.outCubic(c01((t - 25.52) / 0.52)))) + ')');

    /* the hairline tears out of the centre — hot — then settles square */
    var rx = ease.outQuint(tw(t, 25.62, 26.04));
    if (t > 26.04 && t < 26.34) rx = 1 + 0.018 * (1 - tw(t, 26.04, 26.34));
    setS(endRule, 'transform', 'scaleX(' + r3(rx) + ')');

    /* gold light passes across twice — stronger now, and it runs the rule */
    var lp = 0, lx = -40;
    if (t > 26.44 && t < 28.00) { var u = (t - 26.44) / 1.56; lp = Math.sin(u * Math.PI); lx = lerp(-40, 40, u); }
    else if (t > 28.10 && t < 29.30) { var v = (t - 28.10) / 1.20; lp = Math.sin(v * Math.PI) * 0.78; lx = lerp(-40, 40, v); }
    setS(endLight, 'opacity', r2(lp));
    setS(endLight, 'transform', 'translate3d(' + r1(lx) + '%,0,0)');

    /* the rule's own burst, then a lit line that stays — plus the gold
       running along it during the two passes */
    var rg = t < 25.62 ? 0 : Math.exp(-(t - 25.62) / 0.34);
    var rbase = 0.44 * c01(tw(t, 25.70, 26.10));
    setS(endRuleGlow, 'opacity', r3(c01(rg * 0.95 + rbase + lp * 0.40)));
    setS(endRuleHot, 'opacity', r3(c01(lp * 0.95)));
    setS(endRuleHot, 'transform', 'translate3d(' + r1(lx * 8.5) + 'px,0,0) scaleX(' + r3(lerp(0.6, 1, c01(lp))) + ')');

    /* FINAL SESSION — lands heavy, then widens */
    var kk = ease.outQuint(tw(t, 26.14, 26.62));
    setS(endKicker, 'opacity', r2(c01(tw(t, 26.14, 26.42))));
    setS(endKicker, 'transform', 'translate3d(0,' + r1((1 - kk) * 10) + 'px,0)');
    var kls = r3(lerp(0.92, 0.58, kk));
    setS(endKicker, 'letterSpacing', kls + 'em');
    setS(endKicker, 'textIndent', kls + 'em');

    /* the mark at the foot — lands with weight, no clip */
    var lk = ease.outQuint(tw(t, 26.34, 26.94));
    setS(endLogo, 'opacity', r2(c01(tw(t, 26.34, 26.62))));
    setS(endLogo, 'transform', 'translate3d(0,' + r1((1 - lk) * 14) + 'px,0) scale(' + r3(lerp(1.14, 1, lk)) + ')');

    /* the low-end punch — the end card (type, scrim, flare, mark) kicks as
       one piece; the wall behind it is left still so the plate never has to
       re-composite while it is already being pulled out */
    var kick = endKick(t);
    if (kick) {
      setS(scE, 'transform', 'translate3d(0,' + r1(kick.y) + 'px,0) scale(' + r3(kick.s) + ')');
      endKick.__on = true;
    } else {
      endReset();
    }

    /* the block breathes in — and holds. Never dissolves. (unchanged from v6,
       so the held frame at 30.00 is framed exactly as it was) */
    var s = 1 + 0.034 * ease.inOutSine(tw(t, 25.40, 29.50));
    setS(endStack, 'transform', 'scale(' + r3(s) + ')');
  }

  /* ======================================================== TRANSITIONS */
  var flashEl = $('flash'), fadeEl = $('fadeout'), curtain = $('curtain'), endGrade = $('endGrade');
  var sweepEl = $('sweep'), sweepCore = sweepEl.querySelector('.sw-core'), sweepTrail = sweepEl.querySelector('.sw-trail');

  var FLASHES = [
    { t: 10.69, a: 1.00, k: 0.070 },
    { t: 11.76, a: 0.20, k: 0.038 },
    { t: 12.66, a: 0.26, k: 0.045 },
    { t: 13.24, a: 0.30, k: 0.038 },
    { t: 13.50, a: 0.14, k: 0.040 },
    { t: 14.54, a: 0.20, k: 0.040 },
    { t: 15.10, a: 0.12, k: 0.035 },
    { t: 15.43, a: 0.34, k: 0.030 },
    { t: 15.64, a: 0.52, k: 0.045 },
    { t: 21.33, a: 0.24, k: 0.060 },
    { t: 23.00, a: 0.34, k: 0.060 },
    { t: 25.00, a: 0.74, k: 0.085 },
    { t: 25.58, a: 0.15, k: 0.048 }
  ];

  function flashValue(t) {
    var v = 0;
    if (t >= 10.40 && t < CUE.B) v = 0.55 * Math.pow(tw(t, 10.40, CUE.B), 2.4);
    /* a bloom that grows into the tone flip */
    if (t >= 15.26 && t < CUE.C) v = Math.max(v, 0.34 * Math.pow(tw(t, 15.26, CUE.C), 2.2));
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
      var num = (typeof c === 'number');
      var ct = num ? c : c.t;
      var tin = num ? 0.14 : (c['in'] || 0.14);
      var tout = num ? 0.42 : (c.out || 0.42);
      var u = t - ct;                        /* u = 0 : fully closed */
      if (u < -tin || u > tout) continue;
      vis = true;
      var x;
      if (u < 0) x = lerp(-101, 0, ease.inOutCubic((u + tin) / tin));
      else x = lerp(0, 101, ease.inOutCubic(c01(u / tout)));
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

  /* ---- v4 FX: slits, tone strobe, inverted frames ------------------- */
  var slitsEl = $('slits');
  var SLIT_BARS = slitsEl ? Array.prototype.slice.call(slitsEl.querySelectorAll('i')) : [];
  var toneEl = $('tone');

  function renderSlits(t) {
    if (!slitsEl) return;
    var ev = null;
    for (var i = 0; i < TL.slits.length; i++) {
      var s = TL.slits[i];
      var u = t - s.t;
      if (u >= -0.03 && u <= 0.34) { ev = { s: s, u: u }; break; }
    }
    if (!ev) {
      if (slitsEl.style.visibility !== 'hidden') slitsEl.style.visibility = 'hidden';
      return;
    }
    if (slitsEl.style.visibility !== 'visible') slitsEl.style.visibility = 'visible';
    var hold = ev.s.hold == null ? 0.05 : ev.s.hold;
    for (var j = 0; j < SLIT_BARS.length; j++) {
      var st = (j % 3) * 0.012;
      var kin = c01((ev.u - st) / 0.055);
      var kout = c01((ev.u - st - hold) / 0.10);
      SLIT_BARS[j].style.transform = 'scaleY(' + r3(Math.min(kin, 1 - kout)) + ')';
    }
  }

  function renderTone(t) {
    if (!toneEl) return;
    var hit = null;
    for (var i = 0; i < TL.strobes.length; i++) {
      var s = TL.strobes[i];
      var u = t - s.t;
      if (u >= 0 && u <= (s.d || 0.11)) { hit = { s: s, u: u }; break; }
    }
    if (!hit) {
      if (toneEl.__on) { toneEl.style.opacity = '0'; toneEl.__on = 0; }
      return;
    }
    toneEl.__on = 1;
    toneEl.style.background = hit.s.c;
    toneEl.style.opacity = r2((hit.s.a || 0.13) * (1 - hit.u / (hit.s.d || 0.11)));
  }

  function renderInvert(t) {
    var inv = 0;
    for (var i = 0; i < TL.inverts.length; i++) {
      var s = TL.inverts[i];
      var u = t - s.t;
      if (u >= 0 && u < (s.d || 0.067)) { inv = 1; break; }
    }
    if (planesBox.__inv !== inv) {
      planesBox.__inv = inv;
      planesBox.style.filter = inv ? 'invert(1) contrast(1.08)' : 'none';
    }
  }

  /* optical bed: grain, gate weave, projector flicker, scan */
  var grain = $('grain'), scan = $('scan'), flicker = $('flicker');
  function renderOptics(t) {
    var f = Math.floor(t * 24);
    grain.style.backgroundPosition = ((f * 37) % 200) + 'px ' + ((f * 61) % 200) + 'px';
    scan.style.transform = 'translate3d(0,' + r1(((t * 190) % 1600) - 300) + 'px,0)';
    var fl = 0.012 + 0.020 * hash(f * 1.7) + 0.006 * Math.sin(t * 31.0);
    flicker.style.opacity = r3(fl);
    /* gate weave + frame-skip kicks on the hard cuts */
    var wx = (hash(f * 3.1) - 0.5) * 1.1;
    var wy = (hash(f * 5.3) - 0.5) * 1.1;
    for (var ki = 0; ki < TL.kicks.length; ki++) {
      var kd = t - TL.kicks[ki];
      if (kd >= 0 && kd < 0.075) {
        var ka = 1 - kd / 0.075;
        wx += (ki % 2 ? 1 : -1) * 8 * ka;
        wy += (ki % 3 === 0 ? 1 : -1) * 5 * ka;
      }
    }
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
    scE.classList.toggle('on', name === 'E');
    if (name !== 'E') endReset();
  }

  function render(t) {
    tNow = t;
    var name = 'A';
    if (t >= CUE.B) name = 'B';
    if (t >= CUE.C) name = 'C';
    if (t >= CUE.D) name = 'E';
    setScene(name);

    renderPlanes(t);
    renderCurtain(t);
    renderSweep(t);
    renderGate(t);
    renderSlits(t);
    renderTone(t);
    renderInvert(t);
    renderTypeStage(t);
    if (endGrade) setS(endGrade, 'opacity', String(r3(ease.inOutSine(tw(t, 25.00, 25.40)))));

    if (name === 'A') sceneA(t);
    else if (name === 'B') sceneB(t);
    else if (name === 'C') sceneC(t);
    else sceneE(t);

    renderOptics(t);
    flashEl.style.opacity = flashValue(t).toFixed(3);
    /* no dissolve into black : the last frame stays on screen (event screen) */
    fadeEl.style.opacity = '0';
    applyAudioFade(t);

    syncPlanes(playing);
    drawHUD(t);
  }

  /* audio: the record is let go under the lockup, 27.6 → 30.0 */
  function applyAudioFade(t) {
    if (!audio) return;
    var v = 1;
    if (t > 27.6) v = clamp(1 - Math.pow((t - 27.6) / 2.35, 1.5), 0, 1);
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
  var held = false;                     /* the end card is held after 30.00 */

  function audioUsable() { return !fallback && audio && audio.readyState >= 1; }

  function getT() {
    if (held) return DUR;
    if (audioUsable()) return audio.currentTime;
    if (playing) return fbBase + (performance.now() - fbStart) / 1000;
    return fbBase;
  }

  function seek(t) {
    held = false;
    t = clamp(t, 0, DUR);
    if (audioUsable()) { try { audio.currentTime = t; } catch (e) { } }
    fbBase = t; fbStart = performance.now();
    tNow = t;
    render(t);
    lastRendered = t;
  }

  function play() {
    if (tNow >= DUR - 0.02) seek(0);
    held = false;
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
    held = true;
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
    for (var s = 0; s <= Math.round(DUR); s += 5) {
      if (s === 0 || s === Math.round(DUR)) continue;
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
        a.download = 'CCC_STORM_II_Opening_v3.' + ((recorder.mimeType || '').indexOf('mp4') >= 0 ? 'mp4' : 'webm');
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

    /* first paint only needs the first few sources of the montage decoded */
    var soon = [];
    for (var ci = 0; ci < CUTS.length && soon.length < 8; ci++) {
      if (CUTS[ci].t0 < 17.4) soon.push(CUTS[ci].shot);
    }
    soon.forEach(function (k) {
      var P = PLANES[k];
      if (!P) return;
      loadPlane(P);
      list.push(new Promise(function (res) {
        if (P.v.readyState >= 1) return res();
        P.v.addEventListener('loadedmetadata', function () { res(); }, { once: true });
        setTimeout(res, 6000);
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
      measureStage();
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
