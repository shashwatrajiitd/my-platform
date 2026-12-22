"""Render Afterlight, the portfolio's original instrumental score.

From apps/web run 'python scripts/afterlight.py'. The offline tools are numpy,
scipy, pyloudnorm and the LAME encoder. Only the final mix is used by the website.
Rendering fetches the piano and organ notes. Pass a directory as the first
argument to cache them across renders.
"""
from functools import lru_cache
from pathlib import Path
from subprocess import run
from tempfile import TemporaryDirectory
from sys import argv
from urllib.parse import quote
from urllib.request import urlopen

import numpy as np
import pyloudnorm as loudness
from scipy import signal
from scipy.io import wavfile

SR = 44100
rng = np.random.default_rng(726)
tau = 2 * np.pi


def clock(seconds):
    return np.arange(round(seconds * SR), dtype=np.float32) / SR


def hz(key):
    return 440 * 2 ** ((key - 69) / 12)


def smooth(x):
    u = np.clip(x, 0, 1)
    return u * u * (3 - 2 * u)


def filtered(wave, cutoff, kind="lowpass", order=2):
    sos = signal.butter(order, cutoff, btype=kind, fs=SR, output="sos")
    return signal.sosfilt(sos, wave, axis=0).astype(np.float32)


def noise(t, band):
    wave = filtered(rng.standard_normal(t.shape, dtype=np.float32), band, "bandpass")
    return wave / wave.std()


# Individual, unaccompanied notes from Versilian's CC0 library.
# https://github.com/sgossner/VCSL — middle C is named C3 in this collection.
LIBRARY = "https://raw.githubusercontent.com/sgossner/VCSL/c1ea7bcc3c7309650ab0da9d15c9cd1fbc4a4c7e/"
PIANO = "Chordophones/Zithers/Grand Piano, Kawai/Sustains/GPiano_sus_{}_v2_rr1_Player.wav"
ORGAN = "Aerophones/Edge-blown Aerophones/Pipe Organ/Quiet/NT5_Man3Quiet_{}_rr1.wav"
NAMES = "C C# D D# E F F# G G# A A# B".split()


