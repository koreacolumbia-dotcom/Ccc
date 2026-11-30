/* =====================================================================
   COLUMBIA CREATOR CREW — STORM II
   Audio-locked 45s opening. <audio>.currentTime is the master clock;
   every scene, camera move and letter is a pure function of that time,
   so the picture can never drift from the record.
   ===================================================================== */
(function () {
  'use strict';

  /* ---------------------------------------------------------- utils */
  var TL = window.TL;
  var DUR = TL.duration;
  var CUE = TL.cue;

  function $(id) { return document.getElementById(id); }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function c01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }
  function tw(t, a, b) { return c01((t - a) / (b - a)); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function r1(v) { return Math.round(v * 10) / 10; }

  var ease = {
    outCubic: function (k) { return 1 - Math.pow(1 - k, 3); },
    inCubic: function (k) { return k * k * k; },
    outQuint: function (k) { return 1 - Math.pow(1 - k, 5); },
    outExpo: function (k) { return k >= 1 ? 1 : 1 - Math.pow(2, -10 * k); },
    inOutCubic: function (k) { return k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; },
    inOutQuint: function (k) { return k < .5 ? 16 * Math.pow(k, 5) : 1 - Math.pow(-2 * k + 2, 5) / 2; },
    inOutSine: function (k) { return -(Math.cos(Math.PI * k) - 1) / 2; },
    outBack: function (k) { var c = 1.70158; return 1 + (c + 1) * Math.pow(k - 1, 3) + c * Math.pow(k - 1, 2); }
  };

  /* punch from measured onsets — used only for micro-motion */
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

  /* letters rise out of nothing; `dir` 1 = from below */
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
  function r2(v) { return Math.round(v * 100) / 100; }

  /* style writes are memoised: at rest a frame touches almost nothing */
  function setS(el, prop, val) {
    if (!el.__s) el.__s = {};
    if (el.__s[prop] === val) return;
    el.__s[prop] = val;
    el.style[prop] = val;
  }

  /* ------------------------------------------------------- video hub */
  var ALLV = [];
  function reg(v) { if (v) ALLV.push(v); return v; }

  function want(v, time, rate) {
    if (!v) return;
    v.__on = true;
    var d = v.duration || 0;
    if (v.loop && d > 0.05) {
      time = ((time % d) + d) % d;
    }
    v.__want = clamp(time, 0, (d || 60) - 0.03);
    if (rate && Math.abs(v.playbackRate - rate) > 0.02) v.playbackRate = rate;
  }

  function syncVideos(isPlaying) {
    for (var i = 0; i < ALLV.length; i++) {
      var v = ALLV[i];
      if (!v.__on) {
        if (!v.paused) v.pause();
        continue;
      }
      var tgt = v.__want || 0;
      if (!isPlaying) {
        if (!v.paused) v.pause();
        if (v.readyState >= 1 && Math.abs(v.currentTime - tgt) > 0.05) {
          try { v.currentTime = tgt; } catch (e) { }
        }
      } else {
        if (v.readyState >= 1 && Math.abs(v.currentTime - tgt) > 0.24) {
          try { v.currentTime = tgt; } catch (e) { }
        }
        if (v.paused && v.readyState >= 1) {
          var p = v.play();
          if (p && p.catch) p.catch(function () { });
        }
      }
    }
  }

  function setShot(v, n, poster) {
    if (!v) return;
    var key = String(n);
    if (v.dataset.shot === key) return;
    v.dataset.shot = key;
    var base = 'assets/video/shots/shot_' + (n < 10 ? '0' + n : n);
    v.src = base + '.mp4';
    if (poster !== false) v.poster = base + '.jpg';
    v.load();
  }

  /* ------------------------------------------------------- DOM refs */
  var stage = $('stage'), viewport = $('viewport');
  var scA = $('sc-name'), scB = $('sc-drop'), scC = $('sc-edit'), scD = $('sc-wall'), scE = $('sc-end');
  var pushA = $('pushA');
  var flashEl = $('flash'), wipeEl = $('wipe'), fadeEl = $('fadeout');
  var wipeBars = wipeEl ? wipeEl.querySelectorAll('i') : [];

  /* --------------------------------------------------- SCENE A refs */
  var histEyebrow = $('histEyebrow'), histHair = $('histHair'), histPeriod = $('histPeriod');
  var histItems = [$('h1'), $('h2'), $('h3'), $('h4')];
  var h3typo = $('h3typo'), h3fix = $('h3fix');
  var nm = [$('nm1'), $('nm2'), $('nm3'), $('nm4')];
  var nmStrike = nm.map(function (el) { return el ? el.querySelector('.strike') : null; });
  var nmSub = nm.map(function (el) { return el ? el.querySelector('.lock-sub') : null; });
  var nmChars = nm.map(function (el) {
    var n = el ? el.querySelector('.lock-name') : null;
    return n && n.getAttribute('data-letters') ? splitLetters(n) : null;
  });

  /* typewriter (#nm3) */
  var typeCharsBox = $('typeChars'), caret3 = $('caret3'), tunder3 = $('tunderline3');
  var note3 = $('note3');
  var TYPED = {
    typo: 'COLUMBIA NEXT EXPOLOR',
    fixed: 'COLUMBIA NEXT EXPLORER',
    pre: 14            /* length of "COLUMBIA NEXT " */
  };
  var typeChars = [];
  var typeOffsets = [];
  var typeIsFixed = false;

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
    for (var i = 0; i < typeChars.length; i++) {
      typeOffsets.push(typeChars[i].offsetLeft);
    }
    if (tunder3 && typeChars.length > TYPED.pre) {
      var a = typeChars[TYPED.pre].offsetLeft;
      var last = typeChars[typeChars.length - 1];
      tunder3.style.left = a + 'px';
      tunder3.style.width = (last.offsetLeft + last.offsetWidth - a) + 'px';
    }
  }
  function typeCount(n) {
    for (var i = 0; i < typeChars.length; i++) {
      var on = i < n;
      if (typeChars[i].__on !== on) {
        typeChars[i].__on = on;
        typeChars[i].classList.toggle('on', on);
        typeChars[i].style.opacity = on ? 1 : 0;
      }
    }
    var x = n < typeOffsets.length ? typeOffsets[n] : (typeChars.length ? typeChars[typeChars.length - 1].offsetLeft + typeChars[typeChars.length - 1].offsetWidth : 0);
    caret3.style.left = (x + 6) + 'px';
  }

  /* --------------------------------------------------- SCENE B refs */
  var dropBlue = $('dropBlue');
  var b1 = $('b1'), b1word = $('b1word'), b1rule = $('b1rule'), b1meta = $('b1meta');
  var b2 = $('b2'), b2frame = $('b2frame'), b2panel = $('b2panel'), b2eye = $('b2eye'), b2word = $('b2word');
  var b2items = [$('b2i1'), $('b2i2'), $('b2i3')];
  var b3 = $('b3'), b3k = $('b3k'), b3l = $('b3l'), b3r = $('b3r'), b3meta = $('b3meta');
  var tiles = [$('t1'), $('t2'), $('t3'), $('t4')];
  var vT = [reg($('vT1')), reg($('vT2')), reg($('vT3')), reg($('vT4'))];
  var b4 = $('b4'), b4foot = $('b4foot');
  var vB2 = reg($('vB2'));
  var b1Chars = splitLetters(b1word);
  var b4Chars = [splitLetters($('b4l1')), splitLetters($('b4l2'))];

  /* --------------------------------------------------- SCENE C refs */
  var editBg = $('editBg');
  var panels = [
    { box: $('p1'), v: reg($('vP1')) },
    { box: $('p2'), v: reg($('vP2')) },
    { box: $('p3'), v: reg($('vP3')) }
  ];
  var eblock = $('eblock'), ebEye = $('ebEye'), ebHead = $('ebHead'), ebBody = $('ebBody'), ebIdx = $('ebIdx');

  var EDIT = [
    {
      t0: CUE.C, bg: '#F2F1EC', theme: 'light', headSize: 104, bodyW: 520,
      p: [{ x: 96, y: 120, w: 760, h: 840, shot: 6 }, null, null],
      tx: { x: 916, y: 176, w: 908, h: 730 },
      eye: 'MISSION 01 — INDIVIDUAL', head: '19 CREATORS',
      body: 'Every clip shot by the crew, from the field.', idx: '01 / 04'
    },
    {
      t0: 18.51, bg: '#101216', theme: 'dark', headSize: 74, bodyW: 440,
      p: [{ x: 96, y: 120, w: 560, h: 840, shot: 14 }, null, { x: 1264, y: 120, w: 560, h: 840, shot: 16 }],
      tx: { x: 680, y: 150, w: 560, h: 800 },
      eye: 'MISSION 02 — TEAM', head: 'DIVIDED IN FOUR',
      body: 'Four teams. One frame. Nothing staged twice.', idx: '02 / 04'
    },
    {
      t0: 21.11, bg: '#F2F1EC', theme: 'dark', headSize: 72, bodyW: 640,
      p: [{ x: 96, y: 96, w: 852, h: 540, shot: 5 }, { x: 978, y: 96, w: 846, h: 540, shot: 20 }, null],
      tx: { x: 96, y: 664, w: 1728, h: 300, pad: 40, wide: true },
      eye: 'MISSION 03 — FINALE', head: '80 REELS',
      body: 'Straight from the camera roll, unedited and in order.', idx: '03 / 04'
    },
    {
      t0: 23.74, bg: '#101216', theme: 'dark', headSize: 96, bodyW: 420,
      p: [{ x: 96, y: 120, w: 1080, h: 840, shot: 13 }, null, null],
      tx: { x: 1216, y: 176, w: 608, h: 760 },
      eye: 'IN THE FIELD', head: 'ONE <em>CREW</em>',
      body: 'No set. No studio. Just the people who wore it.', idx: '04 / 04'
    }
  ];
  var editRects = [null, null, null];
  var editState = -1;
  var editStateT = -1;
  var editTextState = -1;

  /* --------------------------------------------------- SCENE D refs */
  var wallWrap = $('wallWrap'), vWall = reg($('vWall'));
  var wallTl = $('wallTl'), wallTr = $('wallTr'), wallStrip = $('wallStrip');
  var wsNum = $('wsNum');
  var scCut = $('scCut'), cutWord = $('cutWord'), cutCap = $('cutCap'), cutIdx = $('cutIdx');
  var vC1 = reg($('vC1')), vC2 = reg($('vC2'));

  var D3 = [
    { t: 34.00, a: 15, b: 21, word: '19', cap: 'CREATORS', idx: '01' },
    { t: 34.62, a: 2, b: 12, word: '80', cap: 'REELS', idx: '02' },
    { t: 35.20, a: 1, b: 24, word: 'ONE', cap: 'CREW', idx: '03' },
    { t: 35.87, a: 13, b: 14, word: '19', cap: 'CREATORS', idx: '04' },
    { t: 36.47, a: 16, b: 5, word: '80', cap: 'REELS', idx: '05' },
    { t: 36.85, a: 20, b: 6, word: 'ONE', cap: 'CREW', idx: '06' }
  ];

  /* --------------------------------------------------- SCENE E refs */
  var endBlue = $('endBlue'), endStack = $('endStack'), endLogo = $('endLogo');
  var endRule = $('endRule'), endFoot = $('endFoot'), endSig = $('endSig');
  var endChars = [splitLetters($('endW1')), splitLetters($('endW2'))];

  /* ===================================================== TRANSITIONS */
  var FLASHES = [
    { t: 10.69, a: 1.00, k: 0.075 },
    { t: 11.54, a: 0.26, k: 0.06 },
    { t: 13.16, a: 0.26, k: 0.06 },
    { t: 14.36, a: 0.24, k: 0.06 },
    { t: 15.64, a: 0.34, k: 0.07 },
    { t: 18.51, a: 0.20, k: 0.055 },
    { t: 21.11, a: 0.20, k: 0.055 },
    { t: 23.74, a: 0.20, k: 0.055 },
    { t: 26.46, a: 0.40, k: 0.07 },
    { t: 31.40, a: 0.14, k: 0.05 },
    { t: 34.00, a: 0.16, k: 0.05 },
    { t: 34.62, a: 0.12, k: 0.04 },
    { t: 35.20, a: 0.12, k: 0.04 },
    { t: 35.87, a: 0.12, k: 0.04 },
    { t: 36.47, a: 0.12, k: 0.04 },
    { t: 36.85, a: 0.12, k: 0.04 },
    { t: 37.41, a: 0.55, k: 0.07 }
  ];

  function flashValue(t) {
    var v = 0;
    if (t >= 10.40 && t < CUE.B) v = 0.62 * Math.pow(tw(t, 10.40, CUE.B), 2.2);
    for (var i = 0; i < FLASHES.length; i++) {
      var f = FLASHES[i];
      if (t >= f.t && t < f.t + 0.45) {
        var a = f.a * Math.exp(-(t - f.t) / f.k);
        if (a > v) v = a;
      }
    }
    return clamp(v, 0, 1);
  }

  function renderWipe(t) {
    /* blue shutter: the frame is covered at the drop, then lifts away */
    var start = CUE.B, end = CUE.B + 0.34;
    if (t < start || t > end) {
      if (wipeEl.style.visibility !== 'hidden') wipeEl.style.visibility = 'hidden';
      return;
    }
    wipeEl.style.visibility = 'visible';
    wipeEl.style.opacity = 1;
    for (var i = 0; i < wipeBars.length; i++) {
      var k = ease.outQuint(tw(t, start + i * 0.012, start + 0.17 + i * 0.012));
      wipeBars[i].style.transform = 'translate3d(0,' + r1(-k * 101) + '%,0)';
    }
  }

  /* ========================================================= SCENE A */
  function sceneA(t) {
    var D = CUE.B;

    /* slow push-in 1.00 → 1.08 over the whole prologue */
    var pk = ease.inOutSine(c01(t / D));
    var micro = Math.sin(t * 0.9) * 1.2;
    setS(pushA, 'transform', 'scale(' + (1 + 0.08 * pk).toFixed(4) + ') translate3d(0,' + r1(-8 * pk + micro * 0.25) + 'px,0)');

    /* history head */
    var hk = ease.outCubic(tw(t, 0.32, 0.92));
    histEyebrow.style.opacity = r2(hk);
    histEyebrow.style.transform = 'translate3d(0,' + r1((1 - hk) * 12) + 'px,0)';
    histHair.style.transform = 'scaleX(' + r2(ease.inOutCubic(tw(t, 0.45, 1.15))) + ')';
    histPeriod.style.opacity = r2(ease.outCubic(tw(t, 0.72, 1.25)));
    histPeriod.style.transform = 'translate3d(0,' + r1((1 - ease.outCubic(tw(t, 0.72, 1.25))) * 10) + 'px,0)';

    /* history rows: appear — strike — dim */
    var rows = [
      { inT: 1.52, strikeT: 2.42, dimT: 2.66 },
      { inT: 3.86, strikeT: 4.58, dimT: 4.80 },
      { inT: 5.46, strikeT: 7.16, dimT: 7.40 },
      { inT: 9.40, strikeT: -1, dimT: -1 }
    ];
    for (var i = 0; i < 4; i++) {
      var el = histItems[i], r = rows[i];
      var ai = ease.outCubic(tw(t, r.inT, r.inT + 0.45));
      el.style.opacity = r2(ai * 0.92);
      el.style.transform = 'translate3d(0,' + r1((1 - ai) * 14) + 'px,0)';
      var bar = el.querySelector('.bar');
      if (bar) bar.style.transform = 'scaleX(' + r2(r.strikeT > 0 ? ease.outCubic(tw(t, r.strikeT, r.strikeT + 0.22)) : 0) + ')';
      var done = r.dimT > 0 && t >= r.dimT;
      var live = (i === 3) && t >= r.inT;
      if (el.__done !== done) { el.__done = done; el.classList.toggle('done', done); }
      if (el.__live !== live) { el.__live = live; el.classList.toggle('live', live); }
    }
    /* row 3 text correction */
    if (h3typo && h3fix) {
      var fixed = t >= 8.18;
      if (h3typo.__f !== fixed) {
        h3typo.__f = fixed;
        h3typo.style.display = fixed ? 'none' : 'inline';
        h3fix.style.display = fixed ? 'inline' : 'none';
      }
    }

    /* ---- name 1 : COLUMBIA EVERYDAY CREW ---- */
    animateLockup(nm[0], nmChars[0], t, { inT: 0.72, inDur: 0.52, stagger: 0.020, dist: 52, subT: 1.30, strikeT: 2.32, strikeD: 0.26, outT: 2.80, outDur: 0.40, outDist: 38 });

    /* ---- name 2 : COLUMBIA NEXT GEN ---- */
    animateLockup(nm[1], nmChars[1], t, { inT: 3.28, inDur: 0.50, stagger: 0.026, dist: 52, subT: 3.82, strikeT: 4.48, strikeD: 0.26, outT: 4.94, outDur: 0.38, outDist: 38 });

    /* ---- name 3 : typed ---- */
    sceneAType(t);
    var nm3inK = ease.outCubic(tw(t, 5.40, 5.75));
    nm[2].style.opacity = r2(nm3inK * (1 - ease.inCubic(tw(t, 9.00, 9.30))));
    var shake = 0;
    if (t > 7.10 && t < 7.55) shake = Math.sin((t - 7.10) * 52) * 5 * (1 - tw(t, 7.10, 7.55));
    nm[2].style.transform = 'translateY(-50%) translate3d(' + r1(shake) + 'px,0,0)';
    nmStrike[2].style.transform = 'scaleX(' + r2(ease.outCubic(tw(t, 8.98, 9.18))) + ')';
    var sub3 = ease.outCubic(tw(t, 5.80, 6.20));
    nmSub[2].style.opacity = r2(sub3 * (1 - tw(t, 8.95, 9.25)));
    tunder3.style.transform = 'scaleX(' + r2(ease.outCubic(tw(t, 7.12, 7.34)) * (1 - tw(t, 8.20, 8.34))) + ')';
    var nk = ease.outCubic(tw(t, 7.28, 7.66));
    note3.style.opacity = r2(nk * (1 - tw(t, 8.12, 8.28)));
    note3.style.transform = 'translate3d(0,' + r1((1 - nk) * 8) + 'px,0)';

    /* ---- name 4 : COLUMBIA CREATOR CREW ---- */
    var n4in = t >= 9.36;
    if (n4in) {
      letters(nmChars[3], t, 9.40, 0.018, 0.55, 58, true);
      nmSub[3].style.opacity = r2(ease.outCubic(tw(t, 9.95, 10.30)));
      nmSub[3].style.transform = 'translate3d(0,' + r1((1 - ease.outCubic(tw(t, 9.95, 10.30))) * 10) + 'px,0)';
      var grow = 1 + 0.055 * ease.inOutSine(tw(t, 10.06, CUE.B));
      nm[3].style.opacity = 1;
      nm[3].style.transform = 'translateY(-50%) scale(' + grow.toFixed(4) + ')';
      nm[3].style.transformOrigin = '0% 60%';
    } else {
      nm[3].style.opacity = 0;
    }

    /* darkening just before the drop */
    var dim = tw(t, 10.30, CUE.B);
    scA.style.filter = dim > 0 ? 'brightness(' + (1 - 0.25 * dim).toFixed(3) + ')' : 'none';
  }

  function animateLockup(el, chars, t, o) {
    if (!el) return;
    var a = ease.outCubic(tw(t, o.inT, o.inT + 0.4));
    var out = o.outT > 0 ? ease.inCubic(tw(t, o.outT, o.outT + o.outDur)) : 0;
    el.style.opacity = r2(c01(a - out));
    el.style.transform = 'translateY(-50%) translate3d(0,' + r1(-o.outDist * out) + 'px,0)';
    if (chars) letters(chars, t, o.inT + 0.02, o.stagger, o.inDur, o.dist * 1.6);
    var sub = el.querySelector('.lock-sub');
    if (sub) {
      var sk = ease.outCubic(tw(t, o.subT, o.subT + 0.4));
      sub.style.opacity = r2(sk * (1 - out));
      sub.style.transform = 'translate3d(0,' + r1((1 - sk) * 10) + 'px,0)';
    }
    var st = el.querySelector('.strike');
    if (st) st.style.transform = 'scaleX(' + r2(o.strikeT > 0 ? ease.outCubic(tw(t, o.strikeT, o.strikeT + o.strikeD)) : 0) + ')';
  }

  /* typewriter timing */
  var TYPE = { start: 5.44, iv: 0.061, back: 7.72, backIv: 0.052, retype: 8.26, retypeIv: 0.055 };
  function sceneAType(t) {
    var typoLen = TYPED.typo.length;       /* 22 */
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
      for (var i = 0; i < typeChars.length; i++) { typeChars[i].__on = false; }
    }
    typeCount(n);

    /* caret */
    var blink = (Math.floor(t * 2.2) % 2 === 0) ? 1 : 0.15;
    var showing = t >= TYPE.start && t < 9.0;
    caret3.style.opacity = showing ? blink : 0;
  }

  /* ========================================================= SCENE B */
  function blockOn(el, on) {
    if (!el) return;
    var v = on ? 'visible' : 'hidden';
    if (el.style.visibility !== v) el.style.visibility = v;
    if (el.style.opacity !== (on ? '1' : '0')) el.style.opacity = on ? '1' : '0';
  }

  function sceneB(t) {
    dropBlue.style.opacity = 1;

    var inB1 = t >= CUE.B && t < 11.54;
    var inB2 = t >= 11.54 && t < 13.16;
    var inB3 = t >= 13.16 && t < 14.36;
    var inB4 = t >= 14.36;
    blockOn(b1, inB1); blockOn(b2, inB2); blockOn(b3, inB3); blockOn(b4, inB4);

    if (inB1) {
      letters(b1Chars, t, 10.72, 0.034, 0.50, 250);
      var rk = ease.outQuint(tw(t, 10.94, 11.26));
      b1rule.style.transform = 'scaleX(' + r2(rk) + ')';
      b1meta.style.opacity = r2(ease.outCubic(tw(t, 11.02, 11.28)));
      var push = 1 + 0.035 * ease.inOutSine(tw(t, 11.20, 11.54));
      b1.style.transform = 'scale(' + push.toFixed(4) + ')';
    }

    if (inB2) {
      var fk = ease.outQuint(tw(t, 11.54, 12.00));
      b2frame.style.transform = 'translate3d(' + r1((1 - fk) * -90) + 'px,0,0)';
      b2frame.style.opacity = r2(fk);
      b2eye.style.opacity = r2(ease.outCubic(tw(t, 11.66, 11.96)));
      var wk = ease.outQuint(tw(t, 11.68, 12.12));
      b2word.style.opacity = r2(wk);
      b2word.style.transform = 'translate3d(0,' + r1((1 - wk) * 70) + 'px,0)';
      var times = [11.81, 12.25, 12.69];
      for (var i = 0; i < 3; i++) {
        var k = ease.outCubic(tw(t, times[i], times[i] + 0.30));
        b2items[i].style.opacity = r2(k);
        b2items[i].style.transform = 'translate3d(' + r1((1 - k) * 16) + 'px,0,0)';
      }
      want(vB2, t - 11.54, 1);
    }

    if (inB3) {
      for (var q = 0; q < 4; q++) {
        var qk = ease.outQuint(tw(t, 13.16 + q * 0.045, 13.62 + q * 0.045));
        tiles[q].style.transform = 'translate3d(0,' + r1((1 - qk) * 101) + '%,0)';
        want(vT[q], t - 13.16 + q * 0.11, 1);
      }
      b3k.style.opacity = r2(ease.outCubic(tw(t, 13.34, 13.62)));
      b3k.style.transform = 'translate3d(' + r1((1 - ease.outCubic(tw(t, 13.34, 13.70))) * -40) + 'px,0,0)';
      b3meta.style.opacity = r2(ease.outCubic(tw(t, 13.50, 13.78)));
      b3l.style.opacity = r2(ease.outCubic(tw(t, 13.40, 13.66)));
      b3r.style.opacity = r2(ease.outCubic(tw(t, 13.56, 13.84)));
    }

    if (inB4) {
      letters(b4Chars[0], t, 14.40, 0.026, 0.46, 232);
      letters(b4Chars[1], t, 14.54, 0.030, 0.46, 232);
      b4foot.style.opacity = r2(ease.outCubic(tw(t, 14.72, 15.02)));
      var bp = 1 + 0.012 * punch(t) + 0.028 * ease.inOutSine(tw(t, 15.10, 15.64));
      b4.style.transform = 'scale(' + bp.toFixed(4) + ')';
      b4.style.transformOrigin = '40% 55%';
    }
  }

  /* ========================================================= SCENE C */
  function applyEditState(idx) {
    var st = EDIT[idx];
    editBg.style.background = st.bg;
    for (var i = 0; i < 3; i++) {
      var p = panels[i], tgt = st.p[i];
      if (p.__cur) p.__from = { x: p.__cur.x, y: p.__cur.y, w: p.__cur.w, h: p.__cur.h };
      else if (tgt) p.__from = { x: tgt.x, y: tgt.y, w: tgt.w, h: tgt.h };
      else p.__from = null;
      p.__to = tgt;
      if (tgt) setShot(p.v, tgt.shot);
    }
    /* text block */
    eblock.style.opacity = 0;
    ebEye.textContent = st.eye;
    ebHead.innerHTML = st.head;
    ebHead.style.fontSize = st.headSize + 'px';
    ebBody.textContent = st.body;
    ebBody.style.maxWidth = st.bodyW + 'px';
    ebIdx.textContent = st.idx;
    eblock.classList.toggle('dark', st.theme === 'dark');
    eblock.classList.toggle('wide', !!st.tx.wide);
    eblock.style.padding = (st.tx.pad || 52) + 'px 56px';
    eblock.style.left = st.tx.x + 'px';
    eblock.style.top = st.tx.y + 'px';
    eblock.style.width = st.tx.w + 'px';
    eblock.style.height = (st.tx.h || 'auto') + (st.tx.h ? 'px' : '');
    editTextState = idx;
  }

  function sceneC(t) {
    var idx = 0;
    for (var i = 0; i < EDIT.length; i++) if (t >= EDIT[i].t0) idx = i;
    if (idx !== editState) {
      editState = idx;
      editStateT = EDIT[idx].t0;
      applyEditState(idx);
    }
    var k = ease.outQuint(tw(t, editStateT, editStateT + 0.46));

    for (var j = 0; j < 3; j++) {
      var p = panels[j], to = p.__to, from = p.__from;
      if (!to) {
        if (from && from.w > 0 && k < 1) {
          var w0 = lerp(from.w, 0, k), h0 = lerp(from.h, 0, k);
          setS(p.box, 'left', (from.x + (from.w - w0) / 2) + 'px');
          setS(p.box, 'top', (from.y + (from.h - h0) / 2) + 'px');
          setS(p.box, 'width', w0 + 'px');
          setS(p.box, 'height', h0 + 'px');
          p.box.style.display = 'block';
        } else {
          p.box.style.display = 'none';
        }
        p.__cur = null;
        continue;
      }
      p.box.style.display = 'block';
      var x, y, w, h;
      if (from && from.w >= 0) {
        x = lerp(from.x, to.x, k); y = lerp(from.y, to.y, k);
        w = lerp(from.w, to.w, k); h = lerp(from.h, to.h, k);
      } else { x = to.x; y = to.y; w = to.w; h = to.h; }
      setS(p.box, 'left', x + 'px'); setS(p.box, 'top', y + 'px');
      setS(p.box, 'width', w + 'px'); setS(p.box, 'height', h + 'px');
      p.__cur = { x: x, y: y, w: w, h: h };
      /* static inner crop per state — the window itself is what moves */
      var v = p.v;
      if (v) setS(v, 'transform', 'scale(' + (1.02 + j * 0.01).toFixed(3) + ')');
      want(v, t - EDIT[idx].t0 + j * 0.12, 0.92);
    }

    /* text block in */
    var tin = tw(t, editStateT + 0.14, editStateT + 0.44);
    var tout = 0;
    if (idx < EDIT.length - 1) tout = tw(t, EDIT[idx + 1].t0 - 0.10, EDIT[idx + 1].t0);
    var ek = ease.outCubic(tin);
    eblock.style.opacity = r2(ek * (1 - tout));
    eblock.style.transform = 'translate3d(0,' + r1((1 - ek) * 16) + 'px,0)';
  }

  /* ========================================================= SCENE D */
  function sceneD(t) {
    var full = t < 31.40;
    /* wall camera */
    if (full) {
      var pz = 1.18 - 0.18 * ease.outCubic(tw(t, 26.46, 27.9));
      pz += 0.005 * punch(t) + 0.012 * tw(t, 27.0, 31.4);
      setS(wallWrap, 'transform', 'scale(' + pz.toFixed(4) + ')');
      wallWrap.style.boxShadow = 'none';
      wallWrap.style.opacity = 1;
    } else if (t < 34.00) {
      var iz = ease.outQuint(tw(t, 31.40, 31.78));
      var s = lerp(1.0, 0.7917, iz);
      setS(wallWrap, 'transform', 'scale(' + s.toFixed(4) + ') translate3d(0,' + r1(lerp(0, -2, iz)) + 'px,0)');
      wallWrap.style.boxShadow = '0 0 0 1px rgba(255,255,255,.16)';
    }
    blockOn(wallWrap, t < 34.00);
    if (t < 34.00) want(vWall, t - 26.46 + 0.15, 0.85);

    var lblK = ease.outCubic(tw(t, 31.70, 32.0)) * (1 - tw(t, 33.7, 33.95));
    wallTl.style.opacity = r2(lblK);
    wallTr.style.opacity = r2(lblK);

    /* bottom strip + counter */
    var stripK = ease.outCubic(tw(t, 26.52, 26.85)) * (1 - tw(t, 33.55, 33.9));
    wallStrip.style.opacity = r2(stripK);
    wallStrip.style.transform = 'translate3d(0,' + r1((1 - ease.outCubic(tw(t, 26.52, 26.9))) * 40) + 'px,0)';
    var count = Math.floor(clamp((t - 26.55) / 0.092, 0, 80));
    var cs = ('00' + count).slice(-3);
    if (wsNum.textContent !== cs) wsNum.textContent = cs;

    /* 34.0 → 37.41 : word-per-cut montage */
    var inCut = t >= 34.00;
    blockOn(scCut, inCut);
    if (inCut) {
      var ci = 0;
      for (var i = 0; i < D3.length; i++) if (t >= D3[i].t) ci = i;
      var c = D3[ci];
      if (scCut.__ci !== ci) {
        scCut.__ci = ci;
        setShot(vC1, c.a);
        setShot(vC2, c.b);
        cutWord.textContent = c.word;
        cutCap.textContent = c.cap;
        cutIdx.textContent = c.idx;
      }
      var ck = ease.outQuint(tw(t, c.t, c.t + 0.38));
      var cz = 1.06 - 0.06 * ck + 0.005 * punch(t);
      vC1.style.transform = 'scale(' + cz.toFixed(4) + ')';
      vC2.style.transform = 'scale(' + cz.toFixed(4) + ')';
      vC1.style.filter = 'none';
      var wk = ease.outQuint(tw(t, c.t, c.t + 0.26));
      cutWord.style.transform = 'translate3d(0,' + r1((1 - wk) * 46) + 'px,0)';
      cutWord.style.opacity = r2(0.25 + 0.75 * wk);
      cutCap.style.opacity = r2(ease.outCubic(tw(t, c.t + 0.06, c.t + 0.30)));
      cutIdx.style.opacity = r2(0.4 + 0.6 * wk);
      want(vC1, t - c.t, 1);
      want(vC2, t - c.t + 0.12, 1);
    } else {
      scCut.__ci = -1;
    }
  }

  /* ========================================================= SCENE E */
  function sceneE(t) {
    endBlue.style.opacity = 1;

    /* logo reveal */
    var lk = ease.outQuint(tw(t, 37.58, 38.35));
    endLogo.style.opacity = r2(c01(tw(t, 37.58, 37.95)));
    endLogo.style.transform = 'translate3d(0,' + r1((1 - lk) * 14) + 'px,0)';
    endLogo.style.clipPath = 'inset(0 0 ' + r1((1 - lk) * 100) + '% 0)';

    /* rule */
    endRule.style.width = r1(560 * ease.inOutCubic(tw(t, 38.42, 39.06))) + 'px';

    /* words */
    letters(endChars[0], t, 38.52, 0.024, 0.55, 170);
    letters(endChars[1], t, 38.72, 0.030, 0.55, 170);

    endFoot.style.opacity = r2(ease.outCubic(tw(t, 39.62, 40.10)));
    endFoot.style.transform = 'translate3d(0,' + r1((1 - ease.outCubic(tw(t, 39.62, 40.10))) * 10) + 'px,0)';
    endSig.style.opacity = r2(ease.outCubic(tw(t, 40.45, 40.95)) * (1 - tw(t, 43.1, 43.6)));

    /* very slow hold push */
    var s = 1 + 0.018 * ease.inOutSine(tw(t, 38.8, 43.2));
    setS(endStack, 'transform', 'scale(' + s.toFixed(4) + ')');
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
    /* scene routing */
    var name = 'A';
    if (t >= CUE.B) name = 'B';
    if (t >= CUE.C) name = 'C';
    if (t >= CUE.D) name = 'D';
    if (t >= CUE.E) name = 'E';
    setScene(name);

    /* reset video demand */
    for (var i = 0; i < ALLV.length; i++) ALLV[i].__on = false;

    if (name === 'A') sceneA(t);
    else if (name === 'B') sceneB(t);
    else if (name === 'C') sceneC(t);
    else if (name === 'D') sceneD(t);
    else sceneE(t);

    renderWipe(t);
    flashEl.style.opacity = flashValue(t).toFixed(3);
    fadeEl.style.opacity = r2(ease.inOutSine(tw(t, 43.30, 44.70)));
    applyAudioFade(t);

    syncVideos(playing);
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
    if (audioUsable()) {
      try { audio.currentTime = t; } catch (e) { }
    }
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
      if (p && p.catch) {
        p.catch(function () { goFallback(); });
      }
    } else {
      /* clock-driven until the audio is ready (or for good, if it never is) */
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
    for (var i = 0; i < ALLV.length; i++) { if (!ALLV[i].paused) ALLV[i].pause(); }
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
    if (playing && t >= DUR - 0.008) {
      render(DUR); lastRendered = DUR; finish(); return;
    }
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
  var recorder = null, recChunks = [], recording = false, recStream = null, recSrc = null;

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
      video: { frameRate: { ideal: 60, max: 60 } },
      audio: true,
      preferCurrentTab: true,
      selfBrowserSurface: 'include',
      surfaceSwitching: 'exclude',
      systemAudio: 'include'
    };
    navigator.mediaDevices.getDisplayMedia(opts).then(function (stream) {
      recStream = stream;
      var mime = pickMime();
      var bits = 24000000;
      try {
        recorder = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: bits } : { videoBitsPerSecond: bits });
      } catch (err) {
        recorder = new MediaRecorder(stream);
      }
      recChunks = [];
      recorder.ondataavailable = function (e) { if (e.data && e.data.size) recChunks.push(e.data); };
      recorder.onstop = function () {
        var blob = new Blob(recChunks, { type: recorder.mimeType || 'video/webm' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = 'CCC_STORM_II_Opening_web.' + ((recorder.mimeType || '').indexOf('mp4') >= 0 ? 'mp4' : 'webm');
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 8000);
        toast('녹화가 저장되었습니다: ' + a.download + ' (' + Math.round(blob.size / 1048576) + ' MB)', 7000);
      };
      stream.getVideoTracks()[0].addEventListener('ended', function () { stopRecording(); });
      recording = true;
      document.body.classList.add('rec');
      document.body.classList.add('no-hud');
      pause();
      seek(0);
      setTimeout(function () {
        recorder.start(200);
        play();
      }, 260);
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
    var s = Math.min((window.innerWidth) / 1920, (window.innerHeight) / 1080);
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
    if (!document.fullscreenElement) {
      (document.documentElement.requestFullscreen || function () { })();
    } else {
      document.exitFullscreen();
    }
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
  function preload() {
    var list = [];
    if (document.fonts && document.fonts.load) {
      list.push(document.fonts.load('800 100px ArchivoV'));
      list.push(document.fonts.load('600 20px InterV'));
      list.push(document.fonts.load('400 20px BebasV'));
    }
    if (audio && audio.readyState < 1) {
      list.push(new Promise(function (res) {
        audio.addEventListener('loadedmetadata', function () { res(); }, { once: true });
        audio.addEventListener('error', function () { res(); }, { once: true });
        setTimeout(res, 8000);
      }));
    }
    if (audio) {
      audio.addEventListener('error', function () { goFallback(); });
    }
    var vs = [vB2, vWall].concat(vT).concat(vC1 ? [vC1, vC2] : []).concat([panels[0].v, panels[1].v, panels[2].v]);
    vs.forEach(function (v) {
      if (!v || !v.getAttribute('src')) return;
      list.push(new Promise(function (res) {
        if (v.readyState >= 1) return res();
        v.addEventListener('loadedmetadata', function () { res(); }, { once: true });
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
      typeCount(0);
      var note = $('preloadNote');
      if (note) note.style.display = 'none';
      render(0);
      lastRendered = 0;
      drawHUD(0);
      document.body.classList.remove('playing');
    });
    requestAnimationFrame(loop);
  }

  /* debug / test hook */
  window.CCC = {
    seek: function (t) { seek(t); },
    render: function (t) { render(t); },
    play: play, pause: pause, getT: getT,
    duration: DUR, state: function () { return { scene: curScene, t: tNow, playing: playing, fallback: fallback }; }
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
