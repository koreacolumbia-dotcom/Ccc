/* =====================================================================
   TIMELINE DATA — single source of truth for the 30s piece  ·  v4
   Beats were measured from the actual STORM II audio (spectral-flux
   onsets on storm-ii.mp3), so every cut lands on the record.

   v4 rhythm map
     0.00 – 10.69   naming history — type only, no footage
     10.69 – 15.64  the name is set — kinetic typography, still no footage
                    10.69  poster lockup impact
                    11.76  giant wordmark crop
                    12.66  three-line stack / blue-field inversion
                    13.50  repeat typography (marquee rows)
                    14.54  full-bleed COLUMBIA CREATOR CREW, condensed
                    15.58  blue curtain → first frame of live footage
     15.64 – 21.33  tone flip — split-screen showcase, 0.4s cuts
     21.33 – 23.25  the 80-reel wall, compressed to 1.92s
     23.25 – 25.00  wall × crew cross-cut, 0.43s, climax
     25.00 – 30.00  the wall stays alive under the end lockup
   ===================================================================== */
window.TL = {
  duration: 30.00,

  /* scene boundaries — locked by the brief */
  cue: {
    A: 0.00,      // naming history
    B: 10.69,     // beat drop — the name lands
    C: 15.64,     // tone flip — first live footage
    D: 21.33,     // 80 reels wall
    E: 25.00,     // climax / logo lockup over the wall
    end: 30.00
  },

  markers: [
    { t: 10.69, label: 'DROP', hint: '10.69s' },
    { t: 15.64, label: 'TURN', hint: '15.64s' },
    { t: 21.33, label: 'WALL', hint: '21.33s' },
    { t: 25.00, label: 'END', hint: '25.00s' }
  ],

  /* the kinetic typography beats of the drop — 10.69 → 15.64 */
  kinetic: [
    { t: 10.69, id: 'lock',  label: 'LOCKUP' },
    { t: 11.76, id: 'crop',  label: 'CROP' },
    { t: 12.66, id: 'stack', label: 'STACK' },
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

     v4 — NOTHING BEFORE 15.64. The first 15.64s run on type alone; the
     edit below starts with the three-up that the blue curtain reveals.
     ------------------------------------------------------------------- */
  cuts: [
    /* --- C. TONE FLIP : the crew, cut on the record -----------------
       19 new sources (shot_25 … shot_46) pulled from the Creator Crew
       reels, mixed with the house plates. Layout changes every beat so
       no two neighbouring cuts share a shape.
       --------------------------------------------------------------- */

    /* 15.64  three-up — the first frame of live footage explodes ---- */
    { t0: 15.64, t1: 16.07, shot: 25, r: [0, 0, 640, 1080], rate: .92, push: [1.26, 1.02], fi: 0, fo: 0, z: 11, seam: [640], stretch: [1.16, 1] },
    { t0: 15.64, t1: 16.07, shot: 45, r: [640, 0, 640, 1080], rate: .92, off: .10, push: [1.02, 1.26], fi: 0, fo: 0, z: 11, seam: [1280] },
    { t0: 15.64, t1: 16.07, shot: 37, r: [1280, 0, 640, 1080], rate: .92, push: [1.26, 1.02], fi: 0, fo: 0, z: 11 },

    /* 16.07  full bleed ------------------------------------------- */
    { t0: 16.07, t1: 16.50, shot: 29, r: [0, 0, 1920, 1080], rate: .95, off: .18, push: [1.06, 1.18], fi: 0, fo: 0, z: 11, step: 8 },

    /* 16.50  four strips ----------------------------------------- */
    { t0: 16.50, t1: 16.93, shot: 30, r: [0, 0, 480, 1080], rate: .95, off: .10, push: [1.14, 1.02], fi: 0, fo: 0, z: 11, seam: [480] },
    { t0: 16.50, t1: 16.93, shot: 26, r: [480, 0, 480, 1080], rate: .95, off: .14, push: [1.02, 1.14], fi: 0, fo: 0, z: 11, seam: [960] },
    { t0: 16.50, t1: 16.93, shot: 33, r: [960, 0, 480, 1080], rate: .95, push: [1.14, 1.02], fi: 0, fo: 0, z: 11, seam: [1440] },
    { t0: 16.50, t1: 16.93, shot: 44, r: [1440, 0, 480, 1080], rate: .95, off: .08, push: [1.02, 1.14], fi: 0, fo: 0, z: 11 },

    /* 16.93  duo, opposed pushes --------------------------------- */
    { t0: 16.93, t1: 17.36, shot: 28, r: [0, 0, 960, 1080], rate: .98, push: [1.02, 1.16], fi: 0, fo: 0, z: 11, seam: [960], stretch: [1.22, 1] },
    { t0: 16.93, t1: 17.36, shot: 38, r: [960, 0, 960, 1080], rate: .98, off: .10, push: [1.16, 1.02], fi: 0, fo: 0, z: 11 },

    /* 17.36  long beat — three-up, stepped at 6 ------------------ */
    { t0: 17.36, t1: 18.22, shot: 31, r: [0, 0, 640, 1080], rate: .88, off: .16, push: [1.20, 1.02], fi: 0, fo: 0, z: 11, seam: [640], step: 6 },
    { t0: 17.36, t1: 18.22, shot: 39, r: [640, 0, 640, 1080], rate: .88, push: [1.02, 1.20], fi: 0, fo: 0, z: 11, seam: [1280], step: 6 },
    { t0: 17.36, t1: 18.22, shot: 40, r: [1280, 0, 640, 1080], rate: .88, off: .08, push: [1.20, 1.02], fi: 0, fo: 0, z: 11, step: 6 },

    /* 18.22  wide full bleed ------------------------------------- */
    { t0: 18.22, t1: 18.65, shot: 35, r: [0, 0, 1920, 1080], rate: .95, off: .12, push: [1.06, 1.16], fi: 0, fo: 0, z: 11 },

    /* 18.65  inset: full plate + two crop-marked panels ----------- */
    { t0: 18.65, t1: 19.09, shot: 34, r: [-40, -30, 2000, 1140], rate: .90, off: .10, push: [1.04, 1.14], fi: 0, fo: 0, dim: .74, z: 11 },
    { t0: 18.65, t1: 19.09, shot: 27, r: [1276, 0, 324, 1080], rate: 1.00, off: .16, push: [1.16, 1.02], fi: 0, fo: 0, crop: 1, z: 12, seam: [1276], stretch: [.72, 1] },
    { t0: 18.65, t1: 19.09, shot: 41, r: [1600, 0, 324, 1080], rate: 1.00, off: .05, push: [1.02, 1.16], fi: 0, fo: 0, crop: 1, z: 12, seam: [1600] },

    /* 19.09  duo ------------------------------------------------ */
    { t0: 19.09, t1: 19.52, shot: 36, r: [0, 0, 960, 1080], rate: 1.00, off: .10, push: [1.14, 1.02], fi: 0, fo: 0, z: 11, seam: [960] },
    { t0: 19.09, t1: 19.52, shot: 46, r: [960, 0, 960, 1080], rate: 1.00, push: [1.02, 1.14], fi: 0, fo: 0, z: 11 },

    /* 19.52  four strips, faster --------------------------------- */
    { t0: 19.52, t1: 19.95, shot: 16, r: [0, 0, 480, 1080], rate: 1.06, off: .16, push: [1.16, 1.02], fi: 0, fo: 0, z: 11, seam: [480] },
    { t0: 19.52, t1: 19.95, shot: 32, r: [480, 0, 480, 1080], rate: 1.06, push: [1.02, 1.16], fi: 0, fo: 0, z: 11, seam: [960] },
    { t0: 19.52, t1: 19.95, shot: 5, r: [960, 0, 480, 1080], rate: 1.06, off: .10, push: [1.16, 1.02], fi: 0, fo: 0, z: 11, seam: [1440] },
    { t0: 19.52, t1: 19.95, shot: 20, r: [1440, 0, 480, 1080], rate: 1.06, off: .22, push: [1.02, 1.16], fi: 0, fo: 0, z: 11 },

    /* 19.95  asymmetric triptych — wide middle, narrow wings ----- */
    { t0: 19.95, t1: 20.47, shot: 11, r: [0, 0, 560, 1080], rate: .98, off: .10, push: [1.16, 1.02], fi: 0, fo: 0, z: 11, seam: [560], stretch: [.80, 1] },
    { t0: 19.95, t1: 20.47, shot: 6, r: [560, 0, 800, 1080], rate: .98, off: .30, push: [1.02, 1.16], fi: 0, fo: 0, z: 11, seam: [1360] },
    { t0: 19.95, t1: 20.47, shot: 18, r: [1360, 0, 560, 1080], rate: .98, off: .18, push: [1.16, 1.02], fi: 0, fo: 0, z: 11 },

    /* 20.47  three-up ------------------------------------------- */
    { t0: 20.47, t1: 20.90, shot: 14, r: [0, 0, 640, 1080], rate: 1.08, push: [1.18, 1.02], fi: 0, fo: 0, z: 11, seam: [640] },
    { t0: 20.47, t1: 20.90, shot: 3, r: [640, 0, 640, 1080], rate: 1.08, off: .24, push: [1.02, 1.18], fi: 0, fo: 0, z: 11, seam: [1280] },
    { t0: 20.47, t1: 20.90, shot: 45, r: [1280, 0, 640, 1080], rate: 1.08, off: .34, push: [1.18, 1.02], fi: 0, fo: 0, z: 11 },

    /* 20.90  duo — the last beat before the wall ---------------- */
    { t0: 20.90, t1: 21.38, shot: 21, r: [0, 0, 960, 1080], rate: 1.08, off: .30, push: [1.14, 1.02], fi: 0, fo: 0, z: 11, seam: [960] },
    { t0: 20.90, t1: 21.38, shot: 16, r: [960, 0, 960, 1080], rate: 1.08, off: .34, push: [1.02, 1.14], fi: 0, fo: 0, z: 11 },
    /* --- D. 80 reels wall : 1.92s, impact only -------------------- */
    { t0: 21.33, t1: 23.25, shot: 'wall', r: [0, 0, 1920, 1080], rate: .90, push: [1.34, 1.00], fi: 0, fo: 0, z: 12 },

    /* --- E. wall × crew cross-cut — the climb ------------------- */
    { t0: 23.25, t1: 23.68, shot: 29, r: [0, 0, 1920, 1080], rate: 1.00, off: .30, pos: '50% 28%', push: [1.04, 1.16], fi: 0, fo: 0, z: 13 },
    { t0: 23.68, t1: 24.11, shot: 'wall', off: 4.40, r: [0, 0, 1920, 1080], rate: .95, push: [1.22, 1.02], fi: 0, fo: 0, z: 13 },
    { t0: 24.11, t1: 24.55, shot: 'wall', off: 5.60, r: [0, 0, 960, 1080], rate: .95, push: [1.14, 1.02], fi: 0, fo: 0, z: 13, seam: [960] },
    { t0: 24.11, t1: 24.55, shot: 22, r: [960, 0, 960, 1080], rate: 1.05, off: .16, push: [1.02, 1.16], fi: 0, fo: 0, z: 13 },

    /* last hit — full bleed hook into the blue curtain ----------- */
    { t0: 24.55, t1: 25.02, shot: 28, off: .40, r: [0, 0, 1920, 1080], rate: .92, push: [1.06, 1.18], fi: 0, fo: 0, z: 14 },

    /* --- F. the end : the 80-reel wall keeps breathing under the
       lockup until the last frame -------------------------------- */
    { t0: 24.96, t1: 30.00, shot: 'wall', off: 2.20, r: [0, 0, 1920, 1080], rate: .55, push: [1.10, 1.20], fi: .30, fo: 0, z: 2, grade: 'saturate(.45) contrast(1.06) brightness(.92)' }
  ],

  /* blue line that crosses the frame and carries the cut (graphic × live) */
  sweeps: [
    { t: 2.46, y: 470, len: .85 },
    { t: 4.60, y: 620, len: .9 },
    { t: 8.96, y: 520, len: 1.0 },
    { t: 10.69, y: 540, len: 1.0 },
    { t: 11.58, y: 540, len: 1.0 },
    { t: 12.48, y: 300, len: .8 },
    { t: 13.32, y: 760, len: .9 },
    { t: 14.28, y: 420, len: 1.0 },
    { t: 15.50, y: 540, len: 1.0 },
    { t: 17.34, y: 340, len: .9 },
    { t: 19.50, y: 700, len: .9 },
    { t: 21.31, y: 540, len: 1.0 }
  ],

  /* full-height blue curtain doors — fully closed at t, then swept open */
  curtains: [
    { t: 15.58, in: .26, out: .15 }
  ],

  /* v4 devices ---------------------------------------------------------
     slits   : seven hard bands close the frame for one beat (X8 / slit)
     strobes : colour-temperature hit on a cut boundary (Oakley)
     inverts : single inverted frame — high-contrast black/white snap
     -------------------------------------------------------------------- */
  slits: [
    { t: 16.46, hold: .05 },
    { t: 17.32, hold: .04 },
    { t: 18.61, hold: .04 },
    { t: 19.48, hold: .05 },
    { t: 20.44, hold: .04 },
    { t: 21.29, hold: .06 }
  ],

  strobes: [
    { t: 15.64, d: .14, c: '#5FC8FF', a: .18 },
    { t: 16.07, d: .11, c: '#FF7A45', a: .14 },
    { t: 17.36, d: .11, c: '#5FC8FF', a: .12 },
    { t: 18.22, d: .11, c: '#FF7A45', a: .13 },
    { t: 19.95, d: .11, c: '#5FC8FF', a: .12 },
    { t: 20.47, d: .11, c: '#FF7A45', a: .13 },
    { t: 21.33, d: .14, c: '#5FC8FF', a: .16 },
    { t: 23.25, d: .12, c: '#FF7A45', a: .14 },
    { t: 24.55, d: .12, c: '#5FC8FF', a: .14 }
  ],

  inverts: [
    { t: 15.86, d: .042 },
    { t: 17.18, d: .042 },
    { t: 19.04, d: .042 },
    { t: 20.66, d: .036 },
    { t: 22.48, d: .042 },
    { t: 24.12, d: .036 }
  ]
};