@lru_cache(None)
def recorded(kind, key):
    positions = [45, *range(48, 81, 2)] if kind == PIANO else range(36, 82, 3)
    nearest = min(positions, key=lambda k: abs(k - key))
    name = NAMES[nearest % 12] + str(nearest // 12 - 2)
    location = kind.format(name)
    file = cache / Path(location).name
    if not file.exists():
        print("Loading", file.name)
        with urlopen(LIBRARY + quote(location), timeout=60) as response:
            file.write_bytes(response.read())
    rate, data = wavfile.read(file)
    raw = data[:rate * 7].mean(axis=1).astype(np.float32)
    raw = filtered(raw, 53, "highpass")
    pitch = hz(nearest)
    if kind == PIANO:
        # Match the recorded piano's tuning to the organ within a few cents.
        spectrum = abs(np.fft.rfft(raw[:rate * 2], n=8 * rate))
        lo, hi = round(pitch * 7.86), round(pitch * 8.14)
        pitch = (lo + spectrum[lo:hi].argmax()) / 8
        raw = filtered(raw, 4200)
    x = np.arange(round(5.7 * SR)) * (hz(key) / pitch) * (rate / SR)
    tone = np.interp(x, np.arange(len(raw)), raw, right=0).astype(np.float32)
    strength = .48 if kind == PIANO else .79
    return tone * (strength / tone[:SR].std())


def pipe(key, t, lead=False):
    # Low fundamentals extend the organ beyond the sampled manual's range.
    phase = tau * hz(key) * t
    weight = .52 if key >= 48 else .28
    rank = np.sin(phase) + .23 * np.sin(phase * 2) + .13 * np.sin(phase * 3)
    if lead:
        rank += .18 * np.sin(phase * 2.003) + .05 * np.sin(phase * 4.006)
    return rank * (1 - weight) + recorded(ORGAN, key)[:len(t)] * weight


def bowed(key, t):
    """Small section with independent bow speeds, pitch drift and vibrato."""
    out = np.zeros_like(t)
    f = hz(key)
    for cents in (-8, -2, 3, 7):
        speed = rng.uniform(4.6, 5.8)
        offset = rng.uniform(0, tau)
        phase = tau * f * 2 ** (cents / 1200) * t + offset
        phase += .0007 * f * np.sin(tau * speed * t + offset) * smooth(t / .62)
        phase += .002 * f * np.sin(t * 3.2 + offset)
        voice = np.zeros_like(t)
        for h in range(1, 16):
            freq = f * h
            body = .84 + .64 * np.exp(-((freq - 490) / 190) ** 2)
            voice += (-1) ** (h + 1) * body / (h * (1 + (freq / 2600) ** 2)) * np.sin(phase * h)
        out += (.79 + .21 * np.sin(2.2 * t + offset)) * voice
    return out * .48 + .024 * noise(t, [800, 3200])


# Each measure has two slow beats subdivided in three. The middle gains
# momentum, then the reprise draws out the last few measures.
bars = [
    #           pedal    organ triad   piano voicing, low to high
    ("G2", "B3 D4 F#4", "G3 D4 F#4 A4 B4 D5"),
    ("B1", "F#3 B3 D4", "B2 F#3 B3 D4 F#4 A4"),
    ("D2", "A3 D4 E4",  "D3 A3 D4 E4 F#4 A4"),
    ("A1", "E3 A3 C#4", "A2 E3 B3 C#4 E4 A4"),
    ("G2", "D3 B3 D4",  "G3 B3 D4 F#4 A4 B4"),
    ("F#2","A3 D4 F#4", "F#3 A3 D4 E4 F#4 A4"),
    ("E2", "G3 B3 D4",  "E3 B3 D4 G4 A4 B4"),
    ("A1", "E3 A3 D4",  "A2 E3 B3 D4 E4 A4"),
]
bridge = [
    ("B1", "F#3 B3 D4", "B2 F#3 D4 E4 F#4 B4"),
    ("A2", "F#3 A3 D4", "A3 D4 E4 F#4 A4 D5"),
    ("G2", "G3 B3 D4",  "G3 D4 F#4 A4 B4 D5"),
    ("D2", "F#3 A3 D4", "D3 A3 D4 E4 F#4 A4"),
    ("E2", "G3 B3 E4",  "E3 B3 E4 G4 A4 B4"),
    ("B1", "F#3 B3 D4", "B2 F#3 B3 D4 F#4 A4"),
    ("Bb1","F3 Bb3 D4", "Bb2 F3 Bb3 D4 F4 A4"),
    ("C2", "G3 C4 E4",  "C3 G3 D4 E4 G4 C5"),
]
answer = [
    bars[0], bars[5], bars[6], bridge[0], bridge[6], bridge[7],
    ("D2", "A3 D4 F#4", "D3 A3 D4 F#4 A4 E5"),
    ("D2", "F#3 A3 E4", "D3 A3 E4 F#4 A4 D5"),
]
coda = [bars[6], bars[7], bars[2], bars[2]]
score = bars * 2 + bridge + answer + bars + coda
duration = np.interp(np.arange(len(score)), [0, 7, 15, 23, 29, 35, 40, 43],
                     [3.84, 3.7, 3.49, 3.36, 3.34, 3.69, 3.9, 4.65])
duration += rng.uniform(-.045, .045, len(score))
starts = np.r_[0., np.cumsum(duration)]
length = round(starts[-1] * SR)
dry = np.zeros((length, 2), dtype=np.float32)
send = np.zeros(length, dtype=np.float32)


def midi(note):
    return 12 * (int(note[-1]) + 1) + {
        "A": 9, "Bb": 10, "B": 11, "C": 0, "C#": 1, "D": 2,
        "E": 4, "F": 5, "F#": 6, "G": 7
    }[note[:-1]]


def mix(wave, start, level, pan, wet):
    first = max(0, round(start * SR))
    n = min(length - first, len(wave))
    if n <= 0:
        return
    part = wave[:n] * level
    angle = (1 + pan) * np.pi / 4
    dry[first:first+n, 0] += part * np.cos(angle)
    dry[first:first+n, 1] += part * np.sin(angle)
    send[first:first+n] += part * wet


def piano(bar, tick, note, weight, hold=3.8):
    start = starts[bar] + tick * duration[bar] / 6 + rng.normal(.024, .016)
    key = midi(note)
    t = clock(hold + .65)
    wave = recorded(PIANO, key)[:len(t)] * smooth((hold + .65 - t) / .65)
    mix(wave, start, weight * rng.uniform(.94, 1.04), (key - 61) * .014, .84)


def sustain(bar, note, weight, pan, voice="organ", beats=6, tick=0, swell=.72):
    start = starts[bar] + tick * duration[bar] / 6 + rng.uniform(0, .035)
    hold = duration[bar] * beats / 6
    release = .96 if voice == "strings" else .52
    t = clock(hold + release)
    wave = bowed(midi(note), t) if voice == "strings" else pipe(midi(note), t, voice == "lead")
    wave *= smooth(t / swell) * smooth((hold + release - t) / release)
    wave *= .85 + .15 * np.sin(t * np.pi / hold)
    mix(wave, start, weight, pan, .79)


def arrange():
    # The opening question returns more quietly after the organ solo.
    tune = [
        "0:F#4 1.9:A4 3.25:E5 5.45:D5",
        "1.35:B4 3.7:A4 5:F#4",
        "1:E4 3:D4 4.6:A4",
        "0:B4 3.5:C#5 4.65:A4",
        "0:F#4 1.9:A4 3.35:D5 5.4:B4",
        ".85:A4 3.1:E4",
        "0:G4 3.3:F#4 4.45:E4",
        ".25:D4 3.8:E4",
    ]
    for i, phrase in enumerate(tune):
        for item in phrase.split():
            tick, pitch = item.split(":")
            piano(i, float(tick) + .12, pitch, .55 if float(tick) < 4 else .39, 2.65)

    # A low unhurried ostinato gradually fills in the spaces between the notes.
    for bar, (root, chord, piano_keys) in enumerate(score):
        swell = np.interp(bar, [0, 7, 12, 16, 23, 28, 30, 32, 39, 42, 43],
                          [.40, .56, .79, .68, .97, 1, 1.06, .62, .48, .42, .08])
        chord = chord.split()
        keys = piano_keys.split()
        sustain(bar, root, .51 * swell, -.035, swell=.58)
        if bar >= 4 and bar < 40 and root.endswith("2"):
            sustain(bar, root[:-1] + "1", .2 * swell, .035, swell=1.12)
        for j, pitch in enumerate(chord):
            sustain(bar, pitch, (.137 + .018 * j) * swell, [.28, -.31, .13][j],
                    swell=.97 if bar < 8 else .54)
        if 3 <= bar < 42:
            for j, pitch in enumerate(chord):
                sustain(bar, pitch, .185 * swell, [.54, -.56, -.27][j], "strings", swell=1.48)
        if 8 <= bar < 32:
            sustain(bar, chord[0][:-1] + "4", .125 * swell, -.49, "strings", swell=1.13)

        if bar < 8:
            pattern = [0, 1, None, 2, None, None]
        elif bar < 16 or 32 <= bar < 36:
            pattern = [0, 1, 3, 2, 4, None]
        elif 16 <= bar < 32:
            pattern = [0, 1, 3, 2, 4, 1] if bar % 2 == 0 else [0, 1, 2, 4, 5, 3]
        elif bar < 40:
            pattern = [0, 1, None, 2, None, None]
        else:
            pattern = [0, None, 1] if bar < 43 else []
        for i, index in enumerate(pattern):
            if index is not None:
                weight = [.38, .28, .26, .35, .34, .25][i] * (.5 + swell * .62)
                piano(bar, i + .025 * (i % 3), keys[index], weight, 3.25 - i * .25)

        if 16 <= bar < 32:
            # Answer the lower ostinato on the offbeat.
            for i in ([1, 4] if bar < 22 or bar > 29 else [0, 1, 3, 4]):
                piano(bar, i + .53, keys[4 if i % 3 else 3], .145 * swell, 1.45)

    # Long-breathed organ lines above the piano, swelling into the borrowed
    # B-flat harmony, then resolving into the major tonic.
    cantus = [
        "B4 A4", "F#4", "A4 D5", "C#5", "E5 D5", "A4", "B4 G4", "A4",
        "F#4 A4", "D5", "B4 D5", "E5 F#5", "E5 D5", "B4", "A4 D5", "C5 G4",
        "B4 D5", "E5 A4", "G4 B4", "D5 F#5", "F5 D5", "E5 G5", "F#5 E5", "D5",
    ]
    for bar, notes in enumerate(cantus, 8):
        notes = notes.split()
        dynamics = np.interp(bar, [8, 13, 16, 24, 30, 31], [.21, .26, .22, .29, .32, .16])
        for i, pitch in enumerate(notes):
            tick = 3.6 * i
            beats = 3.6 if len(notes) == 2 and not i else 6 - tick
            sustain(bar, pitch, dynamics, -.16, "lead", beats, tick, .34)
            sustain(bar, pitch, dynamics * .46, .47, "strings", beats, tick, .83)
            if bar >= 20 or i == 0:
                piano(bar, tick + .04, pitch, dynamics * 1.36, beats * .57)

    for bar, phrase in enumerate([
        "F#4 A4 E5", "D5 B4 A4", "F#4 E4 D4", "C#4 E4 A4",
        "B4 D5 A4", "F#4 A4 E4", "B3 D4 G4", "E4 D4 A3",
        "G4 B4 F#4", "E4 A3", "D4 A4", "",
    ], 32):
        for i, note in enumerate(phrase.split()):
            piano(bar, [.12, 2.06, 3.42][i], note, [.46, .32, .38][i], 3.24)


def hall():
    # Independent left and right reflections and progressively darker tails.
    t = clock(6.8)
    tail = np.zeros_like(t)
    for band, seconds, gain in [([70, 440], 6.4, 1), ([440, 2400], 4.8, .86),
                                ([2400, 9200], 2.9, .49)]:
        diffuse = filtered(rng.standard_normal(len(t), dtype=np.float32), band, "bandpass")
        tail += gain * diffuse * np.exp(-6.91 * t / seconds)
    tail *= smooth((t - .038) / .16)
    tail /= np.sqrt(SR * 6.4 / 13.82)
    for delay, scale in [(.031, .23), (.046, -.17), (.061, .13), (.087, .09), (.107, -.07)]:
        tail[round(SR * (delay + rng.uniform(-.004, .004)))] += scale
    return signal.oaconvolve(send, tail)[:length]


def master():
    for channel in range(2):
        dry[:, channel] += hall() * .90
    mixdown = filtered(dry, 32, "highpass")
    fade = smooth(clock(4.8) / 4.8)
    mixdown[-len(fade):] *= fade[::-1, None]
    meter = loudness.Meter(SR)
    mixdown *= 10 ** ((-17.8 - meter.integrated_loudness(mixdown)) / 20)
    mixdown = .84 * np.tanh(mixdown / .84)
    print(f"{len(mixdown) / SR:.2f} s, {meter.integrated_loudness(mixdown):.1f} LUFS, "
          f"peak {20*np.log10(abs(mixdown).max()):.1f} dBFS")
    return np.rint(mixdown * 32767).astype(np.int16)


if __name__ == "__main__":
    output = Path(__file__).resolve().parents[1] / "public/assets/audio/afterlight.mp3"
    with TemporaryDirectory() as folder:
        cache = Path(argv[1]) if len(argv) > 1 else Path(folder)
        cache.mkdir(exist_ok=True, parents=True)
        arrange()
        wav = Path(folder) / "master.wav"
        wavfile.write(wav, SR, master())
        run(["lame", "--silent", "-V", "2", "--tt", "Afterlight",
             "--tl", "Shashwat Raj · Portfolio", wav, output], check=True)
