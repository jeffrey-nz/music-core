/* music-core — the tables four projects were each keeping their own copy of.
 *
 * Pitch, key signatures and note values. No rendering, no audio, no I/O, no
 * dependencies, and nothing that knows what a VexFlow or a React is.
 *
 * WHAT IS DELIBERATELY NOT HERE, because the point of a shared module is that
 * everything in it is genuinely the same computation:
 *
 *   ENGRAVING. score-reader engraves a reading taken off a photograph, with
 *   diagnostic colours and its own line-breaking; procmusic engraves generated
 *   material. Same library, different inputs, different purposes. Forcing one
 *   renderer to serve both would produce one that served neither.
 *
 *   TRANSPORTS. score-reader's plays a parsed MusicXML over ragged bars whose
 *   durations do not always sum; procmusic's is an FL-Studio-style bar over a
 *   uniform metre driven by a PlayerCoordinator. Both compute "which bar is it",
 *   and they compute it from different things. Merging them would mean inventing
 *   a common model neither actually has.
 *
 *   SYNTHESIS. procmusic's bgm-synth is an offline WAV renderer ported from C#;
 *   score-reader's player is a sine per note in Web Audio. The one line they
 *   share is midi -> Hz, and that line is here.
 */

export * from './pitch.mjs'
export * from './key.mjs'
export * from './duration.mjs'
