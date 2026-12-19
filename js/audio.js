// Sound and music. Owned by Interface & Sound.
// 1. TW.MUSIC: the written music. 2. score: turns it into notes. 3. instruments: synthesised once into
// short samples, so playing is cheap. 4. rack: mixer, reverb, effects. 5. createAudio: the game-facing part.
window.TW = window.TW || {};

// ---------------------------------------------------------------------------------------------
// 1. THE MUSIC
// One line per bar:  'chords | melody | countermelody'
//   Two chords in a bar split it in half. Notes are name+octave/length in beats, r is a rest.
// All themes grow from one motif: sol, la, high do ("c5 d5 f5" in F major).
// They sit a fourth apart (F, B flat, E flat, A flat, D flat, G flat), so moving between districts sounds like one score.
// ---------------------------------------------------------------------------------------------
// A district without a tune here simply keeps the one that is playing.
TW.MUSIC = {
  toytown: { // relaxed, bouncy toy-shop groove
    title: 'Toy Town', key: 'F', tonic: 65, beats: 4, bpm: 100, swing: 0.085,
    leads: [{ A: 'box', B: 'reed' }, { A: 'keys', B: 'box' }], // the tune changes hands on the second time round
    sections: [
      { name: 'A', bars: [
        'F6      | c5/.5 d5/.5 f5/1 d5/1 c5/1      | r/4',
        'Dm7     | a4/1.5 c5/.5 a4/2               | r/2 f4/.5 e4/.5 d4/1',
        'Gm7     | bb4/.5 c5/.5 d5/1 bb4/1 g4/1    | r/4',
        'C7      | c5/1.5 bb4/.5 g4/1 r/1          | r/3 g4/.5 a4/.5',
        'F6      | c5/.5 d5/.5 f5/1 d5/1 c5/1      | r/4',
        'Dm7     | a5/1.5 f5/.5 d5/2               | r/2 a4/.5 g4/.5 f4/1',
        'Gm7 C7  | d5/1 bb4/1 g4/.5 bb4/.5 e5/1    | r/4',
        'F6      | f5/2 r/2                        | r/2 a4/.5 c5/.5 a4/1'] },
      { name: 'A', bars: [
        'F6      | c5/.5 d5/.5 f5/1 d5/.5 c5/.5 a4/1 | f4/4',
        'Dm7     | f5/1.5 d5/.5 a4/2               | f4/2 d4/2',
        'Bb6     | bb4/.5 c5/.5 d5/1 f5/1 d5/1     | f4/4',
        'C7      | e5/1.5 d5/.5 c5/1 r/1           | g4/2 e4/2',
        'Am7     | c5/.5 d5/.5 e5/1 g5/1 e5/1      | e4/2 g4/2',
        'Dm7     | f5/1.5 e5/.5 d5/1 a4/1          | f4/4',
        'Gm7 C7  | bb4/1 d5/1 c5/.5 d5/.5 e5/1     | f4/2 e4/2',
        'F6      | f5/1 c5/1 a4/1 r/1              | c4/2 f4/.5 a4/.5 c5/1'] },
      { name: 'B', bars: [
        'Bbmaj7  | d5/3 f5/1                       | r/1 g4/.5 a4/.5 f4/2',
        'Bbm6    | db5/3 f5/1                      | r/1 bb4/.5 g4/.5 f4/2',
        'Fmaj7/A | c5/3 a4/1                       | r/1 a4/.5 g4/.5 e4/2',
        'D7      | c5/2 a4/1 f#4/1                 | r/4',
        'Gm7     | g4/1 bb4/1 d5/2                 | r/2 f4/.5 g4/.5 bb4/1',
        'C7      | e5/1.5 d5/.5 c5/1 bb4/1         | g4/2 e4/2',
        'Am7 D7  | a4/1 c5/1 d5/1 c5/1             | g4/2 f#4/2',
        'Gm7 C7  | bb4/1 d5/1 e5/1 r/1             | f4/2 e4/2'] },
      { name: 'A', bars: [
        'F6      | c5/.5 d5/.5 f5/1 d5/1 c5/1      | a4/4',
        'Dm7     | a4/1.5 c5/.5 a4/2               | f4/4',
        'Gm7     | bb4/.5 c5/.5 d5/1 bb4/1 g4/1    | f4/4',
        'C7      | c5/1.5 bb4/.5 g4/1 r/1          | e4/3 g4/1',
        'Bbmaj7  | d5/.5 f5/.5 a5/1 f5/1 d5/1      | f4/2 a4/2',
        'Am7 Dm7 | c5/1 e5/1 f5/1 d5/1             | g4/2 a4/2',
        'Gm7 C7  | d5/1 bb4/1 c5/.5 bb4/.5 g4/1    | f4/2 e4/2',
        'F6 C7   | f4/2 r/2                        | r/2 c5/.5 bb4/.5 g4/1'] }
    ],
    comp: { inst: 'keys', range: [52, 67], bars: [[[0, 0.8, 1], [1.5, 0.35, 0.7], [2.5, 0.35, 0.75], [3, 0.6, 0.6]], [[0, 0.8, 0.95], [1.5, 0.35, 0.7], [2.5, 0.9, 0.8]]] },
    bass: { inst: 'bass', range: [36, 50], bars: [[[0, 'R', 1.2, 1], [1.5, '5', 0.4, 0.6], [2, '5', 1.2, 0.85], [3.5, 'L', 0.4, 0.6]], [[0, 'R', 1.4, 1], [2, 'R', 0.9, 0.8], [3, '5', 0.8, 0.7]]] },
    counter: 'marimba', counterLayer: 3, padLayer: 4, padRange: [53, 68],
    drums: [
      { inst: 'shaker', layer: 1, hits: [[0, 0.5], [0.5, 0.35], [1, 0.9], [1.5, 0.4], [2, 0.5], [2.5, 0.35], [3, 0.9], [3.5, 0.45]] },
      { inst: 'kick', layer: 2, hits: [[0, 0.9], [2, 0.65], [2.5, 0.35]] },
      { inst: 'brush', layer: 2, hits: [[1, 0.8], [3, 0.9]] },
      { inst: 'shaker', layer: 'boost', hits: [[0.25, 0.4], [0.75, 0.4], [1.25, 0.4], [1.75, 0.4], [2.25, 0.4], [2.75, 0.4], [3.25, 0.4], [3.75, 0.5]] },
      { inst: 'kick', layer: 'boost', hits: [[1, 0.6], [3, 0.6]] }
    ],
    mix: { lead: [0.8, 0.12, 0.3, 0.16], counter: [0.6, -0.34, 0.3, 0], comp: [0.28, -0.2, 0.2, 0], bass: [0.4, 0, 0.03, 0], pad: [0.13, 0.15, 0.45, 0], drums: [0.44, 0.24, 0.12, 0] } // gain, pan, reverb, echo
  },

  harbor: { // sunny seaside bossa
    title: 'Sugar Harbor', key: 'Bb', tonic: 58, beats: 4, bpm: 112, swing: 0.015,
    leads: [{ A: 'marimba', B: 'nylon' }, { A: 'keys', B: 'marimba' }],
    sections: [
      { name: 'A', bars: [
        'Bb6     | f4/.5 g4/.5 bb4/1.5 a4/.5 f4/1  | d4/4',
        'Gm7     | d5/2.5 bb4/.5 g4/1              | d4/4',
        'Cm7     | g4/.5 a4/.5 c5/1.5 bb4/.5 g4/1  | eb4/4',
        'F7      | eb5/2.5 c5/.5 a4/1              | eb4/4',
        'Dm7     | a4/.5 bb4/.5 d5/1.5 c5/.5 a4/1  | f4/4',
        'G7      | f5/2 d5/1 b4/1                  | f4/2 d4/2',
        'Cm7     | c5/.5 d5/.5 eb5/1.5 d5/.5 c5/1  | eb4/4',
        'F7      | a4/2 r/2                        | r/2 c5/.5 eb5/.5 c5/1'] },
      { name: 'A', bars: [
        'Bb6     | f4/.5 g4/.5 bb4/1.5 a4/.5 bb4/1 | d4/4',
        'Bb7     | d5/2.5 f5/.5 d5/1               | ab4/4',
        'Ebmaj7  | g5/1.5 f5/.5 d5/1 bb4/1         | g4/4',
        'Ebm6    | gb5/1.5 f5/.5 eb5/1 c5/1        | gb4/4',
        'Dm7     | f5/1.5 d5/.5 a4/2               | f4/4',
        'G7      | b4/1 d5/1 f5/1 d5/1             | f4/4',
        'Cm7 F7  | eb5/1.5 c5/.5 a4/1 c5/1         | g4/2 eb4/2',
        'Bb6     | bb4/2.5 r/1.5                   | r/2.5 f4/.5 g4/.5 bb4/.5'] },
      { name: 'B', bars: [
        'Ebmaj7  | g5/3 f5/.5 eb5/.5               | bb4/4',
        'F7      | f5/1.5 eb5/.5 c5/2              | a4/4',
        'Dm7     | f5/3 d5/.5 c5/.5                | a4/4',
        'Gm7     | d5/1.5 bb4/.5 g4/2              | f4/4',
        'Cm7     | eb5/3 d5/.5 c5/.5               | g4/4',
        'F7      | c5/1.5 a4/.5 f4/1 a4/1          | eb4/4',
        'Bb6     | d5/2.5 c5/.5 bb4/1              | f4/4',
        'Bb7     | ab4/1 bb4/1 d5/1 f5/1           | f4/4'] },
      { name: 'B', bars: [
        'Ebmaj7  | g5/1.5 f5/.5 d5/1 bb4/1         | g4/4',
        'Ebm6    | gb5/1.5 f5/.5 eb5/1 c5/1        | gb4/4',
        'Dm7     | a4/.5 bb4/.5 d5/1.5 c5/.5 a4/1  | f4/4',
        'G7      | b4/2 d5/1 f5/1                  | f4/4',
        'Cm7     | g4/.5 a4/.5 c5/1.5 bb4/.5 g4/1  | eb4/4',
        'F7      | a4/1.5 c5/.5 eb5/2              | eb4/4',
        'Bb6 G7  | d5/1 bb4/1 b4/1 d5/1            | d4/2 f4/2',
        'Cm7 F7  | c5/1.5 bb4/.5 a4/1 r/1          | eb4/4'] }
    ],
    comp: { inst: 'nylon', range: [52, 66], bars: [[[0, 0.9, 1], [1.5, 0.8, 0.75], [2.5, 1.2, 0.85]], [[0.5, 0.8, 0.8], [1.5, 0.8, 0.75], [3, 0.8, 0.85]]] },
    bass: { inst: 'bass', range: [38, 51], bars: [[[0, 'R', 1.4, 1], [1.5, '5', 0.4, 0.55], [2, '5', 1.4, 0.85], [3.5, 'L', 0.4, 0.55]]] },
    counter: 'reed', counterLayer: 3, padLayer: 4, padRange: [53, 68],
    drums: [
      { inst: 'shaker', layer: 1, hits: [[0, 0.8], [0.5, 0.35], [1, 0.5], [1.5, 0.4], [2, 0.8], [2.5, 0.35], [3, 0.5], [3.5, 0.45]] },
      { inst: 'rim', layer: 2, hits: [[0, 0.8], [1.5, 0.75], [3, 0.8]], odd: [[1, 0.8], [2.5, 0.75]] },
      { inst: 'kick', layer: 2, hits: [[0, 0.7], [1.5, 0.35], [2, 0.7], [3.5, 0.35]] },
      { inst: 'shaker', layer: 'boost', hits: [[0.25, 0.35], [0.75, 0.4], [1.25, 0.35], [1.75, 0.4], [2.25, 0.35], [2.75, 0.4], [3.25, 0.35], [3.75, 0.45]] },
      { inst: 'brush', layer: 'boost', hits: [[1, 0.6], [3, 0.6]] }
    ],
    mix: { lead: [0.68, 0.14, 0.3, 0.12], counter: [0.3, -0.3, 0.4, 0], comp: [0.42, -0.24, 0.22, 0], bass: [0.34, 0, 0.03, 0], pad: [0.13, 0.18, 0.45, 0], drums: [0.42, 0.24, 0.15, 0] }
  },

  jungle: { // warm, strolling chocolate-jungle tune
    title: 'Chocolate Jungle', key: 'Eb', tonic: 63, beats: 4, bpm: 104, swing: 0.06,
    leads: [{ A: 'kalimba', B: 'nylon' }, { A: 'marimba', B: 'kalimba' }],
    sections: [
      { name: 'A', bars: [
        'Eb6     | bb4/.5 c5/.5 eb5/1 g5/.5 eb5/.5 c5/1   | r/4',
        'Eb6     | bb4/1.5 g4/.5 bb4/2                    | r/3 eb4/.5 f4/.5',
        'Ab6     | ab4/.5 bb4/.5 c5/1 eb5/.5 c5/.5 bb4/1  | r/4',
        'Bb7     | ab4/1.5 f4/.5 d5/1 r/1                 | r/3 bb4/.5 ab4/.5',
        'Eb6     | bb4/.5 c5/.5 eb5/1 g5/.5 eb5/.5 c5/1   | r/4',
        'Cm7     | bb4/1.5 c5/.5 g4/2                     | r/2 eb4/2',
        'Fm7 Bb7 | ab4/.5 c5/.5 eb5/1 d5/.5 c5/.5 bb4/1   | r/4',
        'Eb6     | eb5/2 r/2                              | r/2 g4/.5 bb4/.5 c5/1'] },
      { name: 'A', bars: [
        'Eb6     | bb4/.5 c5/.5 eb5/1 g5/.5 eb5/.5 c5/1   | g4/4',
        'Eb7     | bb4/1 db5/1 g5/1.5 eb5/.5              | g4/2 db5/2',
        'Ab6     | ab5/1 g5/.5 eb5/.5 c5/1 eb5/1          | eb4/4',
        'Abm6    | f5/1.5 eb5/.5 b4/2                     | eb4/2 ab4/2',
        'Gm7     | bb4/.5 c5/.5 d5/1 f5/.5 d5/.5 bb4/1    | f4/4',
        'C7      | c5/1 e5/1 g5/1 e5/1                    | e4/2 bb4/2',
        'Fm7 Bb7 | ab5/.5 g5/.5 f5/1 d5/.5 c5/.5 bb4/1    | f4/2 ab4/2',
        'Eb6     | eb5/1.5 bb4/.5 eb5/1 r/1               | g4/3 r/1'] },
      { name: 'B', bars: [
        'Abmaj7  | c5/1.5 eb5/.5 g5/2                     | eb4/4',
        'Bb7     | f5/1.5 c5/.5 d5/2                      | ab4/2 f4/2',
        'Gm7     | bb4/1.5 d5/.5 f5/2                     | f4/4',
        'Cm7     | eb5/1.5 d5/.5 c5/2                     | g4/4',
        'Fm7     | ab4/.5 bb4/.5 c5/1 eb5/1.5 c5/.5       | eb4/4',
        'Gm7     | bb4/.5 c5/.5 d5/1 f5/1.5 d5/.5         | f4/4',
        'Abmaj7  | c5/.5 d5/.5 eb5/1 g5/1.5 eb5/.5        | eb4/4',
        'Bb7     | f5/2 d5/1 r/1                          | d4/2 ab4/2'] },
      { name: 'A', bars: [
        'Eb6     | bb4/.5 c5/.5 eb5/1 g5/.5 eb5/.5 c5/1   | g4/4',
        'Cm7     | bb4/1.5 g4/.5 c5/2                     | eb4/4',
        'Ab6     | ab4/.5 bb4/.5 c5/1 eb5/.5 f5/.5 eb5/1  | eb4/4',
        'Abm6    | f5/1.5 eb5/.5 b4/2                     | ab4/2 f4/2',
        'Gm7     | bb4/1 d5/1 f5/1 d5/1                   | f4/4',
        'C7      | e5/1.5 g5/.5 e5/1 c5/1                 | bb4/2 g4/2',
        'Fm7 Bb7 | ab4/.5 c5/.5 eb5/1 d5/.5 f5/.5 d5/1    | eb4/2 ab4/2',
        'Eb6 Bb7 | eb5/1.5 c5/.5 bb4/1 r/1                | g4/2 ab4/.5 f4/.5 d4/1'] }
    ],
    comp: { inst: 'nylon', range: [51, 66], bars: [[[0.5, 0.4, 0.75], [1.5, 0.7, 0.9], [3, 0.5, 0.75]], [[0, 0.7, 0.8], [1.5, 0.4, 0.8], [2.5, 0.8, 0.9]]] },
    bass: { inst: 'upright', range: [36, 49], bars: [[[0, 'R', 1.3, 1], [1.5, '5', 0.42, 0.65], [2, 'R', 0.9, 0.85], [3, '5', 0.45, 0.65], [3.5, 'L', 0.4, 0.55]], [[0, 'R', 1.4, 1], [2, '5', 1.2, 0.85], [3.5, 'L', 0.4, 0.55]]] },
    counter: 'reed', counterLayer: 3, padLayer: 4, padRange: [53, 68],
    drums: [
      { inst: 'shaker', layer: 1, hits: [[0, 0.45], [0.5, 0.75], [1, 0.4], [1.5, 0.75], [2, 0.45], [2.5, 0.75], [3, 0.4], [3.5, 0.8]] },
      { inst: 'tumba', layer: 1, hits: [[0, 0.6], [2.5, 0.5]], odd: [[0, 0.6], [2, 0.4], [3, 0.5]] },
      { inst: 'conga', layer: 2, hits: [[1, 0.6], [1.5, 0.35], [3, 0.65], [3.5, 0.45]], odd: [[1, 0.6], [2.5, 0.4], [3.5, 0.6]] },
      { inst: 'kick', layer: 4, hits: [[0, 0.5], [2, 0.4]] },
      { inst: 'shaker', layer: 'boost', hits: [[0.25, 0.35], [0.75, 0.4], [1.25, 0.35], [1.75, 0.4], [2.25, 0.35], [2.75, 0.4], [3.25, 0.35], [3.75, 0.45]] },
      { inst: 'conga', layer: 'boost', hits: [[0.5, 0.45], [2, 0.5], [2.75, 0.35]] }
    ],
    mix: { lead: [0.681, 0.1, 0.3, 0.14], counter: [0.294, -0.3, 0.4, 0], comp: [0.405, -0.24, 0.2, 0], bass: [0.35, 0, 0.03, 0], pad: [0.11, 0.16, 0.45, 0], drums: [0.423, 0.24, 0.15, 0] }
  },

  canyon: { // clockwork western: a whistled tune over a ticking two-step
    title: 'Robot Canyon', key: 'Ab', tonic: 56, beats: 4, bpm: 118, swing: 0.1,
    leads: [{ A: 'whistle', B: 'twang' }, { A: 'twang', B: 'whistle' }],
    sections: [
      { name: 'A', bars: [
        'Fm7      | eb5/.5 f5/.5 ab5/1.5 f5/.5 c5/1       | r/4',
        'Fm7      | eb5/.5 f5/1.5 r/2                     | r/2 ab4/.5 bb4/.5 c5/1',
        'Db6      | db5/.5 eb5/.5 f5/1.5 db5/.5 ab4/1     | r/4',
        'Eb7      | bb4/1 db5/1 eb5/1 r/1                 | r/3 g4/1',
        'Fm7      | eb5/.5 f5/.5 ab5/1.5 f5/.5 c5/1       | r/4',
        'Ab6      | eb5/1.5 c5/.5 ab4/2                   | r/2 eb4/2',
        'Db6 C7   | db5/.5 f5/.5 ab5/1 g5/.5 e5/.5 c5/1   | r/4',
        'Fm7      | f5/2 r/2                              | r/2 c5/.5 ab4/.5 f4/1'] },
      { name: 'A', bars: [
        'Fm7      | eb5/.5 f5/.5 ab5/1.5 f5/.5 c5/1       | ab4/4',
        'Fm7      | c6/1.5 ab5/.5 f5/2                    | ab4/2 c5/2',
        'Bbm7     | db5/.5 f5/.5 bb5/1.5 ab5/.5 f5/1      | f4/4',
        'Eb7      | g5/1.5 f5/.5 eb5/1 r/1                | bb4/2 g4/2',
        'Ab6      | c5/.5 eb5/.5 ab5/1.5 eb5/.5 c5/1      | ab4/4',
        'Db6      | f5/1.5 eb5/.5 db5/2                   | ab4/2 f4/2',
        'Bbm7 C7  | bb4/.5 db5/.5 f5/1 e5/.5 g5/.5 bb5/1  | f4/2 g4/2',
        'Fm7      | ab5/1 f5/1 r/2                        | r/2 c5/.5 ab4/.5 f4/1'] },
      { name: 'B', bars: [
        'Ab6      | eb5/3 f5/.5 eb5/.5                    | c5/2 ab4/2',
        'Ab6      | c5/1.5 eb5/.5 ab5/2                   | ab4/4',
        'Gb6      | bb5/1.5 ab5/.5 gb5/1 db5/1            | bb4/2 gb4/2',
        'Db6      | f5/3 r/1                              | r/2 f4/2',
        'Ab6      | eb5/1 c5/1 eb5/1 ab5/1                | ab4/4',
        'Fm7      | c6/1.5 ab5/.5 f5/2                    | ab4/4',
        'Db6 Dbm6 | f5/1 db5/1 e5/1 ab5/1                 | ab4/4',
        'Eb7      | g5/2 bb5/1 r/1                        | db5/2 bb4/2'] },
      { name: 'A', bars: [
        'Fm7      | eb5/.5 f5/.5 ab5/1.5 f5/.5 c5/1       | ab4/4',
        'Fm7      | eb5/.5 f5/1.5 c5/1 r/1                | r/2 ab4/.5 bb4/.5 c5/1',
        'Db6      | db5/.5 eb5/.5 f5/1.5 db5/.5 ab4/1     | f4/4',
        'Eb7      | g5/1 f5/.5 eb5/.5 bb4/1 r/1           | g4/4',
        'Ab6      | c5/.5 eb5/.5 ab5/1 f5/.5 eb5/.5 c5/1  | ab4/4',
        'Db6      | db5/.5 f5/.5 ab5/1 f5/1 db5/1         | f4/4',
        'Bbm7 C7  | bb5/1.5 ab5/.5 g5/.5 e5/.5 c5/1       | f4/2 g4/2',
        'Fm7      | f5/1.5 c5/.5 f5/1 r/1                 | r/2 c5/.5 ab4/.5 f4/1'] }
    ],
    comp: { inst: 'banjo', range: [55, 70], arp: true, bars: [[[0.5, 0.4, 0.6], [1, 0.4, 0.95], [1.5, 0.4, 0.6], [2.5, 0.4, 0.6], [3, 0.4, 0.95], [3.5, 0.4, 0.65]], [[0.5, 0.4, 0.6], [1, 0.8, 0.95], [2.5, 0.4, 0.7], [3, 0.8, 0.9]]] },
    bass: { inst: 'upright', range: [36, 50], bars: [[[0, 'R', 0.9, 1], [2, '5', 0.9, 0.85]], [[0, 'R', 0.9, 1], [2, '5', 0.9, 0.8], [3, 'L', 0.8, 0.6]]] },
    counter: 'reed', counterLayer: 3, padLayer: 4, padRange: [53, 68],
    drums: [
      { inst: 'tick', layer: 1, hits: [[0, 0.7], [2, 0.7]] },
      { inst: 'tock', layer: 1, hits: [[1, 0.8], [3, 0.8], [3.5, 0.35]] },
      { inst: 'kick', layer: 2, hits: [[0, 0.8], [2, 0.65]] },
      { inst: 'brush', layer: 2, hits: [[0.5, 0.3], [1, 0.75], [1.5, 0.3], [2.5, 0.3], [3, 0.75], [3.5, 0.4]] },
      { inst: 'clank', layer: 3, hits: [[3, 0.5]], odd: [[1, 0.4], [2.5, 0.5]] },
      { inst: 'shaker', layer: 'boost', hits: [[0, 0.4], [0.5, 0.6], [1, 0.4], [1.5, 0.6], [2, 0.4], [2.5, 0.6], [3, 0.4], [3.5, 0.6]] },
      { inst: 'kick', layer: 'boost', hits: [[1, 0.5], [3, 0.5]] }
    ],
    mix: { lead: [0.353, 0.08, 0.35, 0.16], counter: [0.286, -0.3, 0.4, 0], comp: [0.882, -0.26, 0.16, 0], bass: [0.47, 0, 0.03, 0], pad: [0.134, 0.16, 0.45, 0], drums: [0.386, 0.22, 0.14, 0] }
  },

  carnival: { // cheeky minor-key carousel waltz, sunny in the middle
    title: 'Monster Carnival', key: 'Db', tonic: 61, beats: 3, bpm: 138, swing: 0.04,
    leads: [{ A: 'calliope', B: 'box' }, { A: 'reed', B: 'calliope' }],
    sections: [
      { name: 'A', bars: [
        'Bbm6     | f5/1 db5/.5 f5/.5 bb5/1               | r/3',
        'Bbm6     | g5/2 f5/1                             | r/3',
        'Ebm7     | gb5/1 eb5/.5 gb5/.5 bb5/1             | r/3',
        'Ebm7     | gb5/2 r/1                             | r/1 bb4/.5 gb4/.5 eb4/1',
        'F7       | f5/1 eb5/.5 c5/.5 a4/1                | r/3',
        'F7       | c5/1 eb5/1 a5/1                       | r/3',
        'Bbm6     | bb5/1 f5/1 db5/1                      | r/3',
        'Bbm6     | bb4/2 r/1                             | r/1 f4/.5 g4/.5 f4/1'] },
      { name: 'A', bars: [
        'Bbm6     | f5/1 db5/.5 f5/.5 bb5/1               | f4/3',
        'Bbm6     | g5/1 bb5/1 g5/1                       | g4/3',
        'Gbmaj7   | bb5/1 ab5/.5 f5/.5 db5/1              | bb4/3',
        'Gbmaj7   | bb4/1 db5/1 f5/1                      | f4/3',
        'Ebm7     | gb5/1 eb5/1 db5/1                     | bb4/3',
        'F7       | c5/1 eb5/1 a5/1                       | a4/3',
        'Bbm6     | bb5/1 f5/.5 g5/.5 bb5/1               | f4/3',
        'Bbm6     | bb5/1 r/2                             | r/1 f4/1 bb4/1'] },
      { name: 'B', bars: [
        'Db6      | ab5/2 bb5/1                           | f4/3',
        'Db6      | ab5/1 f5/1 db5/1                      | ab4/3',
        'Ab7      | gb5/2 ab5/1                           | c5/3',
        'Ab7      | gb5/1 eb5/1 c5/1                      | eb4/3',
        'Db6      | f5/2 ab5/1                            | ab4/3',
        'Bb7      | ab5/1 f5/1 d5/1                       | f4/3',
        'Ebm7     | eb5/1 gb5/1 bb5/1                     | gb4/3',
        'Ab7      | c6/2 ab5/1                            | gb4/3'] },
      { name: 'B', bars: [
        'Db6      | ab5/2 bb5/1                           | f4/3',
        'Db6      | ab5/1 f5/1 db5/1                      | ab4/3',
        'Gb6      | bb5/2 gb5/1                           | gb4/3',
        'Gbm6     | a5/2 gb5/1                            | eb4/3',
        'Db6      | ab5/1 f5/1 ab5/1                      | f4/3',
        'Bb7      | f5/1 d5/1 bb4/1                       | ab4/3',
        'Ebm7     | gb5/1 eb5/1 bb4/1                     | gb4/3',
        'F7       | a4/1 c5/1 eb5/1                       | eb4/3'] },
      { name: 'A', bars: [
        'Bbm6     | f5/1 db5/.5 f5/.5 bb5/1               | r/3',
        'Bbm6     | g5/2 f5/1                             | r/3',
        'Ebm7     | gb5/1 eb5/.5 gb5/.5 bb5/1             | r/3',
        'Ebm7     | gb5/2 r/1                             | r/1 bb4/.5 gb4/.5 eb4/1',
        'F7       | f5/1 eb5/.5 c5/.5 a4/1                | r/3',
        'F7       | c5/1 eb5/1 a5/1                       | r/3',
        'Bbm6     | bb5/1 f5/1 db5/1                      | r/3',
        'Bbm6     | bb4/2 r/1                             | r/1 f4/.5 g4/.5 f4/1'] },
      { name: 'A', bars: [
        'Bbm6     | f5/1 db5/.5 f5/.5 bb5/1               | f4/3',
        'Bbm6     | g5/2 f5/1                             | g4/3',
        'Ebm7     | gb5/1 eb5/.5 gb5/.5 bb5/1             | gb4/3',
        'Ebm6     | c6/2 bb5/1                            | gb4/3',
        'Bbm6     | f5/1 g5/1 bb5/1                       | f4/3',
        'F7       | a5/1 c6/1 a5/1                        | eb4/3',
        'Bbm6     | bb5/1 f5/1 db5/1                      | f4/3',
        'Bbm6     | bb4/1 r/2                             | r/1 f4/1 bb4/1'] }
    ],
    comp: { inst: 'marimba', range: [53, 67], bars: [[[1, 0.35, 0.9], [2, 0.35, 0.75]]] },
    bass: { inst: 'upright', range: [36, 49], bars: [[[0, 'R', 0.9, 1]], [[0, 'R', 0.9, 0.95], [2, '5', 0.7, 0.6]]] },
    counter: 'nylon', counterLayer: 3, padLayer: 4, padRange: [53, 68],
    drums: [
      { inst: 'kick', layer: 1, hits: [[0, 0.6]] },
      { inst: 'brush', layer: 1, hits: [[1, 0.6], [2, 0.5]] },
      { inst: 'tock', layer: 2, hits: [[1, 0.4]], odd: [[1, 0.4], [2, 0.5], [2.5, 0.35]] },
      { inst: 'tumba', layer: 3, hits: [[0, 0.4]], odd: [[2, 0.4]] },
      { inst: 'shaker', layer: 'boost', hits: [[0, 0.5], [0.5, 0.35], [1, 0.6], [1.5, 0.35], [2, 0.6], [2.5, 0.4]] }
    ],
    mix: { lead: [0.6, 0.1, 0.32, 0.1], counter: [0.4, -0.32, 0.35, 0], comp: [0.42, -0.22, 0.2, 0], bass: [0.48, 0, 0.03, 0], pad: [0.12, 0.16, 0.45, 0], drums: [0.46, 0.22, 0.15, 0] }
  },

  space: { // the finale: wide, bright and hopeful, with room between the notes
    title: 'Space Station', key: 'Gb', tonic: 54, beats: 4, bpm: 94, swing: 0,
    leads: [{ A: 'glider', B: 'bell' }, { A: 'bell', B: 'glider' }],
    sections: [
      { name: 'A', bars: [
        'Gb6       | db5/.5 eb5/.5 gb5/3                      | r/4',
        'Db6       | ab5/1.5 f5/.5 db5/2                    | r/2 f4/1 ab4/1',
        'Ebm7      | gb5/1.5 eb5/.5 bb4/2                     | gb4/4',
        'Bmaj7    | eb5/3 r/1                              | gb4/2 bb4/2',
        'Gb6       | db5/.5 eb5/.5 gb5/2 bb5/1                 | bb4/4',
        'Db6       | ab5/3 f5/1                            | f4/2 ab4/2',
        'B6       | gb5/1 eb5/1 gb5/1 ab5/1                   | gb4/4',
        'Db7       | ab5/3 r/1                              | r/2 f4/1 ab4/1'] },
      { name: 'A', bars: [
        'Gb6       | db5/.5 eb5/.5 gb5/3                      | bb4/4',
        'Bbm7      | ab5/1.5 f5/.5 db5/2                    | f4/4',
        'Ebm7      | bb5/1.5 gb5/.5 eb5/2                     | gb4/4',
        'B6 Bm6   | eb5/1 gb5/1 d5/1 gb5/1                  | gb4/4',
        'Gb6       | db5/1.5 bb4/.5 db5/1 gb5/1                | gb4/4',
        'Ebm7      | bb5/2 gb5/1 eb5/1                        | gb4/4',
        'Abm7 Db7   | b4/1 eb5/1 f5/1 ab5/1                  | gb4/2 f4/2',
        'Gb6       | gb5/3 r/1                              | r/1 bb4/1 db5/2'] },
      { name: 'B', bars: [
        'Bmaj7    | bb5/3 gb5/1                             | gb4/4',
        'Db6       | ab5/1.5 bb5/.5 ab5/1 f5/1               | f4/4',
        'Bbm7      | f5/3 db5/1                            | ab4/4',
        'Ebm7      | gb5/1.5 ab5/.5 eb5/2                     | gb4/4',
        'Bmaj7    | eb5/1 gb5/1 bb5/2                        | gb4/4',
        'Db6       | ab5/2 db5/1 f5/1                       | ab4/4',
        'Ebm7      | eb5/.5 gb5/.5 bb5/2 ab5/1                 | gb4/4',
        'Db7       | ab5/1 b5/1 ab5/1 r/1                    | f4/2 b4/2'] },
      { name: 'A', bars: [
        'Gb6       | db5/.5 eb5/.5 gb5/3                      | bb4/4',
        'Db6       | ab5/1.5 f5/.5 db5/2                    | ab4/4',
        'Ebm7      | gb5/1.5 ab5/.5 bb5/2                     | gb4/4',
        'B6       | ab5/1 gb5/1 eb5/2                        | gb4/2 ab4/2',
        'Gb6       | db5/.5 eb5/.5 gb5/1 bb5/1 gb5/1            | bb4/4',
        'Abm7      | b5/1.5 ab5/.5 eb5/2                     | gb4/4',
        'B6 Db7    | gb5/1 eb5/1 f5/1 ab5/1                  | gb4/2 f4/2',
        'Gb6       | gb5/2 r/2                              | r/1 bb4/1 db5/2'] }
    ],
    comp: { inst: 'keys', range: [54, 69], arp: true, bars: [[[0, 0.5, 0.9], [0.5, 0.5, 0.6], [1, 0.5, 0.7], [1.5, 0.5, 0.6], [2, 0.5, 0.85], [2.5, 0.5, 0.6], [3, 0.5, 0.7], [3.5, 0.5, 0.6]]] },
    bass: { inst: 'deep', range: [36, 49], bars: [[[0, 'R', 1.8, 1], [2, 'R', 1.4, 0.7], [3.5, 'L', 0.4, 0.5]]] },
    counter: 'reed', counterLayer: 3, padLayer: 1, padRange: [54, 70],
    drums: [
      { inst: 'shaker', layer: 2, hits: [[0.5, 0.6], [1.5, 0.6], [2.5, 0.6], [3.5, 0.7]] },
      { inst: 'kick', layer: 2, hits: [[0, 0.85], [2.5, 0.5]] },
      { inst: 'brush', layer: 3, hits: [[2, 0.9]], odd: [[2, 0.9], [3.75, 0.35]] },
      { inst: 'kick', layer: 'boost', hits: [[1, 0.5], [2, 0.6], [3, 0.5]] },
      { inst: 'shaker', layer: 'boost', hits: [[0, 0.4], [1, 0.4], [2, 0.4], [3, 0.4]] }
    ],
    mix: { lead: [0.456, 0.08, 0.5, 0.24], counter: [0.206, -0.3, 0.5, 0], comp: [0.258, -0.22, 0.35, 0.1], bass: [0.249, 0, 0.05, 0], pad: [0.138, 0.14, 0.55, 0], drums: [0.396, 0.2, 0.2, 0] }
  }
};

