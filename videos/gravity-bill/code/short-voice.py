"""Fits the Short to the recorded voice. Reads 05-voiceover/short-words.json (time of every word), writes
output/short-voice.wav and short-timing.json (shots, subtitles, cues for the action, mouth). Usage: python short-voice.py"""
import json, os, re, subprocess, wave, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); V = os.path.dirname(H); R = 48000
lines = json.load(open(V + '/05-voiceover/short-words.json'))
LEAD = .04; TAIL = [.12, .2, .08, .06, .06, .08, .1, .3, .08, .55]  # time for the picture after the words
CUES = [['وباقي'], ['تضحك…', 'لين'], ['تدفع', 'تشتري', 'اخترت'], ['وفوقك'], ['تمسك#2', 'تمسك#3', 'لين'], ['فتوعدها…'], ['ينقطع'], ['ما#2', 'وتترك'], ['أصابعها…'], ['الحلقة']]
os.makedirs(V + '/output', exist_ok=True)
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', V + '/05-voiceover/audio/short-take-1.mp3', '-ac', '1', '-ar', str(R), '-f', 's16le', '-'], capture_output=True, check=True).stdout
x = np.frombuffer(raw, np.int16).astype(float) / 32768; shots, out, t = [], [], 0
for i, ws in enumerate(lines):
    a = ws[0][1] if i == 0 else (lines[i - 1][-1][2] + ws[0][1]) / 2; b = ws[-1][2] if i == len(lines) - 1 else (ws[-1][2] + lines[i + 1][0][1]) / 2
    a = max(0, a); seg = x[int(a * R):int(b * R)].copy(); k = int(.008 * R); seg[:k] *= np.linspace(0, 1, k); seg[-k:] *= np.linspace(1, 0, k)
    d = round((LEAD + b - a + TAIL[i]) * 30) / 30; buf = np.zeros(int(round(d * R))); o = int(LEAD * R); buf[o:o + len(seg)] = seg[:len(buf) - o]; out.append(buf); off = LEAD - a
    ch, cur = [], []
    for w in ws:
        cur.append(w)
        if len(cur) >= 4 or re.search(r'[.؟!…:،]$', w[0]): ch.append(cur); cur = []
    if cur: ch.append(cur)
    m = []
    for c in ch:
        if m and len(c) == 1 and len(m[-1]) < 4 and not m[-1][-1][0].endswith(('.', '؟')): m[-1] += c
        else: m.append(c)
    caps = [dict(t=round(c[0][1] + off - .04, 3), d=0, text=' '.join(w[0] for w in c).strip('.،:')) for c in m]
    for j, c in enumerate(caps): c['d'] = round((caps[j + 1]['t'] if j + 1 < len(caps) else m[j][-1][2] + off + .35) - c['t'], 3)
    cue = []
    for q in CUES[i]: w, _, n = q.partition('#'); cue.append(round([z for z in ws if z[0] == w][int(n or 1) - 1][1] + off, 3))
    shots.append(dict(start=round(t, 4), dur=round(d, 4), cue=cue, captions=caps)); t += d
y = np.concatenate(out); f = R // 30; n = len(y) // f; e = np.sqrt((y[:n * f].reshape(n, f) ** 2).mean(1)); e = np.convolve(np.clip(e / (np.percentile(e, 92) + 1e-9), 0, 1), [.2, .6, .2], 'same')
json.dump(dict(shots=shots, mouth=[round(float(v), 2) for v in e]), open(H + '/short-timing.json', 'w'), ensure_ascii=False, indent=1)
w = wave.open(V + '/output/short-voice.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
print(len(shots), 'shots', round(t, 2), 's', [s['cue'] for s in shots])
