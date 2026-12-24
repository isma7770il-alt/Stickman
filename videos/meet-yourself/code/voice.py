"""Cuts the recordings into scenes and gives every scene its pauses.
Reads 05-voiceover/clips.json (the time of every word), writes code/timing.json (scenes, words, mouth) and
output/voice.wav. Usage: python voice.py"""
import json, os, subprocess, wave, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); V = os.path.dirname(H); R = 48000; LEAD = .08; TAIL = .16
# Silence before a scene, after it, and after one word of it (seconds).
PRE = {1: .35, 2: .5, 4: .5, 12: .7, 30: .3, 41: .3, 56: .9, 67: .3, 76: .3, 77: .5, 79: .7, 80: .5, 82: .4, 85: .5, 91: .3, 95: .5, 96: .7, 98: .4}
POST = {1: .5, 2: .1, 3: .45, 4: .6, 5: .5, 6: .7, 7: .5, 8: .8, 9: .7, 10: .3, 11: .6, 12: .7, 13: .5, 14: .5, 15: .9, 16: .4, 17: .8, 18: .5, 19: 1.3, 20: .7, 21: .6, 22: .8, 23: .5, 24: .4, 25: .5, 26: .6, 27: .6, 28: .3, 29: .7,
        30: .1, 31: .8, 32: .3, 33: 1.1, 34: .8, 35: .7, 36: 1.4, 37: .4, 38: 1.3, 39: .4, 40: 1.1, 41: .5, 42: 1.0, 43: 1.7, 44: .6, 45: .7, 46: .9, 47: 1.0, 48: .8, 49: .9, 50: .7, 51: .8, 52: 1.4, 53: 1.4, 54: 1.0,
        55: .4, 56: 1.0, 57: 1.2, 58: 2.4, 59: 1.0, 60: .8, 61: 1.3, 62: 1.2, 63: 2.2, 64: .9, 65: 1.8, 66: 1.8, 67: .2, 68: .2, 69: .4, 70: .4, 71: .5, 72: .4, 73: .5, 74: .4, 75: .5, 76: 1.2, 77: .9, 78: 1.0,
        79: .8, 80: 1.1, 81: 1.3, 82: .8, 83: 1.4, 84: 2.0, 85: .3, 86: .3, 87: .9, 88: 1.0, 89: 1.7, 90: 1.2, 91: 1.6, 92: .6, 93: 1.2, 94: 1.1, 95: 2.2, 96: .6, 97: 1.4, 98: 2.6}
GAP = {1: {'سنة!': .2}, 2: {'وحدة.': .3}, 4: {'المصعد.': .4}, 7: {'عليك.': .4}, 8: {'أنت؟': .3, 'أنت.': .35}, 9: {'مرات!': .25}, 12: {'المصعد.': .4}, 15: {'تضغطه.': .3, 'ليش؟': .4, 'يرد.': .3}, 17: {'عضلات؟': .3, 'بطنه…': .25}, 19: {'كيفهم؟': .7},
       20: {'واحد!': .5}, 21: {'اثنين!': .5, 'المطافي…': .25}, 22: {'ثلاثة!': .5, 'بشويش…': .5}, 30: {'أربعة!': .55}, 31: {'وتزحلق!': .3, 'كيك!': .25}, 33: {'لا!': .3}, 36: {'تبهت.': .3, 'شوي…': .4}, 40: {'وجهه.': .3, 'للجوال…': .4},
       41: {'خمسة!': .5}, 42: {'ستة!': .5, 'وجود…': .3}, 43: {'ناقص؟': .5}, 44: {'تسعة!': .35}, 45: {'عشرة!': .45}, 46: {'اثنعش!': .45, 'ودورها…': .3}, 47: {'فاضي؟': .5}, 48: {'خمستعش!': .45, 'جديدة…': .3}, 49: {'ستعش!': .45, 'الرمل…': .4}, 50: {'ثمنتعش!': .45}, 51: {'وعشرين!': .8, 'زين…': .3}, 52: {'بروحك.': .3, 'الرسالة.': .3}, 53: {'هالحزن؟': .5, 'شي…': .25}, 54: {'يلمع.': .5},
       55: {'لا!': .3, 'الباب…': .4}, 56: {'سكوت.': .9, 'زين.': .5}, 57: {'محطوط.': .4, 'صحنين.': .5}, 58: {'أبوك…': .4}, 60: {'مرات.': .25}, 61: {'عليه…': .5}, 62: {'رديت؟!': .6, 'أظن…': .3}, 63: {'ثواني.': .3, 'أسمعها:': .9, 'ولدي…': .3}, 64: {'تنقذه؟': .5, 'لا.': .3}, 65: {'صوته.': .5}, 66: {'وتفهم.': .4, 'عليها.': .4, 'والاسم…': .8},
       68: {'تطفي!': .3}, 69: {'فيه!': .3, 'وتتذكر…': .3}, 70: {'قوتك!': .35}, 72: {'المصعد!': .4}, 73: {'تنقزون!': .2, 'الثالثة…': .3}, 76: {'المصعد.': .4, 'ظلام.': .7}, 77: {'يدق.': .4}, 81: {'يبه…': .3, 'سامحني.': .3}, 83: {'قدامه.': .3}, 84: {'صوته.': .3, 'تشوفه.': .3, 'روح!': .6},
       85: {'يدقون.': .3, 'بعدين!': .25}, 87: {'رجلك،': .3, 'تأخرت…': .35}, 88: {'وتاكلون.': .4, 'محروق…': .3}, 89: {'الشاي.': .5}, 90: {'لك…': .3, 'ويحكي…': .4}, 91: {'اللمبة…': .4, 'وتطفيها.': .5}, 92: {'دق…': .2, 'ترد.': .4}, 93: {'العرس.': .2, 'الكيكة…': .3, 'يد…': .4}, 95: {'فاضي.': .8, 'فاضيين.': .6, 'مكالمة…': .3}, 96: {'رايح.': .4, 'مستعجل…': .3}, 97: {'بعدين.': .6, 'ولدي…': .4}, 98: {'وأنت؟': .5, 'بعدين؟': .8, 'عليه.': .5}}
