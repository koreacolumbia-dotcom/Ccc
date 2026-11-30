/* =====================================================================
   TIMELINE DATA — single source of truth for the 45s piece
   Beats were measured from the actual STORM II audio (spectral-flux
   onsets), so every cut lands on the record.
   ===================================================================== */
window.TL = {
  duration: 45.00,

  /* scene boundaries — locked by the brief */
  cue: {
    A: 0.00,      // naming history + anamorphic gate opening
    B: 10.69,     // beat drop
    C: 15.64,     // field chapters
    D: 26.46,     // 80 reels wall
    E: 37.41,     // climax / logo lockup
    end: 45.00
  },

  markers: [
    { t: 10.69, label: 'DROP', hint: '10.69s' },
    { t: 15.64, label: 'FIELD', hint: '15.64s' },
    { t: 26.46, label: 'WALL', hint: '26.46s' },
    { t: 37.41, label: 'END', hint: '37.41s' }
  ],

  /* measured onsets of STORM II, 10.5s → 45s (drives micro-punch only) */
  onsets: [
    10.66, 10.83, 11.09, 11.81, 12.69, 13.55, 14.04, 14.58, 14.97, 15.43,
    15.87, 16.31, 16.72, 17.19, 17.74, 18.05, 18.51, 19.05, 19.38, 19.81,
    20.22, 20.68, 21.11, 21.55, 21.99, 22.50, 22.94, 23.30, 23.74, 24.13,
    24.65, 25.05, 25.48, 26.03, 26.54, 27.12, 27.70, 28.28, 28.86, 29.49,
    30.05, 30.62, 31.20, 32.36, 32.96, 34.62, 35.87, 36.47, 36.85,
    37.65, 37.98, 39.36, 40.04, 40.84, 41.54, 43.01, 43.46, 44.18, 44.90
  ],

  /* -------------------------------------------------------------------
     EDIT DECISION LIST — every shot of the 24-cut library, plus hook
     and the 80-reel wall, cut into layouts that change rhythm.
       r      : rect [x,y,w,h] on the 1920x1080 stage
       r0     : optional start rect (the window grows / shrinks into r)
       rate   : playbackRate (all source cuts are 0.8s — .5 = slow film)
       off    : source in-point
       push   : inner scale from → to across the cut (slow push-in)
       fi/fo  : fade in / out windows in seconds
       crop   : draw crop marks on the panel
       dim    : extra opacity multiplier (background plates)
     ------------------------------------------------------------------- */
  cuts: [
    /* --- A. plates behind the naming history ------------------------ */
    { t0: 0.55, t1: 3.40, shot: 1, r: [0, 0, 1920, 1080], rate: .45, push: [1.02, 1.10], fi: 1.0, fo: .9, dim: .82, z: 1 },
    { t0: 3.15, t1: 5.50, shot: 2, r: [0, 0, 1920, 1080], rate: .45, push: [1.10, 1.02], fi: 1.0, fo: .9, dim: .82, z: 1 },
    { t0: 5.25, t1: 9.35, shot: 3, r: [0, 0, 1920, 1080], rate: .42, push: [1.02, 1.12], fi: 1.2, fo: .9, dim: .74, z: 1 },
    { t0: 9.10, t1: 10.75, shot: 4, r: [0, 0, 1920, 1080], rate: .45, push: [1.16, 1.22], fi: 1.0, fo: .5, dim: .62, z: 1 },

    /* --- B. the drop : three-up burst ------------------------------ */
    { t0: 10.64, t1: 11.62, shot: 5, r: [0, 0, 640, 1080], rate: .58, push: [1.14, 1.03], fi: .10, fo: .16, z: 2 },
    { t0: 10.68, t1: 11.62, shot: 6, r: [640, 0, 640, 1080], rate: .58, push: [1.02, 1.12], fi: .10, fo: .16, z: 3 },
    { t0: 10.72, t1: 11.62, shot: 7, r: [1280, 0, 640, 1080], rate: .58, push: [1.14, 1.03], fi: .10, fo: .16, z: 2 },

    /* two-up, full bleed ------------------------------------------- */
    { t0: 11.62, t1: 12.54, shot: 12, r: [0, 0, 960, 1080], rate: .60, push: [1.03, 1.12], fi: .16, fo: .18, z: 4 },
    { t0: 11.62, t1: 12.54, shot: 14, r: [960, 0, 960, 1080], rate: .60, push: [1.12, 1.03], fi: .16, fo: .18, z: 4 },

    /* framed hero panel: hook -------------------------------------- */
    { t0: 12.54, t1: 13.38, shot: 'hook', off: .4, r: [300, 0, 780, 1080], rate: .50, push: [1.03, 1.13], fi: .22, fo: .20, crop: 1, z: 5 },

    /* four-up strip ------------------------------------------------ */
    { t0: 13.38, t1: 14.38, shot: 10, r: [0, 0, 480, 1080], rate: .62, push: [1.12, 1.02], fi: .14, fo: .18, z: 6 },
    { t0: 13.42, t1: 14.38, shot: 11, r: [480, 0, 480, 1080], rate: .62, push: [1.02, 1.12], fi: .14, fo: .18, z: 6 },
    { t0: 13.46, t1: 14.38, shot: 8, r: [960, 0, 480, 1080], rate: .62, push: [1.12, 1.02], fi: .14, fo: .18, z: 6 },
    { t0: 13.50, t1: 14.38, shot: 13, r: [1440, 0, 480, 1080], rate: .62, push: [1.02, 1.12], fi: .14, fo: .18, z: 6 },

    /* asymmetric two-up ------------------------------------------- */
    { t0: 14.38, t1: 15.70, shot: 15, r: [0, 0, 1080, 1080], rate: .64, push: [1.02, 1.14], fi: .18, fo: .22, z: 7 },
    { t0: 14.38, t1: 15.70, shot: 9, r: [1080, 0, 840, 1080], rate: .64, push: [1.14, 1.03], fi: .18, fo: .22, z: 7 },

    /* --- C. field chapters ---------------------------------------- */
    { t0: 15.64, t1: 18.60, shot: 16, r: [1140, 0, 700, 1080], rate: .48, push: [1.04, 1.15], fi: .30, fo: .26, crop: 1, z: 8 },

    { t0: 18.60, t1: 21.18, shot: 17, r: [96, 150, 560, 900], rate: .48, push: [1.12, 1.02], fi: .24, fo: .20, crop: 1, z: 8 },
    { t0: 18.60, t1: 21.18, shot: 18, r: [706, 96, 560, 900], rate: .48, push: [1.03, 1.13], fi: .24, fo: .20, crop: 1, z: 9 },
    { t0: 18.60, t1: 21.18, shot: 19, r: [1366, 150, 554, 900], rate: .48, push: [1.12, 1.02], fi: .24, fo: .20, crop: 1, z: 8 },

    { t0: 21.18, t1: 23.80, shot: 20, r: [0, 0, 760, 1080], rate: .52, push: [1.02, 1.14], fi: .22, fo: .22, z: 10 },
    { t0: 21.18, t1: 23.80, shot: 21, r: [800, 0, 760, 1080], rate: .52, push: [1.14, 1.02], fi: .22, fo: .22, z: 10 },

    { t0: 23.80, t1: 26.52, shot: 22, r: [-120, -60, 2160, 1215], rate: .46, push: [1.06, 1.20], fi: .30, fo: .34, z: 11 },

    /* --- D. 80 reels wall ----------------------------------------- */
    { t0: 26.46, t1: 31.48, shot: 'wall', r: [0, 0, 1920, 1080], rate: .55, push: [1.28, 1.00], fi: .34, fo: 0, z: 12 },

    { t0: 31.48, t1: 34.06, shot: 'wall', r0: [0, 0, 1920, 1080], r: [96, 120, 960, 540], rate: .55, off: 2.6, push: [1.06, 1.14], fi: .02, fo: .26, crop: 1, z: 12 },
    { t0: 31.48, t1: 34.06, shot: 23, r: [1040, 96, 420, 888], rate: .52, push: [1.10, 1.03], fi: .30, fo: .26, crop: 1, z: 13 },
    { t0: 31.56, t1: 34.06, shot: 24, r: [1520, 96, 400, 888], rate: .52, push: [1.03, 1.12], fi: .30, fo: .26, crop: 1, z: 13 },

    /* six-beat cross-cut ------------------------------------------ */
    { t0: 34.06, t1: 34.66, shot: 'hook', off: 2.2, r: [0, 0, 1920, 1080], rate: .50, push: [1.02, 1.10], fi: .10, fo: .14, z: 14 },
    { t0: 34.66, t1: 35.24, shot: 7, r: [0, 0, 960, 1080], rate: .70, push: [1.10, 1.02], fi: .10, fo: .14, z: 14 },
    { t0: 34.66, t1: 35.24, shot: 11, r: [960, 0, 960, 1080], rate: .70, push: [1.02, 1.12], fi: .10, fo: .14, z: 14 },
    { t0: 35.24, t1: 35.91, shot: 10, r: [0, 0, 640, 1080], rate: .70, push: [1.02, 1.10], fi: .10, fo: .14, z: 14 },
    { t0: 35.24, t1: 35.91, shot: 14, r: [640, 0, 640, 1080], rate: .70, push: [1.10, 1.02], fi: .10, fo: .14, z: 14 },
    { t0: 35.24, t1: 35.91, shot: 21, r: [1280, 0, 640, 1080], rate: .70, push: [1.02, 1.10], fi: .10, fo: .14, z: 14 },
    { t0: 35.91, t1: 36.51, shot: 16, r: [0, 0, 960, 1080], rate: .70, push: [1.02, 1.11], fi: .10, fo: .14, z: 14 },
    { t0: 35.91, t1: 36.51, shot: 5, r: [960, 0, 960, 1080], rate: .70, push: [1.11, 1.02], fi: .10, fo: .14, z: 14 },
    { t0: 36.51, t1: 36.89, shot: 1, r: [0, 0, 480, 1080], rate: .75, push: [1.02, 1.10], fi: .08, fo: .12, z: 14 },
    { t0: 36.51, t1: 36.89, shot: 4, r: [480, 0, 480, 1080], rate: .75, push: [1.10, 1.02], fi: .08, fo: .12, z: 14 },
    { t0: 36.51, t1: 36.89, shot: 12, r: [960, 0, 480, 1080], rate: .75, push: [1.02, 1.10], fi: .08, fo: .12, z: 14 },
    { t0: 36.51, t1: 36.89, shot: 9, r: [1440, 0, 480, 1080], rate: .75, push: [1.10, 1.02], fi: .08, fo: .12, z: 14 },
    { t0: 36.89, t1: 37.44, shot: 'hook', off: 3.4, r: [0, 0, 1920, 1080], rate: .45, push: [1.10, 1.20], fi: .12, fo: .10, z: 14 }
  ],

  /* blue line that crosses the frame and carries the cut (graphic × live) */
  sweeps: [
    { t: 11.60, y: 540, len: 1.0 },
    { t: 12.52, y: 300, len: .8 },
    { t: 13.36, y: 760, len: .9 },
    { t: 14.36, y: 420, len: 1.0 },
    { t: 15.62, y: 620, len: 1.0 },
    { t: 18.58, y: 300, len: .9 },
    { t: 21.16, y: 700, len: .9 },
    { t: 23.78, y: 500, len: 1.0 },
    { t: 26.44, y: 540, len: 1.0 },
    { t: 31.46, y: 340, len: .9 },
    { t: 34.04, y: 540, len: 1.0 },
    { t: 34.64, y: 400, len: .8 },
    { t: 35.22, y: 640, len: .8 },
    { t: 35.89, y: 380, len: .8 },
    { t: 36.49, y: 600, len: .8 },
    { t: 36.87, y: 460, len: 1.0 },
    { t: 37.39, y: 540, len: 1.0 }
  ],

  /* full-height blue curtain wipes (big scene doors) */
  curtains: [10.53, 26.42, 37.37]
};
