"""Fits the long episode to the recorded voice. Reads 05-voiceover/film-clips.json (the time of every word in every recording),
writes 05-voiceover/film-words.json, film-timing.json, film-mouth.json (how open the mouth is, 30 a second) and
output/part1-voice.wav to part5-voice.wav. Usage: python film-voice.py"""
import json, os, subprocess, sys, wave, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); V = os.path.dirname(H); R = 48000; LEAD = .06
PARTS = [(1, 19), (20, 30), (31, 50), (51, 63), (64, 78)]
def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{V}/05-voiceover/audio/{f}', '-ac', '1', '-ar', str(R), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.int16) / 32768; e = np.sqrt(np.convolve(x ** 2, np.ones(2400) / 2400, 'same')); return x * (.11 / np.sqrt((x[e > .02] ** 2).mean()))  # the same loudness in every recording
words, cut = {}, {}
for f, dur, scenes in json.load(open(V + '/05-voiceover/film-clips.json')):
    x = load(f); e = np.convolve(x ** 2, np.ones(480) / 480, 'same')
    def quiet(a, b): a, b = int(a * R), int(b * R); return (a + int(np.argmin(e[a:b]))) / R  # cut where nobody is speaking
    edges = [0.0] + [quiet(p[1][-1][2] - .05, q[1][0][1] + .05) for p, q in zip(scenes, scenes[1:])] + [len(x) / R]
    for (n, ws), a, b in zip(scenes, edges, edges[1:]):
        k = int(.006 * R); s = x[int(a * R):int(b * R)].copy(); s[:k] *= np.linspace(0, 1, k); s[-k:] *= np.linspace(1, 0, k)
        g = np.ones(len(s))  # a word said too quietly comes up to the others (15 dB at the most)
        for w, p, q in ws:
            i, j = int((p - a - .02) * R), int((q - a + .04) * R); i = max(i, 0); z = s[i:j]; m = len(z) // 480
            pk = np.sqrt((z[:m * 480].reshape(m, 480) ** 2).mean(1)).max() if m else 1; g[i:j] = np.maximum(g[i:j], np.clip(.075 / max(pk, 1e-5), 1, 5.6))
        s *= np.convolve(np.pad(g, 1200, 'edge'), np.ones(2401) / 2401, 'valid')
        cut[n] = s; words[n] = [[w, round(p - a + LEAD, 3), round(q - a + LEAD, 3)] for w, p, q in ws]
# Lines recorded again later (film-fixes.json): the scene keeps its words up to "keep", then these pieces follow.
for n, fix in json.load(open(V + '/05-voiceover/film-fixes.json')).items():
    n = int(n); x = load(fix['file']); old = [w for w in words[n]]; i = [w[0] for w in old].index(fix['keep']) + 1 if fix['keep'] else 0
    s = cut[n][:int((old[i - 1][2] - LEAD + .02) * R)].copy() if i else np.zeros(0); ws = old[:i]
    if i: k = int(.03 * R); s[-k:] *= np.linspace(1, 0, k)
    for j, (a, b, pw) in enumerate(fix['pieces']):
        y = x[int(a * R):int(b * R)].copy(); k = int(.01 * R); y[:k] *= np.linspace(0, 1, k); y[-k:] *= np.linspace(1, 0, k)
        if j: s = np.concatenate([s, np.zeros(int(fix['pause'] * R))])
        o = len(s) / R - a + LEAD; ws = ws + [[w, round(p + o, 3), round(q + o, 3)] for w, p, q in pw]; s = np.concatenate([s, y])
    cut[n], words[n] = s, ws
json.dump(words, open(V + '/05-voiceover/film-words.json', 'w'), ensure_ascii=False); subprocess.run([sys.executable, H + '/film-timing.py'], check=True)
T = {s['n']: s for s in json.load(open(H + '/film-timing.json'))['scenes']}; ref = np.percentile(np.concatenate([np.sqrt((s[:len(s) // 1600 * 1600].reshape(-1, 1600) ** 2).mean(1)) for s in cut.values()]), 92); mouth = {}
for i, (a, b) in enumerate(PARTS, 1):
    t0 = T[a]['start']; y = np.zeros(int((T[b]['start'] + T[b]['dur'] - t0) * R) + R)
    for n in range(a, b + 1):
        o = int((T[n]['start'] - t0 + LEAD) * R); y[o:o + len(cut[n])] += cut[n]; assert LEAD + len(cut[n]) / R < T[n]['dur'] + .15, n
        s = np.concatenate([np.zeros(int(LEAD * R)), cut[n]]); m = np.sqrt((s[:len(s) // 1600 * 1600].reshape(-1, 1600) ** 2).mean(1)); mouth[n] = [round(float(v), 2) for v in np.convolve(np.clip(m / ref, 0, 1), [.2, .6, .2], 'same')]
    y = y[:-R]; w = wave.open(f'{V}/output/part{i}-voice.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes()); print('part', i, round(len(y) / R, 1), 's, peak', round(float(abs(y).max()), 2))
json.dump(mouth, open(H + '/film-mouth.json', 'w'))
