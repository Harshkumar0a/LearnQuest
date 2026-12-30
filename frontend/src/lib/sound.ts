export type SoundCategory = 'buttons' | 'answers' | 'cards' | 'rewards';

export interface SoundSettings {
  masterEnabled: boolean;
  volume: number; // 0..1
  buttons: boolean;
  answers: boolean;
  cards: boolean;
  rewards: boolean;
  animationsEnabled: boolean;
  reducedMotion: boolean;
}

export const defaultSoundSettings: SoundSettings = {
  masterEnabled: true,
  volume: 0.45,
  buttons: true,
  answers: true,
  cards: true,
  rewards: true,
  animationsEnabled: true,
  reducedMotion: false,
};

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  frequency: number,
  durationMs: number,
  volume: number,
  type: OscillatorType = 'sine',
  delayMs = 0,
) {
  const ctx = getAudioContext();
  if (!ctx || volume <= 0) return;

  const now = ctx.currentTime + delayMs / 1000;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = type;
  osc.frequency.setValueAtTime(frequency, now);

  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(Math.min(0.25, volume * 0.2), now + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + durationMs / 1000 + 0.02);
}

export function playSound(
  effect: 'click' | 'correct' | 'wrong' | 'flip' | 'xp' | 'achievement' | 'levelup',
  settings: SoundSettings,
) {
  if (!settings.masterEnabled || settings.volume <= 0) return;

  if (effect === 'click' && !settings.buttons) return;
  if ((effect === 'correct' || effect === 'wrong') && !settings.answers) return;
  if (effect === 'flip' && !settings.cards) return;
  if ((effect === 'xp' || effect === 'achievement' || effect === 'levelup') && !settings.rewards) return;

  switch (effect) {
    case 'click':
      playTone(520, 45, settings.volume, 'triangle');
      break;
    case 'correct':
      playTone(587.33, 95, settings.volume, 'sine');
      playTone(880, 140, settings.volume, 'sine', 70);
      break;
    case 'wrong':
      playTone(260, 120, settings.volume, 'triangle');
      playTone(196, 170, settings.volume, 'triangle', 85);
      break;
    case 'flip':
      playTone(440, 60, settings.volume, 'sine');
      break;
    case 'xp':
      playTone(659.25, 80, settings.volume, 'triangle');
      playTone(987.77, 130, settings.volume, 'triangle', 65);
      break;
    case 'achievement':
    case 'levelup':
      playTone(523.25, 110, settings.volume, 'sine');
      playTone(659.25, 110, settings.volume, 'sine', 90);
      playTone(783.99, 130, settings.volume, 'sine', 180);
      playTone(1046.5, 220, settings.volume, 'sine', 270);
      break;
  }
}
