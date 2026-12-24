# Raman's drum

Most drums thud. The mridangam and the tabla have a note, because of the black patch in the middle of the skin. Lay the patch yourself and hear it happen.

**[Open it](https://tringytrongy.github.io/ramans-drum/)** · sound on · works on a phone, no install

![Eight layers of paste go on, and nine overtones slide into five notes](media/ramans-drum.gif)

- **Tap** the skin to play it. Where you tap changes the sound.
- **Lay the paste** puts on eight layers, each a little smaller than the last. The beads on the gold border are the overtones. Watch them stack.
- **Drag** to smear on a patch of your own and try to beat 18 cents.
- **Tap a bead** to hear one overtone alone, with sand gathering where the skin stays still.

## Why it works

A string sounds at 1, 2, 3, 4 times its lowest frequency, and your ear hears one note. A plain round skin sounds at 1, 1.59, 2.14, 2.30, 2.65 times, which fit nothing. Weight in the middle slows some of those shapes more than others. With the right patch, nine of them land close to five notes.

C. V. Raman wrote about this in *Nature* in 1920, and in full in *The Indian musical drums* (1934).

| | Bare skin | With the patch |
|---|---|---|
| Overtones within half a semitone of a whole multiple of the base note | 2 of 9 | 9 of 9 |
| Average miss | 148 cents | 18 cents |

A cent is a hundredth of a semitone. The base note is placed for the best overall fit, up to 40 cents either way. Most overtones come in pairs of the same pitch, and each pair counts once. This is better, not perfect: in the finished patch the first overtone is still 40 cents sharp and the second 40 flat.

## How it is worked out

`src/drum.js` solves for the shapes and frequencies of a stretched skin with any weight pattern on it. It writes each shape as a sum of 170 plain-drum shapes (Bessel functions), which turns the problem into a matrix one. It starts each solve from the last answer, so it can update while you smear.

`src/sound.js` adds the solved overtones together. Nothing is a recording.

| Check | Result |
|---|---|
| Bare skin against the known Bessel zeros | within 0.1% |
| Smooth patch against Table I of [Sathej and Adhikari](https://arxiv.org/abs/0809.1320) | within 0.1% on every overtone |
| Hard-edged patch against the composite membrane in the same table | within 1% |
| Even paste all over: every overtone halves at 4 times the weight | holds |
| Turning the patch changes nothing | holds |

The patch comes from a small search over size, weight and edge softness, scored on average miss (counting both of each pair). It ended at a radius of 0.43 of the skin and a density ratio of 3.7 squared at the centre. The paper gives 0.45 to 0.55 and 2.5 to 4 for tablas as made.

## Limits

- An ideal skin: evenly stretched, clamped at the rim, no stiffness.
- No air inside and no shell. Air raises the lowest overtone in a real drum. It is also how timpani get their note without paste.
- How long each overtone rings is a guess, the same with and without paste.
- The skin is retuned after each change so the second overtone stays at D4. Otherwise paste would also lower the pitch and the comparison would be unfair.
- Real makers tune by ear, layer by layer. This is not a guide to making one.

## Run it

```sh
node serve.js     # http://localhost:4175
npm test          # Node 20 or later, no dependencies
```

## Sources

- C. V. Raman and S. Kumar, *Musical drums with harmonic overtones*, Nature 104, 500 (1920)
- C. V. Raman, *The Indian musical drums*, Proc. Indian Acad. Sci. 1A, 179 (1934)
- B. S. Ramakrishna and M. M. Sondhi, [Vibrations of Indian musical drums regarded as composite membranes](https://repository.ias.ac.in/39763) (1954)
- G. Sathej and R. Adhikari, [The eigenspectra of Indian musical drums](https://arxiv.org/abs/0809.1320) (2008)

Type is Rozha One and Mukta, both under the OFL. Code is MIT. Built with Claude Code.
