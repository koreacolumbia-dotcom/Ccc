/* =====================================================================
   TIMELINE DATA — single source of truth for the 45s piece
   All times in seconds. Beats below were measured from the actual
   STORM II audio (spectral-flux onsets), so cuts land on the record.
   ===================================================================== */
window.TL = {
  duration: 45.00,

  /* scene boundaries — locked by the brief */
  cue: {
    A: 0.00,      // naming history, slow push-in 1.00 → 1.08
    B: 10.69,     // beat drop
    C: 15.64,     // editorial mixed-media
    D: 26.46,     // 80 reels wall
    E: 37.41,     // climax / logo lockup
    end: 45.00
  },

  /* jump markers shown in the HUD */
  markers: [
    { t: 10.69, label: 'DROP',  hint: '10.69s' },
    { t: 15.64, label: 'EDIT',  hint: '15.64s' },
    { t: 26.46, label: 'WALL',  hint: '26.46s' },
    { t: 37.41, label: 'END',   hint: '37.41s' }
  ],

  /* measured onsets of STORM II, 10.5s → 45s (drives micro-punch only) */
  onsets: [
    10.66, 10.83, 11.09, 11.81, 12.69, 13.55, 14.04, 14.58, 14.97, 15.43,
    15.87, 16.31, 16.72, 17.19, 17.74, 18.05, 18.51, 19.05, 19.38, 19.81,
    20.22, 20.68, 21.11, 21.55, 21.99, 22.50, 22.94, 23.30, 23.74, 24.13,
    24.65, 25.05, 25.48, 26.03, 26.54, 27.12, 27.70, 28.28, 28.86, 29.49,
    30.05, 30.62, 31.20, 32.36, 32.96, 34.62, 35.87, 36.47, 36.85,
    37.65, 37.98, 39.36, 40.04, 40.84, 41.54, 43.01, 43.46, 44.18, 44.90
  ]
};