(function () {
  'use strict';

  // -------------------------------------------------------------------------------------------
  // 2. SCORE: reads the text above, voices the chords, writes out every note. No audio here.
  // -------------------------------------------------------------------------------------------
  const PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  const pcOf = s => (PC[s[0].toLowerCase()] + (s[1] === '#' ? 1 : s[1] === 'b' ? -1 : 0) + 12) % 12;
  const midiOf = s => { const m = /^([a-g][b#]?)(\d)$/.exec(s), acc = m[1][1] === '#' ? 1 : m[1][1] === 'b' ? -1 : 0; return 12 * (+m[2] + 1) + PC[m[1][0]] + acc; };
  const QUALITY = { maj7: [0, 4, 7, 11], m7: [0, 3, 7, 10], 7: [0, 4, 7, 10], m6: [0, 3, 7, 9], 6: [0, 4, 7, 9] };
  function chordOf(name) {
    const m = /^([A-G][b#]?)(maj7|m7|m6|7|6)(?:\/([A-G][b#]?))?$/.exec(name);
    if (!m) throw new Error('Unknown chord ' + name);
    const root = pcOf(m[1]);
    return { name, root, pcs: QUALITY[m[2]].map(i => (root + i) % 12), bass: m[3] ? pcOf(m[3]) : root };
  }
  function lineOf(textLine) {
    let beat = 0; const notes = [];
    textLine.trim().split(/\s+/).forEach(tok => {
      const [n, d] = tok.split('/'), dur = +d;
      if (n !== 'r') notes.push({ beat, dur, midi: midiOf(n) });
      beat += dur;
    });
    return { notes, length: beat };
  }
  const MAJOR = [0, 2, 4, 5, 7, 9, 11];

  // Rootless three-note voicings (the bass has the root), moving as little as possible from chord to chord.
  function voicer(lo, hi) {
    let prev = null;
    return (chord, against) => {
      const pcs = chord.pcs.slice(1); let best = null, bestCost = 1e9;
      for (let a = lo; a <= hi; a++) for (let b = a + 2; b <= hi; b++) for (let c = b + 2; c <= Math.min(hi, a + 16); c++) {
        const v = [a, b, c], got = new Set(v.map(x => x % 12));
        if (got.size < 3 || !pcs.every(p => got.has(p))) continue;
        let cost = prev ? v.reduce((s, x, i) => s + Math.abs(x - prev[i]), 0) : Math.abs(b - (lo + hi) / 2);
        cost += Math.abs(b - (lo + hi) / 2) * 0.25;
        against.forEach(m => v.forEach(x => { const d = Math.abs(m - x); if (d === 1 || d === 13) cost += 12; }));
        if (cost < bestCost) { bestCost = cost; best = v; }
      }
      return (prev = best);
    };
  }

  TW.compileMusic = function (id) {
    const T = TW.MUSIC[id], rows = [], bars = [];
    T.sections.forEach((s, si) => s.bars.forEach(line => {
      const [ch, mel, ctr] = line.split('|'), names = ch.trim().split(/\s+/);
      rows.push({ section: s.name, part: si, chords: names.map((n, i) => Object.assign(chordOf(n), { at: i * T.beats / names.length, len: T.beats / names.length })), melody: lineOf(mel), counter: lineOf(ctr) });
    }));
    const voiceComp = voicer(...T.comp.range), voicePad = voicer(...T.padRange), tonic = pcOf(T.key);
    let lastBass = (T.bass.range[0] + T.bass.range[1]) / 2;
    const near = (pc, from) => { let best = null; for (let m = T.bass.range[0]; m <= T.bass.range[1]; m++) if (m % 12 === pc && (best === null || Math.abs(m - from) < Math.abs(best - from))) best = m; return best; };
    rows.forEach((r, i) => {
      const ev = [], add = (part, inst, layer, beat, dur, midi, vel) => ev.push({ part, inst, layer, beat, dur, midi, vel });
      const at = beat => r.chords.filter(c => c.at <= beat + 0.001).pop(), next = rows[(i + 1) % rows.length];
      const during = c => r.melody.notes.concat(r.counter.notes).filter(n => n.beat < c.at + c.len && n.beat + n.dur > c.at).map(n => n.midi);
      // Melody: phrases breathe, with a small accent on the first beat and on the highest note.
      const top = Math.max(...r.melody.notes.map(n => n.midi));
      r.melody.notes.forEach(n => add('lead', null, 1, n.beat, n.dur, n.midi, 0.78 + (n.beat === 0 ? 0.08 : 0) + (n.midi === top ? 0.08 : 0) - (n.beat % 1 ? 0.08 : 0)));
      r.counter.notes.forEach(n => add('counter', T.counter, T.counterLayer, n.beat, n.dur, n.midi, 0.7));
      r.chords.forEach(c => { c.voicing = voiceComp(c, during(c)); c.pad = voicePad(c, during(c)); c.pad.forEach((m, k) => add('pad', 'pad', T.padLayer, c.at, c.len, m, 0.8 - k * 0.06)); });
      const comp = (hits, layer) => hits.forEach(([b, d, v], h) => {
        const c = at(b);
        if (T.comp.arp) add('comp', T.comp.inst, layer, b, d, layer === 1 ? c.voicing[h % 3] : c.voicing[[1, 2, 1][h % 3]], v); // broken chords
        else c.voicing.forEach((m, k) => add('comp', T.comp.inst, layer, b + k * 0.012, Math.min(d, c.at + c.len - b), m, v * (0.86 + k * 0.07)));
      });
      comp(T.comp.bars[i % T.comp.bars.length], 1);
      if (T.comp.extra) comp(T.comp.extra.bars[i % T.comp.extra.bars.length], T.comp.extra.layer);
      T.bass.bars[i % T.bass.bars.length].forEach(([b, kind, d, v]) => {
        const c = at(b); let m;
        if (kind === 'L') { // step into the next bar's root from a neighbouring scale note
          const goal = near(next.chords[0].bass, lastBass), steps = [-2, 2, -1, 1].map(s => goal + s).filter(x => MAJOR.includes(((x - tonic) % 12 + 12) % 12) && x >= T.bass.range[0] - 2);
          const score = x => Math.abs(x - lastBass) + (c.pcs.includes((x + 12) % 12) ? 0 : 3) + (c.pcs.some(q => [1, 11].includes((q - x % 12 + 12) % 12)) ? 5 : 0);
          m = steps.sort((x, y) => score(x) - score(y))[0];
        } else m = near(kind === '5' && b !== c.at ? c.pcs[2] : c.bass, lastBass);
        add('bass', T.bass.inst, 1, b, d, m, v); lastBass = m;
      });
      T.drums.forEach(p => (p.odd && i % 2 ? p.odd : p.hits).forEach(([b, v]) => add('drums', p.inst, p.layer, b, 0.2, null, v)));
      // A little fill into each new section.
      if ((i + 1) % 8 === 0 && T.beats === 4) [3, 3.25, 3.5, 3.75].forEach((b, k) => add('drums', 'brush', 2, b, 0.2, null, 0.3 + k * 0.1));
      ev.sort((a, b) => a.beat - b.beat);
      bars.push({ section: r.section, part: r.part, chords: r.chords, melody: r.melody, counter: r.counter, events: ev });
    });
    return { id, theme: T, bars, spb: 60 / T.bpm, seconds: bars.length * T.beats * 60 / T.bpm };
  };
  const scores = {};
  const scoreOf = id => scores[id] || (scores[id] = TW.compileMusic(id));

  // -------------------------------------------------------------------------------------------
  // 3. INSTRUMENTS: each writes a few seconds of sound into an array, once per four semitones.
  // -------------------------------------------------------------------------------------------
  const SR = 44100, TAU = Math.PI * 2;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  function noise(seed) { let s = seed % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 1073741823.5 - 1; }
  function fill(secs, fn) { const a = new Float32Array(Math.ceil(secs * SR)); for (let i = 0; i < a.length; i++) a[i] = fn(i / SR, i); return a; }
  const ease = (t, a) => (t >= a ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * t / a));
  // Struck things: [ratio, level, seconds to fade by 60 dB], each a slightly detuned pair that slowly beats.
  function struck(f, secs, parts, cents, attack) {
    const d = Math.pow(2, cents / 1200), P = parts.filter(p => p[0] * f < 11000).map(p => [TAU * f * p[0] / d, TAU * f * p[0] * d, p[1], 6.9 / p[2]]);
    return fill(secs, t => { let s = 0; for (const p of P) s += (Math.sin(p[0] * t) + Math.sin(p[1] * t)) * p[2] * Math.exp(-p[3] * t); return s * ease(t, attack); });
  }
  // Karplus-Strong string: a burst of filtered noise circulating in a tuned, gently damped loop.
  function string(f, secs, o) {
    const n = Math.ceil(secs * SR), out = new Float32Array(n), rnd = noise(Math.round(f * 97)), period = SR / f;
    const D = period - o.damp / (1 - o.damp), Di = Math.floor(D), fr = D - Di, g = Math.pow(10, -3 / (f * o.ring)), ex = new Float32Array(Math.ceil(period));
    let lp = 0, lp2 = 0, mean = 0;
    for (let i = 0; i < ex.length; i++) { lp += (rnd() - lp) * o.bright; lp2 += (lp - lp2) * o.bright; ex[i] = lp2; mean += lp2; }
    mean /= ex.length; const pick = Math.max(1, Math.round(period * 0.23)); let st = 0;
    for (let i = 0; i < n; i++) {
      let x = i < ex.length ? (ex[i] - mean) * ease(i, 24) : 0; if (i >= pick && i - pick < ex.length) x -= 0.8 * (ex[i - pick] - mean);
      const v = i > Di ? out[i - Di] * (1 - fr) + out[i - Di - 1] * fr : 0;
      st = v * (1 - o.damp) + st * o.damp; out[i] = x + g * st;
    }
    return out;
  }
  function lowpass(a, hzCut) { const k = 1 - Math.exp(-TAU * hzCut / SR); let y = 0; for (let i = 0; i < a.length; i++) a[i] = y += (a[i] - y) * k; return a; }
  function highpass(a, hzCut) { const k = 1 - Math.exp(-TAU * hzCut / SR); let y = 0; for (let i = 0; i < a.length; i++) { y += (a[i] - y) * k; a[i] -= y; } return a; }
  function blown(f, secs, harmonics, o) { // three drifting voices, the upper harmonics opening after the start
    const drift = [-o.cents, 0, o.cents].map(c => Math.pow(2, c / 1200)), rnd = noise(Math.round(f * 31)); let air = 0;
    const H = harmonics.map((a, i) => [i + 1, a]).filter(h => h[0] * f < 7000);
    return fill(secs, t => {
      const vib = o.vib * Math.min(1, Math.max(0, t - 0.35) * 2) * Math.sin(TAU * 4.8 * t) / 4.8, open = 0.45 + 0.55 * ease(t, o.open); let s = 0;
      for (let k = 0; k < 3; k++) { const w = TAU * f * drift[k] * (t + vib) + k * 2.1; for (const h of H) s += h[1] * (h[0] === 1 ? 1 : open) * Math.sin(w * h[0] + h[0] * k); }
      air += (rnd() - air) * 0.12; return s + air * o.air * ease(t, 0.03);
    });
  }
  const INST = { // make: the sound. level: loudness. rel: how fast it lets go. att: extra soft start, seconds.
    keys: { level: 0.5, rel: 0.12, make: f => fill(2.6, t => { // mellow electric piano (FM)
      const e = Math.exp(-1.9 * t), b = TAU * f * t, i = 1.5 * Math.exp(-4.5 * t) + 0.35 * e;
      return (Math.sin(b + i * Math.sin(b)) + 0.5 * Math.sin(b * 1.0018 + i * 0.6 * Math.sin(b * 2)) + 0.12 * Math.exp(-11 * t) * Math.sin(b * 7)) * e * ease(t, 0.006); }) },
    box: { level: 0.42, rel: 0.28, make: f => struck(f, 1.9, [[1, 1, 1.9], [2, 0.42, 1.1], [3.01, 0.2, 0.6], [5.4, 0.07, 0.2]], 1.6, 0.004) },
    bell: { level: 0.42, rel: 0.5, make: f => { const a = struck(f, 3.2, [[1, 1, 3.2], [0.5, 0.22, 2.4], [2, 0.36, 1.8], [3, 0.16, 1.1], [4.2, 0.07, 0.5]], 2.6, 0.012); return a; } },
    marimba: { level: 0.62, rel: 0.12, make: f => { const r = noise(Math.round(f * 13)), a = struck(f, 1.1, [[1, 1, 0.95], [3.93, 0.22, 0.26], [9.2, 0.04, 0.08]], 0.8, 0.004); let y = 0; for (let i = 0; i < 1500; i++) { y += (r() - y) * 0.06; a[i] += y * 0.9 * ease(i, 60) * Math.exp(-i / 260); } return a; } },
    kalimba: { level: 0.6, rel: 0.25, make: f => { const r = noise(Math.round(f * 17)), a = struck(f, 1.9, [[1, 1, 1.8], [2, 0.16, 0.9], [3, 0.07, 0.4], [5.8, 0.07, 0.12]], 1.2, 0.005); let y = 0; for (let i = 0; i < 1800; i++) { y += (r() - y) * 0.05; a[i] += y * 0.7 * ease(i, 80) * Math.exp(-i / 320); } return a; } }, // thumb piano: round tine, soft thumb
    nylon: { level: 0.6, rel: 0.09, make: f => { const a = string(f, 2.2, { damp: 0.32, ring: 2.6, bright: 0.34 }), b = fill(2.2, t => Math.sin(TAU * f * t) * Math.exp(-4 * t) * ease(t, 0.006)); let p = 0; for (const x of a) p = Math.max(p, Math.abs(x)); for (let i = 0; i < a.length; i++) a[i] = a[i] / p + b[i] * 0.45; return lowpass(a, 4200); } },
    bass: { level: 0.7, rel: 0.06, make: f => { const a = string(f, 1.6, { damp: 0.5, ring: 2, bright: 0.16 }); let p = 0; for (const x of a) p = Math.max(p, Math.abs(x)); for (let i = 0; i < a.length; i++) { const t = i / SR, b = TAU * f * t; a[i] = a[i] / p * 0.5 + (Math.sin(b) + 0.5 * Math.sin(2 * b) * Math.exp(-2.5 * t) + 0.25 * Math.sin(3 * b) * Math.exp(-5 * t)) * Math.exp(-1.7 * t) * ease(t, 0.008); } return lowpass(a, 2200); } },
    upright: { level: 0.7, rel: 0.07, make: f => { const a = string(f, 1.8, { damp: 0.5, ring: 1.6, bright: 0.2 }); let p = 0; for (const x of a) p = Math.max(p, Math.abs(x)); for (let i = 0; i < a.length; i++) { const t = i / SR, b = TAU * f * t; a[i] = a[i] / p * 0.6 + (Math.sin(b) + 0.6 * Math.sin(2 * b) * Math.exp(-3 * t) + 0.3 * Math.sin(3 * b) * Math.exp(-4 * t)) * Math.exp(-2.1 * t) * ease(t, 0.012); } return lowpass(a, 1700); } },
    banjo: { level: 0.5, rel: 0.06, make: f => { const a = string(f, 1, { damp: 0.4, ring: 0.7, bright: 0.42 }); let p = 0; for (const x of a) p = Math.max(p, Math.abs(x)); for (let i = 0; i < a.length; i++) a[i] = a[i] / p + 0.3 * Math.sin(TAU * f * i / SR) * Math.exp(-9 * i / SR) * ease(i / SR, 0.004); return lowpass(a, 3600); } },
    twang: { level: 0.56, rel: 0.12, make: f => { const a = string(f, 2, { damp: 0.3, ring: 2.2, bright: 0.4 }); let p = 0; for (const x of a) p = Math.max(p, Math.abs(x)); for (let i = 0; i < a.length; i++) { const t = i / SR; a[i] = a[i] / p + (0.5 * Math.sin(TAU * f * t) + 0.18 * Math.sin(2 * TAU * f * t)) * Math.exp(-3 * t) * ease(t, 0.005); } return lowpass(a, 3400); } },
    whistle: { level: 0.5, rel: 0.09, att: 0.045, make: f => { const r = noise(Math.round(f * 41)); let air = 0, ph = 0; return fill(3, t => { // almost a pure tone, a small scoop, slow vibrato, a little breath
      const vib = 0.006 * Math.min(1, Math.max(0, t - 0.25) * 2.5) * Math.sin(TAU * 5.2 * t); ph += TAU * f * (1 - 0.025 * Math.exp(-38 * t) + vib) / SR; air += (r() - air) * 0.16; return Math.sin(ph) + 0.1 * Math.sin(2 * ph) + 0.03 * Math.sin(3 * ph) + air * 0.14; }); } },
    calliope: { level: 0.44, rel: 0.07, att: 0.025, make: f => blown(f, 3, [1, 0.3, 0.26, 0.05, 0.08], { cents: 4, vib: 0.005, open: 0.06, air: 0.5 }) }, // steam-organ pipes
    glider: { level: 0.42, rel: 0.22, att: 0.06, make: f => lowpass(blown(f, 4, [1, 0.5, 0.33, 0.25, 0.16, 0.1], { cents: 6, vib: 0.003, open: 0.25, air: 0.05 }), 2600) }, // warm, wide synth
    deep: { level: 0.7, rel: 0.25, make: f => fill(3, t => { const b = TAU * f * t; return (Math.sin(b) + 0.4 * Math.sin(2 * b + 0.3) * Math.exp(-1.2 * t) + 0.16 * Math.sin(3 * b) * Math.exp(-2.2 * t)) * Math.exp(-0.75 * t) * ease(t, 0.03); }) },
    reed: { level: 0.4, rel: 0.11, att: 0.07, make: f => blown(f, 3.4, [1, 0.42, 0.34, 0.16, 0.1, 0.05], { cents: 2.5, vib: 0.004, open: 0.3, air: 0.25 }) },
    pad: { level: 0.5, rel: 0.45, att: 0.4, make: f => blown(f, 4, [1, 0.5, 0.33, 0.2, 0.13, 0.08, 0.05], { cents: 7, vib: 0.0015, open: 1.4, air: 0.1 }) },
    shaker: { level: 0.3, hit: true, make: () => { const r = noise(11); return lowpass(highpass(fill(0.13, t => r() * ease(t, 0.016) * Math.exp(-42 * t)), 3200), 6500); } },
    brush: { level: 0.36, hit: true, make: () => { const r = noise(23); return lowpass(highpass(fill(0.28, t => r() * ease(t, 0.008) * (Math.exp(-26 * t) + 0.12 * Math.exp(-9 * t))), 700), 3800); } },
    kick: { level: 0.75, hit: true, make: () => fill(0.32, t => Math.sin(TAU * (52 * t + 1.1 * (1 - Math.exp(-34 * t)))) * Math.exp(-13 * t) * ease(t, 0.004)) },
    conga: { level: 0.5, hit: true, make: () => { const r = noise(31); return lowpass(fill(0.3, t => (Math.sin(TAU * (205 * t + 0.35 * (1 - Math.exp(-40 * t)))) * Math.exp(-17 * t) + 0.3 * Math.sin(TAU * 330 * t) * Math.exp(-34 * t) + r() * 0.25 * Math.exp(-160 * t)) * ease(t, 0.003)), 2600); } },
    tumba: { level: 0.6, hit: true, make: () => { const r = noise(37); return lowpass(fill(0.38, t => (Math.sin(TAU * (128 * t + 0.4 * (1 - Math.exp(-36 * t)))) * Math.exp(-13 * t) + 0.25 * Math.sin(TAU * 205 * t) * Math.exp(-28 * t) + r() * 0.2 * Math.exp(-150 * t)) * ease(t, 0.003)), 2000); } },
    tick: { level: 0.32, hit: true, make: () => lowpass(fill(0.07, t => (Math.sin(TAU * 1180 * t) + 0.4 * Math.sin(TAU * 1990 * t)) * Math.exp(-80 * t) * ease(t, 0.0015)), 3400) },
    tock: { level: 0.34, hit: true, make: () => lowpass(fill(0.08, t => (Math.sin(TAU * 870 * t) + 0.4 * Math.sin(TAU * 1460 * t)) * Math.exp(-70 * t) * ease(t, 0.0015)), 3000) },
    clank: { level: 0.2, hit: true, make: () => lowpass(fill(0.5, t => (Math.sin(TAU * 830 * t) + 0.6 * Math.sin(TAU * 1345 * t) * Math.exp(-6 * t) + 0.35 * Math.sin(TAU * 2210 * t) * Math.exp(-14 * t)) * Math.exp(-13 * t) * ease(t, 0.003)), 2600) }, // a far-off anvil
    rim: { level: 0.3, hit: true, make: () => { const r = noise(5); return lowpass(fill(0.09, t => (Math.sin(TAU * 820 * t) + 0.6 * Math.sin(TAU * 1730 * t) + r() * 0.3 * Math.exp(-400 * t)) * Math.exp(-70 * t) * ease(t, 0.0015)), 3600); } }
  };
  const bank = {}; // finished sounds, shared by every context
  const rootOf = (inst, m) => (INST[inst].hit ? 0 : Math.round(m / 4) * 4);
  function sound(inst, root) {
    const key = inst + root; if (bank[key]) return bank[key];
    const a = INST[inst].make(hz(root)); let p = 0;
    for (const x of a) p = Math.max(p, Math.abs(x));
    const tail = Math.min(2400, a.length >> 1);
    for (let i = 0; i < a.length; i++) a[i] = a[i] / p * (i > a.length - tail ? (a.length - 1 - i) / tail : 1);
    return (bank[key] = a);
  }
  function soundsFor(id) { // every sound a theme needs
    const S = scoreOf(id), want = new Set(), T = S.theme;
    S.bars.forEach(b => b.events.forEach(e => (e.part === 'lead' ? T.leads.map(l => l[b.section]) : [e.inst]).forEach(i => want.add(i + ':' + rootOf(i, e.midi)))));
    return [...want];
  }
  const makeKey = k => { const [i, r] = k.split(':'); sound(i, +r); };
  const isMade = k => !!bank[k.replace(':', '')];
  const queue = []; let working = false;
  function prepare(keys) { // a sound or two per slice, so loading never blocks the game
    keys.forEach(k => { if (!isMade(k) && !queue.includes(k)) queue.push(k); });
    if (working) return; working = true;
    (function slice() {
      const t = performance.now(); while (queue.length && performance.now() - t < 7) makeKey(queue.shift());
      if (queue.length) setTimeout(slice, 12); else working = false;
    })();
  }
  const SFX_SOUNDS = []; for (let r = 56; r <= 88; r += 4) SFX_SOUNDS.push('marimba:' + r, 'bell:' + r, 'box:' + r, 'kalimba:' + r); SFX_SOUNDS.push('reed:52', 'reed:56', 'reed:60', 'reed:64', 'brush:0');

  // -------------------------------------------------------------------------------------------
  // 4. RACK: the mixer. Works on a live or an offline context, so dev/ui.html can measure it.
  // -------------------------------------------------------------------------------------------
  TW.createRack = function (ctx, random) {
    const rnd = random || Math.random, buffers = {};
    const G = v => { const g = ctx.createGain(); g.gain.value = v; return g; };
    const out = G(1), comp = ctx.createDynamicsCompressor(), music = G(1), sfx = G(1), room = ctx.createConvolver(), roomIn = G(1);
    comp.threshold.value = -16; comp.knee.value = 14; comp.ratio.value = 4; comp.attack.value = 0.006; comp.release.value = 0.22;
    music.connect(comp); sfx.connect(comp); comp.connect(out).connect(ctx.destination);
    { // a small warm hall: decorrelated noise that darkens as it fades
      const len = Math.floor(ctx.sampleRate * 1.9), ir = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c), r = noise(77 + c * 1000); let y = 0, e = 0;
        for (let i = 0; i < len; i++) { const t = i / ctx.sampleRate; y += (r() - y) * (0.1 + 0.34 * Math.exp(-3 * t)); d[i] = y * Math.exp(-3.4 * t) * ease(t, 0.012); e += d[i] * d[i]; }
        const k = 1 / Math.sqrt(e); for (let i = 0; i < len; i++) d[i] *= k * (1 - i / len);
      }
      room.normalize = false; room.buffer = ir; roomIn.connect(room);
    }
    const roomMusic = G(0.9), roomSfx = G(0.5), sends = { music: G(1), sfx: G(1) };
    // Music and effects need separate volume, so each send is scaled before the shared hall.
    sends.music.connect(roomMusic).connect(roomIn); sends.sfx.connect(roomSfx).connect(roomIn); room.connect(comp);

    function buffer(inst, root) {
      const key = inst + root; if (buffers[key]) return buffers[key];
      const a = sound(inst, root), b = ctx.createBuffer(1, a.length, SR); b.getChannelData(0).set(a); return (buffers[key] = b);
    }
    let sounding = 0;
    function note(dest, inst, midi, t, dur, vel) {
      if (sounding > 70 && !ctx.startRendering) return;
      const I = INST[inst], root = rootOf(inst, midi), src = ctx.createBufferSource(), g = ctx.createGain();
      src.buffer = buffer(inst, root); src.playbackRate.value = I.hit ? 0.96 + rnd() * 0.08 : Math.pow(2, (midi - root) / 12);
      const v = vel * I.level;
      if (I.att) { const a = Math.min(I.att, dur * 0.5); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); } else g.gain.setValueAtTime(v, t);
      src.connect(g).connect(dest); src.start(t);
      if (!I.hit) { g.gain.setTargetAtTime(0, t + dur, I.rel); src.stop(t + dur + I.rel * 8); }
      sounding++; src.onended = () => { sounding--; g.disconnect(); };
    }
    const parts = {};
    function themeBus(id) {
      if (parts[id]) return parts[id];
      const T = TW.MUSIC[id], bus = { all: G(1), send: G(1) };
      bus.all.connect(music); bus.send.connect(sends.music);
      const echo = ctx.createDelay(1.5), back = G(0.26), dark = ctx.createBiquadFilter(); // echo on the tune, a dotted eighth late
      echo.delayTime.value = 0.75 * 60 / T.bpm; dark.type = 'lowpass'; dark.frequency.value = 1900;
      echo.connect(dark).connect(bus.all); dark.connect(back).connect(echo);
      Object.keys(T.mix).forEach(p => {
        const [gain, pan, rev, ech] = T.mix[p], g = G(gain), r = G(rev);
        if (ctx.createStereoPanner) { const s = ctx.createStereoPanner(); s.pan.value = pan; g.connect(s).connect(bus.all); } else g.connect(bus.all);
        g.connect(r).connect(bus.send); if (ech) g.connect(G(ech)).connect(echo); bus[p] = g;
      });
      return (parts[id] = bus);
    }
    // One written note, with a player's small unevenness.
    function event(id, e, barTime, spb, pass, section, only) {
      const T = TW.MUSIC[id], half = Math.abs(e.beat % 1 - 0.5) < 0.02, inst = e.part === 'lead' ? T.leads[pass % 2][section] : e.inst;
      if (only && !only.includes(e.part)) return;
      const loose = e.part === 'drums' ? 0.004 : e.part === 'bass' ? 0.005 : 0.009;
      const t = barTime + (e.beat + (half ? T.swing : 0)) * spb + 0.01 + (rnd() - 0.5) * 2 * loose;
      note(themeBus(id)[e.part], inst, e.midi, t, e.dur * spb * (e.part === 'lead' ? 0.96 : 1), e.vel * (0.93 + rnd() * 0.14));
    }

    // ---- Effects, always in the key (and, for taps, the chord) that is playing ----
    let key = 'toytown', pcs = null, taps = 0, tapT = -9;
    const PENTA = [0, 2, 4, 7, 9], deg = d => TW.MUSIC[key].tonic + 12 * Math.floor(d / 5) + PENTA[((d % 5) + 5) % 5];
    const fx = G(1), fxRoom = G(0.35); fx.connect(sfx); fx.connect(fxRoom).connect(sends.sfx);
    const hit = (inst, midi, t, vel, dur) => { while (midi > 89) midi -= 12; note(fx, inst, midi, t, dur || 0.5, vel); };
    const run = (inst, degs, t, gap, vel, dur) => degs.forEach((d, i) => hit(inst, deg(d), t + i * gap, vel, dur));
    const base = () => (TW.MUSIC[key].tonic < 60 ? 1 : 0); // keep all keys in a similar register
    function tapNote(t, p) {
      // Climb through the notes of the chord now sounding; a small wave keeps fast taps from sounding like a drill.
      const chord = pcs || [0, 4, 7, 9].map(x => (x + TW.MUSIC[key].tonic) % 12), ladder = [];
      for (let m = 60; m <= 84; m++) if (chord.includes(m % 12)) ladder.push(m);
      const S = TW.DATA && TW.DATA.tap ? TW.DATA.tap.streak.max : 3, heat = Math.max(0, Math.min(1, ((p.streak || 1) - 1) / (S - 1)));
      const i = Math.round(heat * (ladder.length - 4)) + [0, 2, 1, 3][taps++ % 4];
      const calm = Math.max(0.42, Math.min(1, (t - tapT) / 0.24)); tapT = t; // the faster, the softer
      hit('marimba', ladder[Math.min(ladder.length - 1, i)], t, (0.32 - heat * 0.08 + rnd() * 0.05) * calm, 0.16);
    }
    const EFFECTS = { // shortest gap in seconds, then the sound
      click: [0.04, t => hit('marimba', deg(base() + 3), t, 0.13, 0.06)],
      tap: [0.05, tapNote],
      buy: [0.06, (t, p) => { const d = base() + (p.climb || 0); hit('marimba', deg(d), t, 0.3, 0.2); hit('box', deg(d + 3), t + 0.05, 0.16, 0.22); }],
      sell: [0.3, t => hit('box', deg(base() + 4), t, 0.07, 0.2)],
      hire: [0.2, t => run('marimba', [0, 2, 3, 5].map(d => d + base()), t, 0.1, 0.32, 0.4)],
      gloves: [0.2, t => { run('marimba', [0, 3, 5].map(d => d + base()), t, 0.07, 0.34, 0.3); hit('bell', deg(base() + 7), t + 0.21, 0.2, 0.9); }],
      milestone: [0.25, t => run('box', [2, 3, 5, 7].map(d => d + base()), t, 0.08, 0.26, 0.6)],
      unlock: [0.3, t => { run('bell', [0, 2, 3, 5].map(d => d + base()), t, 0.11, 0.26, 0.9); hit('marimba', deg(base() - 2), t, 0.4, 0.5); }],
      district: [0.6, t => { run('bell', [-2, 0, 2, 3, 5, 7].map(d => d + base()), t, 0.14, 0.26, 1.4); hit('reed', deg(base()), t, 0.16, 1.6); hit('reed', deg(base() + 2), t + 0.28, 0.14, 1.4); }],
      boostStart: [0.3, t => run('marimba', [0, 1, 2, 3, 4, 5, 7].map(d => d + base()), t, 0.05, 0.3, 0.25)],
      boostEnd: [0.3, t => run('marimba', [5, 3, 2].map(d => d + base()), t, 0.11, 0.18, 0.3)],
      order: [0.4, t => run('bell', [5, 3].map(d => d + base()), t, 0.22, 0.22, 0.9)],
      orderDone: [0.3, t => run('box', [3, 5, 7, 8].map(d => d + base()), t, 0.07, 0.26, 0.5)],
      orderExpired: [0.4, t => run('marimba', [2, 0].map(d => d + base()), t, 0.17, 0.17, 0.4)],
      ferryDock: [1, t => { [0, 0.34].forEach((o, i) => { hit('reed', deg(base() - 3), t + o, 0.26, i ? 0.7 : 0.22); hit('reed', deg(base() - 1), t + o, 0.18, i ? 0.7 : 0.22); }); }], // a friendly toot
      ferryLeave: [1, t => hit('reed', deg(base() - 3), t, 0.16, 0.8)],
      // Golden butterflies (the engine calls them stars): soft quick wingbeats between two notes.
      star: [0.8, t => [5, 7, 5, 7, 8, 7].forEach((d, i) => hit('kalimba', deg(base() + d), t + i * 0.065, 0.028 + 0.008 * Math.min(i, 3), 0.12))],
      starCaught: [0.12, (t, p) => { const g = Math.min(4, Math.floor((p.glow || 1) / 2)); [g, g + 1, g, g + 1].forEach((d, i) => hit('kalimba', deg(base() + d), t + i * 0.05, 0.16, 0.1)); hit('kalimba', deg(base() + g + 3), t + 0.21, 0.24, 0.7); hit('marimba', deg(base() + g), t + 0.21, 0.14, 0.4); }],
      glowEnd: [1, t => run('kalimba', [3, 2, 0].map(d => d + base()), t, 0.15, 0.12, 0.5)],
      franchise: [1, t => { run('bell', [0, 2, 3, 5, 7, 8].map(d => d + base()), t, 0.14, 0.28, 1.5); run('marimba', [-5, 0].map(d => d + base()), t, 0.5, 0.4, 0.8); [0, 2, 3].forEach(d => hit('reed', deg(base() + d), t + 0.5, 0.14, 1.8)); }]
    };
    const last = {};
    function play(name, payload, when) {
      const f = EFFECTS[name], t = (when === undefined ? ctx.currentTime : when) + 0.004;
      if (!f || (last[name] !== undefined && t - last[name] < f[0])) return false;
      last[name] = t; f[1](t, payload || {}); return true;
    }
    return { ctx, out, music, sfx, sends, note, event, themeBus, play, effects: Object.keys(EFFECTS), harmony(id, chordPcs) { key = id; pcs = chordPcs; } };
  };

  // Offline helper for the harness: one theme, chosen parts, chosen layer count.
  TW.renderMusic = async function (id, o) {
    o = o || {}; const S = scoreOf(id), from = o.from || 0, n = o.bars || S.bars.length, barLen = S.theme.beats * S.spb;
    const ctx = new OfflineAudioContext(2, Math.ceil(SR * (n * barLen + (o.tail === undefined ? 2.5 : o.tail))), SR), r = noise(99), rack = TW.createRack(ctx, () => (r() + 1) / 2);
    for (let i = 0; i < n; i++) { const b = S.bars[(from + i) % S.bars.length]; b.events.forEach(e => { if (e.layer === 'boost' ? o.boost : e.layer <= (o.layers || 4)) rack.event(id, e, 0.05 + i * barLen, S.spb, (o.pass || 0) + Math.floor((from + i) / S.bars.length), b.section, o.only); }); }
    return ctx.startRendering();
  };
  TW.musicScore = scoreOf;

  // -------------------------------------------------------------------------------------------
  // 5. The game-facing part
  // -------------------------------------------------------------------------------------------
  TW.createAudio = function (engine) {
    const AC = window.AudioContext || window.webkitAudioContext, HORIZON = 0.35;
    let ctx = null, rack = null, hideT = 0, only = null, forceLayers = 0;
    let now = 'toytown', want = 'toytown', bar = 0, idx = 0, barT = 0, pass = 0, musicOn = false, harmony = [];
    const cfg = () => engine.state.settings;
    const level = (on, v, dflt) => (on ? Math.pow(typeof v === 'number' ? v : dflt, 1.6) : 0);
    const stations = id => TW.DATA.stations.filter(s => (s.district || 'toytown') === id);
    const layers = id => forceLayers || Math.max(1, Math.min(4, stations(id).filter(s => engine.state.stations[s.id] && engine.state.stations[s.id].level > 0).length));

    prepare(soundsFor('toytown')); prepare(SFX_SOUNDS);

    const glide = (p, v, tau) => { const t = ctx.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(v, t, tau); };
    let vs = null, vm = null;
    function sync() {
      if (!ctx) return;
      const s = level(cfg().sound, cfg().soundVolume, 0.8), m = level(cfg().music, cfg().musicVolume, 0.6);
      if (s !== vs) { glide(rack.sfx.gain, s, 0.015); glide(rack.sends.sfx.gain, s, 0.015); vs = s; }
      if (m !== vm) { glide(rack.music.gain, m, vm ? 0.02 : 0.2); glide(rack.sends.music.gain, m, vm ? 0.02 : 0.2); vm = m; }
    }
    function wake() {
      if (!AC || document.hidden) return;
      try {
        if (!ctx) { ctx = new AC({ latencyHint: 'interactive' }); rack = TW.createRack(ctx); [rack.music, rack.sfx, rack.sends.music, rack.sends.sfx].forEach(g => { g.gain.value = 0; }); setInterval(pump, 90); }
        if (ctx.state !== 'running') ctx.resume().then(sync, () => {}); else sync();
      } catch (e) { ctx = null; }
    }
    const ready = id => soundsFor(id).every(isMade);
    const readyCache = {}; const isReady = id => readyCache[id] || (readyCache[id] = ready(id));

    function pump() { // schedules a fraction of a second ahead; a slow frame never makes the music stumble
      if (!ctx || ctx.state !== 'running' || document.hidden) return;
      sync();
      if (!vm) { musicOn = false; harmony = []; return; }
      const t = ctx.currentTime;
      if (!musicOn) { if (!isReady(want)) return; musicOn = true; now = want; bar = idx = pass = 0; barT = t + 0.12; open(now, barT); }
      if (barT + scoreOf(now).theme.beats * scoreOf(now).spb < t - 0.2) { barT = t + 0.1; idx = 0; } // woke from a long pause: pick up at this bar
      for (let guard = 0; guard < 400; guard++) {
        const S = scoreOf(now), B = S.bars[bar], spb = S.spb, e = B.events[idx];
        if (idx === 0) B.chords.forEach(c => harmony.push({ t: barT + c.at * spb, id: now, pcs: c.pcs }));
        if (e && barT + e.beat * spb > t + HORIZON) break;
        if (e) {
          idx++;
          if (e.layer === 'boost' ? engine.state.boost.active : e.layer <= layers(now)) rack.event(now, e, Math.max(barT, t - e.beat * spb), spb, pass, B.section, only);
          continue;
        }
        const nextT = barT + S.theme.beats * spb; if (nextT > t + HORIZON) break;
        barT = nextT; idx = 0;
        if (want !== now && isReady(want)) { // change of scene, exactly on the bar line
          const old = rack.themeBus(now); [old.all, old.send].forEach(g => { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, barT, 0.35); });
          now = want; bar = pass = 0; open(now, barT);
        } else if (++bar >= S.bars.length) { bar = 0; pass++; }
      }
      while (harmony.length > 1 && harmony[1].t <= t) harmony.shift();
    }
    function open(id, t) { const b = rack.themeBus(id); [b.all, b.send].forEach(g => { g.gain.cancelScheduledValues(0); g.gain.setValueAtTime(1, t); }); }
    let here = now; // the district on screen, even if it has no tune of its own
    function setDistrict(id) {
      here = id;
      if (!TW.MUSIC[id]) return;
      want = id; prepare(soundsFor(id));
      if (ctx && musicOn) { const b = rack.themeBus(now); [b.all, b.send].forEach(g => glide(g.gain, want === now ? 1 : 0.45, 0.4)); } // lean out until the bar line
    }

    let climb = 0, lastBuy = 0, lastSell = 0;
    function play(name, p) {
      if (!ctx || ctx.state !== 'running' || !cfg().sound || document.hidden) return;
      sync(); const t = ctx.currentTime;
      while (harmony.length > 1 && harmony[1].t <= t) harmony.shift();
      rack.harmony(want === now || !musicOn ? want : now, musicOn && harmony[0] && harmony[0].id === now ? harmony[0].pcs : null);
      rack.play(name, p);
    }
    ['pointerdown', 'pointerup', 'touchend', 'keydown'].forEach(e => window.addEventListener(e, () => { if (!ctx || ctx.state !== 'running') wake(); }, { capture: true, passive: true }));
    document.addEventListener('visibilitychange', () => {
      if (!ctx) return; clearTimeout(hideT);
      if (document.hidden) { glide(rack.out.gain, 0, 0.015); hideT = setTimeout(() => { if (document.hidden) ctx.suspend(); }, 90); }
      else ctx.resume().then(() => glide(rack.out.gain, 1, 0.08), () => {});
    });
    ['tap', 'hire', 'gloves', 'milestone', 'unlock', 'district', 'boostStart', 'boostEnd', 'order', 'orderDone', 'orderExpired', 'ferryDock', 'ferryLeave', 'starCaught', 'franchise'].forEach(e => engine.on(e, p => play(e, p)));
    engine.on('buy', p => { const t = performance.now(); climb = t - lastBuy < 600 ? (climb + 1) % 6 : 0; lastBuy = t; play('buy', { id: p.id, climb }); });
    // A coin sound is nice for the first few sales and tiresome for the next ten thousand: only after a lull.
    engine.on('sell', p => { const t = performance.now(), quiet = t - lastSell > 900; lastSell = t; if (quiet) play('sell', p); });
    ['star', 'glowEnd'].forEach(e => engine.on(e, p => { if ((TW.DATA.districts.find(d => d.id === here) || {}).twist === 'starfall') play(e, p); }));

    return {
      click: () => play('click'), sync, setDistrict,
      get running() { return !!ctx && ctx.state === 'running'; },
      get playing() { return { theme: now, next: want, bar, pass, musicOn, layers: layers(now) }; },
      solo(parts, n) { only = parts; forceLayers = n || 0; } // harness only
    };
  };
})();
