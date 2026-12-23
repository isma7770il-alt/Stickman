"""Fits the Short to the recorded voice. Reads 05-voiceover/short-words.json and film-clips.json (time of every word), writes
output/short-voice.wav and short-timing.json (shots, subtitles, cues for the action, mouth). Usage: python short-voice.py"""
import json, os, re, subprocess, wave, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); V = os.path.dirname(H); R = 48000
A = V + '/05-voiceover/audio/'; TAKE = json.load(open(V + '/05-voiceover/short-words.json')); LONG = {n: w for n, w in json.load(open(V + '/05-voiceover/film-clips.json'))[0][2]}
LEAD = .04; TAIL = [.06, .16, .08, .06, .06, .06, .1, .2, .06, .8]  # time for the picture after the words
# Every shot is one or more pieces of a recording: (file, words). The hook and the last line come from the episode's own recording.
ep = lambda n, i, j: ('episode-01.mp3', LONG[n][i:j]); me = lambda i, a=0, b=None: ('short-take-1.mp3', TAKE[i][a:b])
NEW = json.load(open(V + '/05-voiceover/film-fixes.json'))['3']['pieces'][0][2]
find = lambda n, w: [z[0].strip('.،؟!…:') for z in LONG[n]].index(w)
SHOTS = [[ep(1, 0, find(1, 'ثواني') + 1), ep(3, find(3, 'مين'), find(3, 'بطة') + 1)]] + [[me(i)] for i in range(1, 9)] + [[me(9, 0, 4), ('episode-14.mp3', NEW), me(9, 4)]]
os.makedirs(V + '/output', exist_ok=True)
def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', A + f, '-ac', '1', '-ar', str(R), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.int16) / 32768; e = np.sqrt(np.convolve(x ** 2, np.ones(2400) / 2400, 'same')); return x * (.11 / np.sqrt((x[e > .02] ** 2).mean()))
SRC = {f: load(f) for f in ('short-take-1.mp3', 'episode-01.mp3', 'episode-14.mp3')}; shots, out, t = [], [], 0
def piece(f, ws):
    """The sound of these words, cut in the quietest place around them, and their times inside it."""
    x = SRC[f]; e = np.convolve(x ** 2, np.ones(480) / 480, 'same'); end = len(x) / R
    q = lambda a, b: end if b >= end else (int(max(a, 0) * R) + int(np.argmin(e[int(max(a, 0) * R):int(b * R)]))) / R
    a, b = q(ws[0][1] - .1, ws[0][1] + .03) if ws[0][1] > .3 else 0, q(ws[-1][2] - .04, ws[-1][2] + .1); y = x[int(a * R):int(b * R)].copy(); k = int(.01 * R); y[:k] *= np.linspace(0, 1, k); y[-k:] *= np.linspace(1, 0, k)
    return y, [[w, p - a, z - a] for w, p, z in ws]
for i, ps in enumerate(SHOTS):
    seg, ws = [np.zeros(int(LEAD * R))], []
    for j, (f, w) in enumerate(ps):
        if j: seg.append(np.zeros(int(.07 * R)))
        o = sum(map(len, seg)) / R; y, w = piece(f, w); seg.append(y); ws += [[z, p + o, q + o] for z, p, q in w]
    seg = np.concatenate(seg); d = round((len(seg) / R + TAIL[i]) * 30) / 30; buf = np.zeros(int(round(d * R))); buf[:len(seg)] = seg[:len(buf)]; out.append(buf); off = 0
    ch, cur = [], []
    stop = lambda w: re.search(r'[.؟!…:،]$', w[0])
    for j, w in enumerate(ws):
        cur.append(w)
        if len(cur) >= 4 and not (j + 1 < len(ws) and stop(ws[j + 1])) or re.search(r'[.؟!…:،]$', w[0]): ch.append(cur); cur = []
    if cur: ch.append(cur)
    m = []
    for c in ch:
        if m and len(c) == 1 and len(m[-1]) < 4 and not m[-1][-1][0].endswith(('.', '؟')): m[-1] += c
        else: m.append(c)
    caps = [dict(t=round(c[0][1] + off - .04, 3), d=0, text=' '.join(w[0] for w in c).strip('.،:')) for c in m]
    for j, c in enumerate(caps): c['d'] = round((caps[j + 1]['t'] if j + 1 < len(caps) else m[j][-1][2] + off + .35) - c['t'], 3)
    shots.append(dict(start=round(t, 4), dur=round(d, 4), words=[[w, round(p, 3), round(q, 3)] for w, p, q in ws], captions=caps)); t += d
y = np.concatenate(out); f = R // 30; n = len(y) // f; e = np.sqrt((y[:n * f].reshape(n, f) ** 2).mean(1)); e = np.convolve(np.clip(e / (np.percentile(e, 92) + 1e-9), 0, 1), [.2, .6, .2], 'same')
json.dump(dict(shots=shots, mouth=[round(float(v), 2) for v in e]), open(H + '/short-timing.json', 'w'), ensure_ascii=False, indent=1)
w = wave.open(V + '/output/short-voice.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
print(len(shots), 'shots', round(t, 2), 's')
