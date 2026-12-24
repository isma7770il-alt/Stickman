"""Cuts the recordings into scenes and gives every scene its pauses (for knocks and surprises).
Reads 05-voiceover/clips.json (the time of every word), writes code/timing.json (scenes, words, mouth) and
output/voice.wav. Usage: python voice.py          (the episode)
       python voice.py short    (the Short: short-clips.json, short-timing.json, short-voice.wav)"""
import json, os, subprocess, sys, wave, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); V = os.path.dirname(H); R = 48000; LEAD = .08; TAIL = .16
PRE = {1: .9, 30: .7, 11: 1.5, 12: .95, 13: .95, 14: 1.0, 27: .4}  # 11 to 14: a knock, then the door opens, then things come in
POST = {1: .5, 2: .4, 3: .9, 4: .3, 5: .5, 6: .2, 7: .6, 8: .4, 9: .4, 10: .5, 11: .4, 12: .2, 13: .8, 14: .5, 15: .2, 17: .7, 18: .3, 19: .4, 20: 1.0, 21: .4, 22: .5, 23: .3, 24: .5, 25: .8,
        26: .9, 27: 1.4, 28: .4, 29: .6, 30: 1.7, 31: 1.8, 32: .7, 33: .7, 34: .3, 35: 1.4, 36: 1.6, 37: .4, 38: .7, 39: 1.8, 40: 1.4, 41: .9, 42: .8, 43: 2.2}
GAP = {1: {'يدق.': .5}, 3: {'المقبض…': .4, 'لحظة!': .35, 'السالفة.': .9}, 5: {'يدق.': .8, 'أحد.': .4, 'تحت…': .3}, 6: {'الباب.': .2, 'يدق!': .55, 'تفتح:': 1.1}, 7: {'يدق!': .66, 'وحدة.': .7, 'السيارة.': .7}, 11: {'قلم!': .5}, 13: {'وفلوس!': .3},
       15: {'ينضرب!': .6}, 16: {'الشباك!': .35, 'الدرج!': .35, 'الثلاجة!': .5}, 19: {'الشباك…': .5, 'حمرا:': .2}, 20: {'برا.': .35}, 22: {'الباب،': .7, 'مواء.': 1.3, 'مشمش!': .4}, 23: {'الباب.': .6}, 24: {'يعتذر…': .5},
       25: {'وتضحكون…': .3}, 26: {'الباب،': .7, 'ضحكة.': 1.9}, 27: {'الليل.': .9, 'وفجأة…': .3}, 28: {'بطاقة:': .3}, 38: {'تروحين.': .5, 'وتأشر…': .3}, 39: {'عشانها:': .8}, 41: {'الباب.': .3, 'الشراب.': .5}, 42: {'سنة.': 1.1, 'ألو؟': .5}, 43: {'الليلة…': .2}}
SHORT = 'short' if sys.argv[1:] == ['short'] else ''; NAME = 'short-' if SHORT else ''
if SHORT:
    PRE = {1: .6}; POST = {1: 0, 2: .1, 3: .15, 4: .2, 5: .2, 6: .5, 7: .4, 8: .8, 9: .3, 10: .2, 11: .8}
    GAP = {1: {'يدق.': .45}, 6: {'الباب،': .5, 'ضحكة.': 1.15}, 7: {'سكون.': .5}, 8: {'تفتح…': .6}, 10: {'تحضنها.': .5}}
def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{V}/05-voiceover/audio/{f}', '-ac', '1', '-ar', str(R), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.int16) / 32768; e = np.sqrt(np.convolve(x ** 2, np.ones(2400) / 2400, 'same')); return x * (.11 / np.sqrt((x[e > .02] ** 2).mean()))
out, tracks, t = [], [], 0.0
def calm(x, scenes, keep=.30):
    # A steady flow: silences inside the recording longer than `keep` are shortened, and the words move with them.
    h = R // 100; e = np.sqrt((x[:len(x) // h * h].reshape(-1, h) ** 2).mean(1)); q = e < .004; cut = []; a = None
    for i in range(len(q) + 1):
        if i < len(q) and q[i]: a = i if a is None else a
        elif a is not None:
            if (i - a) / 100 > keep: cut.append((a / 100 + keep * .55, i / 100 - keep * .45))
            a = None
    at = lambda t: t - sum(min(max(t - p, 0), b - p) for p, b in cut); k = np.ones(len(x), bool); y = x.copy(); f = int(.012 * R)
    for p, b in cut: i, j = int(p * R), int(b * R); k[i:j] = False; y[max(0, i - f):i] *= np.linspace(1, 0, f)[-min(i, f):]; y[j:j + f] *= np.linspace(0, 1, f)[:len(y[j:j + f])]
    return y[k], [[n, [[w, at(s), at(d)] for w, s, d in ws]] for n, ws in scenes]