def load(f):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', f'{V}/05-voiceover/audio/{f}', '-ac', '1', '-ar', str(R), '-f', 's16le', '-'], capture_output=True, check=True).stdout
    x = np.frombuffer(raw, np.int16) / 32768
    if f == 'father.mp3':  # he is heard through a telephone, softly
        q = np.fft.rfft(x); w = np.fft.rfftfreq(len(x), 1 / R); q *= 1 / (1 + (180 / np.maximum(w, 1)) ** 4) / (1 + (w / 5200) ** 6); x = np.fft.irfft(q, len(x)); x = x / abs(x).max()
    e = np.sqrt(np.convolve(x ** 2, np.ones(2400) / 2400, 'same')); return x * (.11 / np.sqrt((x[e > .02] ** 2).mean()))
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
out, tracks = [], []
for f, dur, scenes in json.load(open(V + '/05-voiceover/clips.json')):
    x, scenes = calm(load(f), scenes); e = np.convolve(x ** 2, np.ones(480) / 480, 'same')
    quiet = lambda a, b: (int(a * R) + int(np.argmin(e[int(a * R):max(int(b * R), int(a * R) + 1)]))) / R  # cut where nobody is speaking
    flat = [w for n, ws in scenes for w in ws]; cuts = [0.0] + [quiet(a[2] - .06, b[1] + .06) for a, b in zip(flat, flat[1:])] + [len(x) / R]; i = 0
    for n, ws in scenes:
        for w in GAP.get(n, {}): assert w in [q[0] for q in ws[:-1]], (n, w)
        s = [np.zeros(int((LEAD + PRE.get(n, 0)) * R))]; pos = len(s[0]) / R; words = []; j = 0
        while j < len(ws):  # pieces between two pauses are kept whole
            k = j
            while k < len(ws) - 1 and ws[k][0] not in GAP.get(n, {}): k += 1
            a, b = cuts[i + j], cuts[i + k + 1]; p = x[int(a * R):int(b * R)].copy(); q = int(.02 * R); p[:q] *= np.linspace(0, 1, q); p[-q:] *= np.linspace(1, 0, q)
            words += [[w, round(c - a + pos, 3), round(d - a + pos, 3)] for w, c, d in ws[j:k + 1]]; g = GAP.get(n, {}).get(ws[k][0], 0) if k < len(ws) - 1 else 0
            s += [p, np.zeros(int(g * R))]; pos += (len(p) + len(s[-1])) / R; j = k + 1
        i += len(ws); s = np.concatenate(s); d = round((max(words[-1][2], len(s) / R) + TAIL + POST.get(n, 0)) * 30) / 30
        s = np.pad(s, (0, max(0, round(d * R) - len(s))))[:round(d * R)]; out.append(dict(n=n, dur=round(d, 4), words=words)); tracks.append(s)
order = sorted(range(len(out)), key=lambda i: out[i]['n']); out = [out[i] for i in order]; tracks = [tracks[i] for i in order]; assert [s['n'] for s in out] == list(range(1, 99)); t = 0.0
for s in out: s['start'] = round(t, 4); t += s['dur']
y = np.concatenate(tracks); y *= min(1, .97 / abs(y).max()); rms = [np.sqrt((s[:len(s) // 1600 * 1600].reshape(-1, 1600) ** 2).mean(1)) for s in tracks]; ref = np.percentile(np.concatenate([r[r > .01] for r in rms]), 88)
for s, r in zip(out, rms): s['mouth'] = [round(float(v), 2) for v in np.convolve(np.clip(r / ref, 0, 1), [.2, .6, .2], 'same')]
json.dump(dict(scenes=out), open(f'{H}/timing.json', 'w'), ensure_ascii=False)
w = wave.open(f'{V}/output/voice.wav', 'wb'); w.setnchannels(1); w.setsampwidth(2); w.setframerate(R); w.writeframes((np.clip(y, -1, 1) * 32767).astype(np.int16).tobytes())
print(len(out), 'scenes', f'{int(t // 60)}:{t % 60:04.1f}', 'peak', round(float(abs(y).max()), 2)); print(' '.join(f"{s['n']}:{s['dur']:.1f}" for s in out))
