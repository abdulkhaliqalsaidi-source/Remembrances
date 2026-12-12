import chimeCalm from '@/assets/sounds/chime-calm.wav';
import chimeSoft from '@/assets/sounds/chime-soft.wav';
import chimeWarm from '@/assets/sounds/chime-warm.wav';

const TONE_MAP = {
  calm: chimeCalm,
  soft: chimeSoft,
  warm: chimeWarm,
};

export const SOUND_TONES = [
  { value: 'calm', label: 'نغمة السكينة الهادئة' },
  { value: 'soft', label: 'رنّة نسيم الفجر' },
  { value: 'warm', label: 'صدى الهدوء الدافئ' },
];

const audioCache = new Map();
let activeAudio = null;

function getCachedAudio(src) {
  let audio = audioCache.get(src);
  if (!audio && typeof Audio !== 'undefined') {
    audio = new Audio(src);
    audio.preload = 'auto';
    audio.volume = 0.7;
    audioCache.set(src, audio);
  }
  return audio;
}

export function playNotificationChime(tone = 'calm') {
  try {
    const src = TONE_MAP[tone] || chimeCalm;
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    }
    const audio = getCachedAudio(src);
    if (!audio) return;
    activeAudio = audio;
    activeAudio.volume = 0.7;
    activeAudio.currentTime = 0;
    const playPromise = activeAudio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        // Ignore autoplay restriction if window has never been interacted with
      });
    }
  } catch {
    // Ignore audio errors
  }
}