KEEP = {3: .9, 37: .9, 30: 1.3, 31: 1.3, 35: 1.6, 36: 2.6, 39: 1.4, 40: 1.0, 43: 1.8, 27: 1.0}; POST = {n: p if SHORT else KEEP.get(n, round(p * .5, 2)) for n, p in POST.items()}
if not SHORT:
    GAP = {n: {w: round(g * (.9 if w in ('يدق.', 'يدق!', 'ضحكة.', 'سنة.', 'عشانها:') or w.startswith('الباب') else .5), 2) for w, g in d.items() if (n, w) not in ((20, 'برا.'), (6, 'الباب.'), (43, 'الليلة…'))} for n, d in GAP.items()}
if not SHORT: GAP[20] = {'برا.#': .5}
for f, dur, scenes in json.load(open(V + f'/05-voiceover/{NAME}clips.json')):
    x, scenes = calm(load(f), scenes); e = np.convolve(x ** 2, np.ones(480) / 480, 'same')
    quiet = lambda a, b: (int(a * R) + int(np.argmin(e[int(a * R):max(int(b * R), int(a * R) + 1)]))) / R  # cut where nobody is speaking
    for n, ws in scenes:  # the second «برا.» of scene 20 is held, so the umbrella has time to fly out
        if n == 20 and not SHORT: [w for w in ws if w[0] == 'برا.'][1][0] = 'برا.#'
    flat = [(n, w) for n, ws in scenes for w in ws]; size = [len(ws) for n, ws in scenes]; cuts = [0.0]
    for (n, a), (m, b) in zip(flat, flat[1:]): cuts.append(quiet(a[2] - .06, b[1] + .06))
    cuts.append(len(x) / R); i = 0
    for (n, ws), many in zip(scenes, size):
        if n == 36 and not SHORT: ws = ws[:[w[0] for w in ws].index('والبيت')]  # «والبيت المليان… مو زحمة» was heard as «the house is empty»
        s = [np.zeros(int((LEAD + PRE.get(n, 0)) * R))]; pos = len(s[0]) / R; words = []; j = 0
        while j < len(ws):  # pieces between two pauses are kept whole
            k = j
            while k < len(ws) - 1 and ws[k][0] not in GAP.get(n, {}): k += 1
            a, b = cuts[i + j], cuts[i + k + 1]; p = x[int(a * R):int(b * R)].copy(); q = int(.02 * R); p[:q] *= np.linspace(0, 1, q); p[-q:] *= np.linspace(1, 0, q)
            words += [[w.rstrip('#'), round(c - a + pos, 3), round(d - a + pos, 3)] for w, c, d in ws[j:k + 1]]; g = GAP.get(n, {}).get(ws[k][0], 0) if k < len(ws) - 1 else 0
            s += [p, np.zeros(int(g * R))]; pos += (len(p) + len(s[-1])) / R; j = k + 1
        i += many; s = np.concatenate(s); d = round((max(words[-1][2], len(s) / R) + TAIL + POST.get(n, 0)) * 30) / 30
        s = np.pad(s, (0, max(0, round(d * R) - len(s))))[:round(d * R)]; out.append(dict(n=n, start=round(t, 4), dur=round(d, 4), words=words)); tracks.append(s); t += d
y = np.concatenate(tracks); rms = [np.sqrt((s[:len(s) // 1600 * 1600].reshape(-1, 1600) ** 2).mean(1)) for s in tracks]; ref = np.percentile(np.concatenate([r[r > .01] for r in rms]), 88)
for s, r in zip(out, rms): s['mouth'] = [round(float(v), 2) for v in np.convolve(np.clip(r / ref, 0, 1), [.2, .6, .2], 'same')]
for s, x in zip(out, tracks):  # a word marked after its own sound starts where the word before it ends
    for p, q in zip(s['words'], s['words'][1:]):
        if abs(x[int(q[1] * R):int(q[2] * R) + 1]).max() < .03 and q[1] - p[2] > .15: q[1] = p[2]; q[2] = max(q[1] + .3, q[2] - .2)
json.dump(dict(scenes=out), open(f'{H}/{NAME}timing.json', 'w'), ensure_ascii=False)
w = wave.open(f'{V}/output/{NAME}voice.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
print(len(out), 'scenes', f'{int(t // 60)}:{t % 60:04.1f}', 'peak', round(float(abs(y).max()), 2)); print(' '.join(f"{s['n']}:{s['dur']:.1f}" for s in out))
