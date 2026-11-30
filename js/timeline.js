/* =====================================================================
   TIMELINE DATA — single source of truth for the 30s piece  ·  v3
   Beats were measured from the actual STORM II audio (spectral-flux
   onsets on storm-ii.mp3), so every cut lands on the record.

   v3 rhythm map
     0.00 – 10.69   naming history  (gate opens, four drafts, one kills)
     10.69 – 15.64  DROP — COLUMBIA CREATOR CREW slams in, holds on beats
     15.64 – 21.33  tone flip — split-screen showcase, 0.4s cuts
     21.33 – 23.25  the 80-reel wall, compressed to 1.92s
     23.25 – 25.00  wall × crew cross-cut, 0.43s, climax
     25.00 – 30.00  award-film end lockup + audio fade out
   ===================================================================== */
window.TL = {
  duration: 30.00,

  /* scene boundaries — locked by the brief */
  cue: {
    A: 0.00,      // naming history + anamorphic gate opening
    B: 10.69,     // beat drop — the name lands
    C: 15.64,     // tone flip — crew showcase
    D: 21.33,     // 80 reels wall
    E: 25.00,     // climax / logo lockup
    end: 30.00
  },

  markers: [
    { t: 10.69, label: 'DROP', hint: '10.69s' },
    { t: 15.64, label: 'TURN', hint: '15.64s' },
    { t: 21.33, label: 'WALL', hint: '21.33s' },
    { t: 25.00, label: 'END', hint: '25.00s' }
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
    15.64, 16.07, 16.50, 16.93, 17.36, 18.22, 18.65, 19.09, 19.52, 19.95,
    20.47, 20.90, 21.33, 23.25, 23.68, 24.11, 24.55
  ],

  /* frame-skip kicks: a 2-frame jump of the whole plate stack */
  kicks: [15.64, 16.50, 17.36, 18.22, 19.52, 20.47, 21.33, 23.25, 24.11, 25.00],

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
     ------------------------------------------------------------------- */
  cuts: [
    /* --- A. plates behind the naming history ------------------------ */
    { t0: 0.10, t1: 3.40, shot: 1, r: [0, 0, 1920, 1080], rate: .45, push: [1.02, 1.10], fi: 1.0, fo: .9, dim: .94, z: 1 },
    { t0: 3.15, t1: 5.50, shot: 2, r: [0, 0, 1920, 1080], rate: .45, push: [1.10, 1.02], fi: 1.0, fo: .9, dim: .94, z: 1 },
    { t0: 5.25, t1: 9.35, shot: 3, r: [0, 0, 1920, 1080], rate: .42, push: [1.02, 1.12], fi: 1.2, fo: .9, dim: .84, z: 1 },
    { t0: 9.10, t1: 10.75, shot: 4, r: [0, 0, 1920, 1080], rate: .45, push: [1.16, 1.22], fi: 1.0, fo: .5, dim: .70, z: 1 },

    /* --- B. the drop : the name lands on three strips -------------- */
    { t0: 10.64, t1: 11.60, shot: 5, r: [0, 0, 640, 1080], rate: .72, push: [1.16, 1.02], fi: .07, fo: .10, dim: .66, z: 2 },
    { t0: 10.66, t1: 11.60, shot: 6, r: [640, 0, 640, 1080], rate: .72, push: [1.02, 1.14], fi: .07, fo: .10, dim: .66, z: 3 },
    { t0: 10.68, t1: 11.60, shot: 7, r: [1280, 0, 640, 1080], rate: .72, push: [1.16, 1.02], fi: .07, fo: .10, dim: .66, z: 2 },

    /* two-up, held under the lockup --------------------------------- */
    { t0: 11.60, t1: 12.50, shot: 12, r: [0, 0, 960, 1080], rate: .74, push: [1.03, 1.14], fi: .09, fo: .12, dim: .62, z: 4 },
    { t0: 11.60, t1: 12.50, shot: 14, r: [960, 0, 960, 1080], rate: .74, push: [1.14, 1.03], fi: .09, fo: .12, dim: .62, z: 4 },

    /* hero panel on the right, dark plate under the name on the left - */
    { t0: 12.50, t1: 13.34, shot: 9, r: [0, 0, 1180, 1080], rate: .55, push: [1.10, 1.02], fi: .12, fo: 0, dim: .30, z: 5 },
    { t0: 12.50, t1: 13.34, shot: 'hook', off: .30, r: [1180, 0, 740, 1080], rate: .62, push: [1.03, 1.15], fi: .14, fo: 0, crop: 1, z: 6 },

    /* four-up strip — the name has gone, the picture takes over ------ */
    { t0: 13.34, t1: 13.82, shot: 10, r: [0, 0, 480, 1080], rate: .82, push: [1.14, 1.02], fi: 0, fo: 0, z: 7, seam: [480] },
    { t0: 13.34, t1: 13.82, shot: 11, r: [480, 0, 480, 1080], rate: .82, push: [1.02, 1.14], fi: 0, fo: 0, z: 7, seam: [960] },
    { t0: 13.34, t1: 13.82, shot: 8, r: [960, 0, 480, 1080], rate: .82, push: [1.14, 1.02], fi: 0, fo: 0, z: 7, seam: [1440] },
    { t0: 13.34, t1: 13.82, shot: 13, r: [1440, 0, 480, 1080], rate: .82, push: [1.02, 1.14], fi: 0, fo: 0, z: 7 },

    /* single, then asymmetric pair, then a three-up build ----------- */
    { t0: 13.82, t1: 14.30, shot: 4, r: [0, 0, 1920, 1080], rate: .80, off: .18, push: [1.04, 1.14], fi: 0, fo: 0, z: 8 },

    { t0: 14.30, t1: 15.00, shot: 15, r: [0, 0, 1080, 1080], rate: .84, push: [1.02, 1.14], fi: 0, fo: 0, z: 9, seam: [1080] },
    { t0: 14.30, t1: 15.00, shot: 9, r: [1080, 0, 840, 1080], rate: .84, off: .22, push: [1.14, 1.03], fi: 0, fo: 0, z: 9 },

    { t0: 15.00, t1: 15.64, shot: 2, r: [0, 0, 640, 1080], rate: .90, off: .12, push: [1.16, 1.02], fi: 0, fo: 0, z: 10, seam: [640], step: 3 },
    { t0: 15.00, t1: 15.64, shot: 16, r: [640, 0, 640, 1080], rate: .90, push: [1.02, 1.16], fi: 0, fo: 0, z: 10, seam: [1280], step: 3 },
    { t0: 15.00, t1: 15.64, shot: 11, r: [1280, 0, 640, 1080], rate: .90, off: .26, push: [1.16, 1.02], fi: 0, fo: 0, z: 10, step: 3 },

    /* --- C. TONE FLIP : split-screen showcase, 0.43s cuts ---------- */
    /* 15.64  three-up, native 9:16 strips — no crop, full frame ---- */
    { t0: 15.64, t1: 16.07, shot: 3, r: [0, 0, 640, 1080], rate: .90, push: [1.18, 1.02], fi: 0, fo: 0, z: 11, seam: [640] },
    { t0: 15.64, t1: 16.07, shot: 16, r: [640, 0, 640, 1080], rate: .90, off: .10, push: [1.02, 1.18], fi: 0, fo: 0, z: 11, seam: [1280] },
    { t0: 15.64, t1: 16.07, shot: 20, r: [1280, 0, 640, 1080], rate: .90, push: [1.18, 1.02], fi: 0, fo: 0, z: 11 },

    /* 16.07  full bleed ------------------------------------------- */
    { t0: 16.07, t1: 16.50, shot: 23, r: [0, 0, 1920, 1080], rate: .92, off: .18, push: [1.05, 1.16], fi: 0, fo: 0, z: 11 },

    /* 16.50  four strips ----------------------------------------- */
    { t0: 16.50, t1: 16.93, shot: 5, r: [0, 0, 480, 1080], rate: .95, off: .20, push: [1.14, 1.02], fi: 0, fo: 0, z: 11, seam: [480] },
    { t0: 16.50, t1: 16.93, shot: 10, r: [480, 0, 480, 1080], rate: .95, off: .14, push: [1.02, 1.14], fi: 0, fo: 0, z: 11, seam: [960] },
    { t0: 16.50, t1: 16.93, shot: 13, r: [960, 0, 480, 1080], rate: .95, push: [1.14, 1.02], fi: 0, fo: 0, z: 11, seam: [1440] },
    { t0: 16.50, t1: 16.93, shot: 21, r: [1440, 0, 480, 1080], rate: .95, off: .06, push: [1.02, 1.14], fi: 0, fo: 0, z: 11 },

    /* 16.93  duo, opposed pushes --------------------------------- */
    { t0: 16.93, t1: 17.36, shot: 8, r: [0, 0, 960, 1080], rate: .98, push: [1.02, 1.14], fi: 0, fo: 0, z: 11, seam: [960] },
    { t0: 16.93, t1: 17.36, shot: 14, r: [960, 0, 960, 1080], rate: .98, off: .12, push: [1.14, 1.02], fi: 0, fo: 0, z: 11 },

    /* 17.36  long beat — three-up, stepped ----------------------- */
    { t0: 17.36, t1: 18.22, shot: 2, r: [0, 0, 640, 1080], rate: .86, off: .34, push: [1.20, 1.02], fi: 0, fo: 0, z: 11, seam: [640], step: 4 },
    { t0: 17.36, t1: 18.22, shot: 22, r: [640, 0, 640, 1080], rate: .86, push: [1.02, 1.20], fi: 0, fo: 0, z: 11, seam: [1280], step: 4 },
    { t0: 17.36, t1: 18.22, shot: 19, r: [1280, 0, 640, 1080], rate: .86, off: .08, push: [1.20, 1.02], fi: 0, fo: 0, z: 11, step: 4 },

    /* 18.22  wide full bleed ------------------------------------- */
    { t0: 18.22, t1: 18.65, shot: 6, r: [0, 0, 1920, 1080], rate: .95, off: .20, push: [1.06, 1.16], fi: 0, fo: 0, z: 11 },

    /* 18.65  inset: full plate + two crop-marked panels ----------- */
    { t0: 18.65, t1: 19.09, shot: 17, r: [-40, -30, 2000, 1140], rate: .88, off: .10, push: [1.04, 1.14], fi: 0, fo: 0, dim: .74, z: 11 },
    { t0: 18.65, t1: 19.09, shot: 12, r: [1276, 0, 324, 1080], rate: 1.00, off: .16, push: [1.16, 1.02], fi: 0, fo: 0, crop: 1, z: 12, seam: [1276] },
    { t0: 18.65, t1: 19.09, shot: 18, r: [1600, 0, 324, 1080], rate: 1.00, off: .05, push: [1.02, 1.16], fi: 0, fo: 0, crop: 1, z: 12, seam: [1600] },

    /* 19.09  duo ------------------------------------------------ */
    { t0: 19.09, t1: 19.52, shot: 5, r: [0, 0, 960, 1080], rate: 1.00, off: .30, push: [1.14, 1.02], fi: 0, fo: 0, z: 11, seam: [960] },
    { t0: 19.09, t1: 19.52, shot: 24, r: [960, 0, 960, 1080], rate: 1.00, push: [1.02, 1.14], fi: 0, fo: 0, z: 11 },

    /* 19.52  four strips ---------------------------------------- */
    { t0: 19.52, t1: 19.95, shot: 1, r: [0, 0, 480, 1080], rate: 1.02, off: .16, push: [1.16, 1.02], fi: 0, fo: 0, z: 11, seam: [480] },
    { t0: 19.52, t1: 19.95, shot: 7, r: [480, 0, 480, 1080], rate: 1.02, push: [1.02, 1.16], fi: 0, fo: 0, z: 11, seam: [960] },
    { t0: 19.52, t1: 19.95, shot: 15, r: [960, 0, 480, 1080], rate: 1.02, off: .10, push: [1.16, 1.02], fi: 0, fo: 0, z: 11, seam: [1440] },
    { t0: 19.52, t1: 19.95, shot: 20, r: [1440, 0, 480, 1080], rate: 1.02, off: .22, push: [1.02, 1.16], fi: 0, fo: 0, z: 11 },

    /* 19.95  asymmetric triptych — wide middle, narrow wings ---- */
    { t0: 19.95, t1: 20.47, shot: 11, r: [0, 0, 560, 1080], rate: .96, off: .10, push: [1.16, 1.02], fi: 0, fo: 0, z: 11, seam: [560] },
    { t0: 19.95, t1: 20.47, shot: 6, r: [560, 0, 800, 1080], rate: .96, off: .30, push: [1.02, 1.16], fi: 0, fo: 0, z: 11, seam: [1360] },
    { t0: 19.95, t1: 20.47, shot: 18, r: [1360, 0, 560, 1080], rate: .96, off: .18, push: [1.16, 1.02], fi: 0, fo: 0, z: 11 },

    /* 20.47  three-up ------------------------------------------- */
    { t0: 20.47, t1: 20.90, shot: 14, r: [0, 0, 640, 1080], rate: 1.05, push: [1.18, 1.02], fi: 0, fo: 0, z: 11, seam: [640] },
    { t0: 20.47, t1: 20.90, shot: 3, r: [640, 0, 640, 1080], rate: 1.05, off: .24, push: [1.02, 1.18], fi: 0, fo: 0, z: 11, seam: [1280] },
    { t0: 20.47, t1: 20.90, shot: 9, r: [1280, 0, 640, 1080], rate: 1.05, off: .06, push: [1.18, 1.02], fi: 0, fo: 0, z: 11 },

    /* 20.90  duo — the last beat before the wall ---------------- */
    { t0: 20.90, t1: 21.38, shot: 21, r: [0, 0, 960, 1080], rate: 1.05, off: .30, push: [1.14, 1.02], fi: 0, fo: 0, z: 11, seam: [960] },
    { t0: 20.90, t1: 21.38, shot: 16, r: [960, 0, 960, 1080], rate: 1.05, off: .34, push: [1.02, 1.14], fi: 0, fo: 0, z: 11 },

    /* --- D. 80 reels wall : 1.92s, impact only -------------------- */
    { t0: 21.33, t1: 23.25, shot: 'wall', r: [0, 0, 1920, 1080], rate: .90, push: [1.34, 1.00], fi: 0, fo: 0, z: 12 },

    /* --- E. wall × crew cross-cut — the climb ------------------- */
    { t0: 23.25, t1: 23.68, shot: 18, r: [0, 0, 1920, 1080], rate: 1.00, off: .12, pos: '50% 28%', push: [1.04, 1.16], fi: 0, fo: 0, z: 13 },
    { t0: 23.68, t1: 24.11, shot: 'wall', off: 4.40, r: [0, 0, 1920, 1080], rate: .95, push: [1.22, 1.02], fi: 0, fo: 0, z: 13 },
    { t0: 24.11, t1: 24.55, shot: 'wall', off: 5.60, r: [0, 0, 960, 1080], rate: .95, push: [1.14, 1.02], fi: 0, fo: 0, z: 13, seam: [960] },
    { t0: 24.11, t1: 24.55, shot: 22, r: [960, 0, 960, 1080], rate: 1.05, off: .16, push: [1.02, 1.16], fi: 0, fo: 0, z: 13 },

    /* last hit — full bleed hook into the blue curtain ----------- */
    { t0: 24.55, t1: 25.02, shot: 'hook', off: 1.20, r: [0, 0, 1920, 1080], rate: .90, push: [1.10, 1.26], fi: 0, fo: 0, z: 14 }
  ],

  /* blue line that crosses the frame and carries the cut (graphic × live) */
  sweeps: [
    { t: 11.58, y: 540, len: 1.0 },
    { t: 12.48, y: 300, len: .8 },
    { t: 13.32, y: 760, len: .9 },
    { t: 14.28, y: 420, len: 1.0 },
    { t: 17.34, y: 340, len: .9 },
    { t: 19.50, y: 700, len: .9 },
    { t: 21.31, y: 540, len: 1.0 }
  ],

  /* full-height blue curtain doors — fully closed at t, then swept open */
  curtains: [
    { t: 15.58, in: .26, out: .15 }
  ]
};
