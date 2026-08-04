// Synthesized via Web Audio (no binary asset to ship/maintain). Browsers
// suspend a freshly-created AudioContext until a user gesture unlocks it, so
// the context is created lazily on first click/keydown (see unlockAudio)
// and reused — creating it eagerly on mount would silently fail to play.
let audioCtx: AudioContext | null = null;

export function unlockAudio(): void {
  if (audioCtx || typeof window === "undefined") return;
  const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return;
  audioCtx = new Ctor();
}

export function playCompletionTick(): void {
  if (!audioCtx) return;
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }

  const now = audioCtx.currentTime;
  // Two-note ascending "ding" — short and unobtrusive, not an alarm.
  [
    { freq: 880, start: 0, duration: 0.11 },
    { freq: 1318.5, start: 0.09, duration: 0.16 },
  ].forEach(({ freq, start, duration }) => {
    const osc = audioCtx!.createOscillator();
    const gain = audioCtx!.createGain();
    osc.type = "sine";
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0, now + start);
    gain.gain.linearRampToValueAtTime(0.2, now + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + start + duration);
    osc.connect(gain);
    gain.connect(audioCtx!.destination);
    osc.start(now + start);
    osc.stop(now + start + duration + 0.02);
  });
}
