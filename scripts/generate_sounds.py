import math
import os
import struct
import wave

def write_wav(path, samples, sample_rate=44100):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with wave.open(path, 'wb') as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(sample_rate)
        data = bytearray()
        for s in samples:
            clamped = max(-1.0, min(1.0, s))
            data.extend(struct.pack('<h', int(clamped * 32767)))
        wf.writeframes(bytes(data))

def synth_note(freq, duration, sample_rate=44100, amp=0.25, decay=3.5, attack=0.015):
    total = int(duration * sample_rate)
    out = []
    for i in range(total):
        t = i / sample_rate
        env_attack = min(1.0, t / attack) if attack > 0 else 1.0
        env_decay = math.exp(-decay * t)
        # Fade out last 40ms cleanly to avoid click
        tail = min(1.0, (duration - t) / 0.04) if (duration - t) < 0.04 else 1.0
        tone = (
            0.78 * math.sin(2 * math.pi * freq * t)
            + 0.16 * math.sin(2 * math.pi * freq * 2.0 * t) * math.exp(-5.0 * t)
            + 0.06 * math.sin(2 * math.pi * freq * 3.0 * t) * math.exp(-8.0 * t)
        )
        out.append(amp * env_attack * env_decay * tail * tone)
    return out

def mix_events(events, total_duration, sample_rate=44100):
    total_samples = int(total_duration * sample_rate)
    buf = [0.0] * total_samples
    for start_sec, freq, dur, amp, decay in events:
        note = synth_note(freq, dur, sample_rate=sample_rate, amp=amp, decay=decay)
        offset = int(start_sec * sample_rate)
        for idx, val in enumerate(note):
            if offset + idx < total_samples:
                buf[offset + idx] += val
    return buf

# 1. Gentle peaceful two-note chime (C5 -> G5)
calm = mix_events([
    (0.00, 523.25, 0.90, 0.24, 3.8),
    (0.22, 783.99, 1.05, 0.22, 3.2),
], 1.35)
write_wav('src/assets/sounds/chime-calm.wav', calm)

# 2. Soft warm bell chord (D5 -> A5 -> D6 soft)
soft = mix_events([
    (0.00, 587.33, 0.85, 0.20, 4.0),
    (0.16, 880.00, 0.95, 0.18, 3.6),
    (0.32, 1174.66, 0.90, 0.10, 4.5),
], 1.30)
write_wav('src/assets/sounds/chime-soft.wav', soft)

# 3. Gentle single meditative chime (E5 warm harmonic)
warm = mix_events([
    (0.00, 659.25, 1.20, 0.23, 3.0),
    (0.05, 987.77, 1.15, 0.10, 3.5),
], 1.30)
write_wav('src/assets/sounds/chime-warm.wav', warm)

print('Generated 3 gentle offline WAV chimes.')
