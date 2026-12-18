/* eslint-disable no-undef -- CJS fixture loaded via createRequire in tests. */
/* An adapter is executable build-time code: loading this file runs it.
   The flag makes the load observable to the test. */
globalThis.__uniskinSideEffectFixtureLoaded = true;
module.exports = { name: "fixture-side-effect-adapter" };
