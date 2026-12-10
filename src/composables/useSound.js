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

let activeAudio = null;

export function playNotificationChime(tone = 'calm') {
  try {
    const src = TONE_MAP[tone] || chimeCalm;
    if (activeAudio) {
      activeAudio.pause();
      activeAudio.currentTime = 0;
    }
    activeAudio = new Audio(src);
    activeAudio.volume = 0.7;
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
