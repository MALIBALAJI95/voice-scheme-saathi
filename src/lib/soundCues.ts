/**
 * Optional haptics (navigator.vibrate) and soft Web Audio sound cues (off by default).
 */

export function triggerHaptic(kind: 'confirm' | 'error', enabled: boolean): void {
  if (!enabled || typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') {
    return;
  }
  try {
    navigator.vibrate(kind === 'confirm' ? [18] : [30, 40, 30]);
  } catch {
    // Ignore unsupported platforms
  }
}

export function playSoftCue(kind: 'confirm' | 'error' | 'listen', enabled: boolean): void {
  if (!enabled || typeof window === 'undefined') return;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return;

  try {
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    const freq = kind === 'confirm' ? 587.33 : kind === 'listen' ? 440 : 293.66;
    osc.frequency.setValueAtTime(freq, ctx.currentTime);
    gain.gain.setValueAtTime(0.04, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.14);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.15);
    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 220);
  } catch {
    // Ignore Web Audio errors
  }
}
