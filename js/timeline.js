/* =====================================================================
   TIMELINE DATA — single source of truth for the 30s piece  ·  v5
   Beats were measured from the actual STORM II audio (spectral-flux
   onsets on storm-ii.mp3), so every cut lands on the record.

   v6 rhythm map
     0.00 – 10.69   naming history — type only, no footage
     10.69 – 15.64  the name is set — five centred kinetic-type beats
                    10.69  poster lockup, centred
                    11.81  one wordmark line through the centre
                    12.69  three centred lines on a blue field, then inverted
                    13.50  four centred repeats of the name
                    14.54  full-bleed COLUMBIA CREATOR CREW, condensed
                    15.58  blue curtain → first frame of live footage
     15.64 – 21.33  tone flip — seven calm 2/3-up split screens, 0.86s
     21.33 – 23.00  crew climax — four hits on the onsets, 0.22–0.51s
     23.00 – 25.00  the montage accelerates — 3-up / duo / full, to 0.22s
     25.00 – 30.00  THE 80-REEL WALL — first and only appearance, on the
                    end card: 1.2s pull-out (1.52 → 1.06), then it is
                    held under the title with no dissolve

   v6 rule : `wall` has exactly one cut, and it opens at 25.00. Nothing
   between 0.00 and 25.00 may touch it — that window is type + crew reels.
   ===================================================================== */
var GRADE = 'saturate(.90) contrast(1.05) brightness(.97)';

window.TL = {
  duration: 30.00,

  /* scene boundaries — locked by the brief */
  cue: {
    A: 0.00,      // naming history
    B: 10.69,     // beat drop — the name lands
    C: 15.64,     // tone flip — first live footage, crew montage
    D: 25.00,     // the 80-reel wall + end lockup (nothing of it before)
    end: 30.00
  },

  markers: [
    { t: 10.69, label: 'DROP', hint: '10.69s' },
    { t: 15.64, label: 'TURN', hint: '15.64s' },
    { t: 21.33, label: 'CLIMAX', hint: '21.33s' },
    { t: 25.00, label: 'END', hint: '25.00s' }
  ],

  /* the kinetic typography beats of the drop — 10.69 → 15.64 */
  kinetic: [
    { t: 10.69, id: 'lock',  label: 'LOCKUP' },
    { t: 11.81, id: 'crop',  label: 'WORDMARK' },
    { t: 12.69, id: 'stack', label: 'STACK' },
    { t: 13.50, id: 'marq',  label: 'REPEAT' },
    { t: 14.54, id: 'final', label: 'CONDENSE' }
  ],

  /* measured onsets of STORM II, 10.5s → 30s (drives micro-punch only) */
  onsets: [
    10.66, 10.83, 11.09, 11.81, 12.69, 13.55, 14.04, 14.58, 14.97, 15.43,
    15.87, 16.31, 16.72, 17.19, 17.74, 18.05, 18.51, 19.05, 19.38, 19.81,
    20.22, 20.68, 21.11, 21.55, 21.99, 22.50, 22.94, 23.30, 23.74, 24.13,
    24.65, 25.05, 25.48, 26.03, 26.54, 27.12, 27.70, 28.28, 28.86
  ],

  /* every cut start inside the montage — drives the on-screen cut counter */
  beats: [
    15.64, 16.50, 17.36, 18.22, 19.09, 19.95, 20.90, 21.33,
    21.61, 21.99, 22.50, 23.00, 23.36, 23.68, 23.96, 24.26,
    24.54, 24.78
  ],

  /* frame-skip kicks: a 2-frame jump of the whole plate stack */
  kicks: [15.64, 21.33, 23.00, 25.00],

  /* -------------------------------------------------------------------
     EDIT DECISION LIST
       r      : rect [x,y,w,h] on the 1920x1080 stage
       r0     : optional start rect (the window grows / shrinks into r)
       rate   : playbackRate (all source cuts are 0.8s — .5 = slow film)
       off    : source in-point
       push   : inner scale from → to across the cut
       fi/fo  : fade in / out windows in seconds
       crop   : draw crop marks on the panel
       dim    : extra opacity multiplier (background plates)
       seam   : blue hairline drawn on the split edges
       step   : quantise the push to N steps (animation / frame-skip feel)

     v4 — NOTHING BEFORE 15.64. The first 15.64s run on type alone; the
     edit below starts with the three-up that the blue curtain reveals.
     ------------------------------------------------------------------- */
  cuts: [
    /* --- C. TONE FLIP : the crew, cut on the record -----------------
       v5 — calmer: seven cuts across 5.7s, each a clean two- or
       three-up split screen with Columbia blue hairlines, or one
       full-bleed frame. No strip cuts, no stretch, no stepped push.
       The 20 new sources (shot_25 … shot_46) still carry the section.
       --------------------------------------------------------------- */

    /* 15.64  three-up — the first frame of live footage ------------ */
    { t0: 15.64, t1: 16.50, shot: 25, r: [0, 0, 640, 1080], rate: .92, push: [1.06, 1.00], fi: 0, fo: 0, z: 11, seam: [640], grade: GRADE },
    { t0: 15.64, t1: 16.50, shot: 33, r: [640, 0, 640, 1080], rate: .92, off: .04, push: [1.00, 1.06], fi: 0, fo: 0, z: 11, seam: [1280], grade: GRADE },
    { t0: 15.64, t1: 16.50, shot: 28, r: [1280, 0, 640, 1080], rate: .92, off: .05, push: [1.06, 1.00], fi: 0, fo: 0, z: 11, grade: GRADE },

    /* 16.50  duo -------------------------------------------------- */
    { t0: 16.50, t1: 17.36, shot: 29, r: [0, 0, 960, 1080], rate: .95, off: .18, push: [1.04, 1.12], fi: 0, fo: 0, z: 11, seam: [960], grade: GRADE },
    { t0: 16.50, t1: 17.36, shot: 37, r: [960, 0, 960, 1080], rate: .95, off: .10, push: [1.12, 1.04], fi: 0, fo: 0, z: 11, grade: GRADE },

    /* 17.36  full bleed ------------------------------------------ */
    { t0: 17.36, t1: 18.22, shot: 35, r: [0, 0, 1920, 1080], rate: .95, off: .12, push: [1.05, 1.14], fi: 0, fo: 0, z: 11, grade: GRADE },

    /* 18.22  three-up, wide centre -------------------------------- */
    { t0: 18.22, t1: 19.09, shot: 38, r: [0, 0, 560, 1080], rate: .96, off: .62, push: [1.10, 1.02], fi: 0, fo: 0, z: 11, seam: [560], grade: GRADE },
    { t0: 18.22, t1: 19.09, shot: 44, r: [560, 0, 800, 1080], rate: .96, off: .95, push: [1.02, 1.10], fi: 0, fo: 0, z: 11, seam: [1360], grade: GRADE },
    { t0: 18.22, t1: 19.09, shot: 45, r: [1360, 0, 560, 1080], rate: .96, off: .30, push: [1.10, 1.02], fi: 0, fo: 0, z: 11, grade: GRADE },

    /* 19.09  duo -------------------------------------------------- */
    { t0: 19.09, t1: 19.95, shot: 39, r: [0, 0, 960, 1080], rate: 1.00, off: .10, push: [1.10, 1.02], fi: 0, fo: 0, z: 11, seam: [960], grade: GRADE },
    { t0: 19.09, t1: 19.95, shot: 12, r: [960, 0, 960, 1080], rate: 1.00, off: 0, push: [1.02, 1.10], fi: 0, fo: 0, z: 11, grade: GRADE },

    /* 19.95  full bleed ------------------------------------------ */
    { t0: 19.95, t1: 20.90, shot: 30, r: [0, 0, 1920, 1080], rate: .95, off: .10, push: [1.05, 1.13], fi: 0, fo: 0, z: 11, grade: GRADE },

    /* 20.90  three-up — the last beat before the wall ------------- */
    { t0: 20.90, t1: 21.33, shot: 45, r: [0, 0, 640, 1080], rate: 1.02, off: .30, push: [1.10, 1.02], fi: 0, fo: 0, z: 11, seam: [640], grade: GRADE },
    { t0: 20.90, t1: 21.33, shot: 32, r: [640, 0, 640, 1080], rate: 1.02, off: .30, push: [1.02, 1.10], fi: 0, fo: 0, z: 11, seam: [1280], grade: GRADE },
    { t0: 20.90, t1: 21.33, shot: 27, r: [1280, 0, 640, 1080], rate: 1.02, off: .42, push: [1.10, 1.02], fi: 0, fo: 0, z: 11, grade: GRADE },

    /* --- D2. crew climax : four hits — the curtain peels off the first --- */
    { t0: 21.33, t1: 21.61, shot: 35, r: [0, 0, 1920, 1080], rate: 1.00, off: .34, pos: '50% 42%', push: [1.04, 1.10], fi: 0, fo: 0, z: 13, grade: GRADE },
    { t0: 21.61, t1: 21.99, shot: 32, r: [0, 0, 1920, 1080], rate: .98, off: .30, push: [1.06, 1.16], fi: 0, fo: 0, z: 13, grade: GRADE },
    { t0: 21.99, t1: 22.50, shot: 37, r: [0, 0, 1920, 1080], rate: 1.00, off: .30, push: [1.10, 1.02], fi: 0, fo: 0, z: 13, grade: GRADE },
    { t0: 22.50, t1: 23.00, shot: 28, r: [0, 0, 1920, 1080], rate: .96, off: .40, push: [1.18, 1.04], fi: 0, fo: 0, z: 13, grade: GRADE },

    /* --- D3. v6 : the montage keeps cutting, right up to 25.00.
       No wall here — individual crew reels only, each cut shorter than
       the last, so the wall can be the one new thing at the end card.
       --------------------------------------------------------------- */

    /* 23.00  three-up -------------------------------------------- */
    { t0: 23.00, t1: 23.36, shot: 2, r: [0, 0, 640, 1080], rate: 1.00, off: .10, push: [1.10, 1.02], fi: 0, fo: 0, z: 15, seam: [640], grade: GRADE },
    { t0: 23.00, t1: 23.36, shot: 6, r: [640, 0, 640, 1080], rate: 1.00, off: .16, push: [1.02, 1.10], fi: 0, fo: 0, z: 15, seam: [1280], grade: GRADE },
    { t0: 23.00, t1: 23.36, shot: 23, r: [1280, 0, 640, 1080], rate: 1.00, off: .06, push: [1.10, 1.02], fi: 0, fo: 0, z: 15, grade: GRADE },

    /* 23.36  two-up ------------------------------------------------ */
    { t0: 23.36, t1: 23.68, shot: 3, r: [0, 0, 960, 1080], rate: 1.00, off: .10, push: [1.14, 1.06], fi: 0, fo: 0, z: 15, seam: [960], grade: GRADE },
    { t0: 23.36, t1: 23.68, shot: 41, r: [960, 0, 960, 1080], rate: 1.00, off: .18, push: [1.06, 1.14], fi: 0, fo: 0, z: 15, grade: GRADE },

    /* 23.68  full bleed ------------------------------------------ */
    { t0: 23.68, t1: 23.96, shot: 15, r: [0, 0, 1920, 1080], rate: 1.00, off: .04, push: [1.08, 1.18], fi: 0, fo: 0, z: 15, grade: GRADE },

    /* 23.96  three-up -------------------------------------------- */
    { t0: 23.96, t1: 24.26, shot: 7, r: [0, 0, 640, 1080], rate: 1.00, off: .06, push: [1.10, 1.02], fi: 0, fo: 0, z: 15, seam: [640], grade: GRADE },
    { t0: 23.96, t1: 24.26, shot: 5, r: [640, 0, 640, 1080], rate: 1.00, off: .12, push: [1.02, 1.10], fi: 0, fo: 0, z: 15, seam: [1280], grade: GRADE },
    { t0: 23.96, t1: 24.26, shot: 1, r: [1280, 0, 640, 1080], rate: 1.00, off: .22, push: [1.10, 1.02], fi: 0, fo: 0, z: 15, grade: GRADE },

    /* 24.26  two-up ------------------------------------------------ */
    { t0: 24.26, t1: 24.54, shot: 16, r: [0, 0, 960, 1080], rate: 1.00, off: .10, push: [1.06, 1.14], fi: 0, fo: 0, z: 15, seam: [960], grade: GRADE },
    { t0: 24.26, t1: 24.54, shot: 46, r: [960, 0, 960, 1080], rate: 1.00, off: .14, push: [1.14, 1.06], fi: 0, fo: 0, z: 15, grade: GRADE },

    /* 24.54  full bleed ------------------------------------------ */
    { t0: 24.54, t1: 24.78, shot: 24, r: [0, 0, 1920, 1080], rate: 1.00, off: .06, push: [1.08, 1.18], fi: 0, fo: 0, z: 15, grade: GRADE },

    /* 24.78  three-up — the last frame before the wall ------------- */
    { t0: 24.78, t1: 25.00, shot: 8, r: [0, 0, 640, 1080], rate: 1.00, off: .12, push: [1.12, 1.02], fi: 0, fo: 0, z: 15, seam: [640], grade: GRADE },
    { t0: 24.78, t1: 25.00, shot: 19, r: [640, 0, 640, 1080], rate: 1.00, off: .18, push: [1.02, 1.12], fi: 0, fo: 0, z: 15, seam: [1280], grade: GRADE },
    { t0: 24.78, t1: 25.00, shot: 18, r: [1280, 0, 640, 1080], rate: 1.00, off: .10, push: [1.12, 1.02], fi: 0, fo: 0, z: 15, grade: GRADE },

    /* --- E. THE END : the 80-reel wall arrives here — at 25.00, the only
       place it exists. 1.20s of hard pull-out, then the same wall is
       held, breathing, under the lockup until the frame is held at 30.00.
       The second cut starts on the exact frame the first one ends on
       (25.00 + 1.20 × .90 + .80 = 1.88), so the move is continuous. ---- */
    { t0: 25.00, t1: 26.20, shot: 'wall', off: .80, r: [0, 0, 1920, 1080], rate: .90, push: [1.52, 1.06], fi: 0, fo: 0, z: 2, grade: 'saturate(.62) contrast(1.05) brightness(.94)' },
    { t0: 26.20, t1: 30.00, shot: 'wall', off: 1.88, r: [0, 0, 1920, 1080], rate: .55, push: [1.06, 1.14], fi: 0, fo: 0, z: 2, grade: 'saturate(.45) contrast(1.06) brightness(.92)' }
  ],

  /* blue line that crosses the frame and carries the cut (graphic × live) */
  sweeps: [
    { t: 2.46, y: 470, len: .85 },
    { t: 4.60, y: 620, len: .9 },
    { t: 8.96, y: 520, len: 1.0 },
    { t: 10.69, y: 540, len: 1.0 },
    { t: 11.76, y: 540, len: 1.0 },
    { t: 12.66, y: 300, len: .8 },
    { t: 13.50, y: 760, len: .9 },
    { t: 14.54, y: 420, len: 1.0 },
    { t: 15.50, y: 540, len: 1.0 },
    { t: 17.36, y: 540, len: .9 },
    { t: 19.09, y: 540, len: .9 },
    { t: 21.31, y: 540, len: 1.0 },
    { t: 23.00, y: 540, len: .8 },
    { t: 25.00, y: 540, len: 1.0 }
  ],

  /* full-height blue curtain doors — fully closed at t, then swept open */
  curtains: [
    { t: 15.58, in: .26, out: .15 },
    { t: 21.27, in: .16, out: .34 }
  ],

  /* v5 devices — restraint is the point here:
     slits   : one soft band wipe, into the 80-reel wall
     strobes : colour-temperature hit only at the two biggest cuts
     inverts : a single inverted frame at the tone flip
     -------------------------------------------------------------------- */
  slits: [],

  strobes: [
    { t: 15.64, d: .14, c: '#5FC8FF', a: .16 },
    { t: 21.33, d: .14, c: '#5FC8FF', a: .14 }
  ],

  inverts: [
    { t: 15.86, d: .040 }
  ]
};
