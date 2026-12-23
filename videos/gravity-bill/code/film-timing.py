"""Times for the long episode, from 01-script/script.md. Until a scene's voice is recorded its word times are estimated
at Stiko's speaking speed. Usage: python film-timing.py   (writes film-timing.json)"""
import json, os, re
H = os.path.dirname(os.path.abspath(__file__)); V = os.path.dirname(H); RATE = 2.03; LEAD, TAIL = .06, .16
EXTRA = {1: 1.0, 3: 1.6, 5: 1.6, 7: .8, 9: 1.0, 11: .8, 12: 1.0, 14: 1.2, 15: 1.2, 16: .8, 18: 1.0, 19: 1.2, 78: 3.1}  # pictures that need a moment
md = open(V + '/01-script/script.md').read(); md = md[md.index('# الحلقة الكاملة'):md.index('# الشورتس')]
rec = V + '/05-voiceover/film-words.json'; rec = json.load(open(rec)) if os.path.exists(rec) else {}
out, t = [], 0
for n, line in enumerate(re.findall(r'^🎙️ (.+)$', md, re.M), 1):
    if str(n) in rec: ws = rec[str(n)]; end = ws[-1][2]
    else:
        w = line.split(); cost = [len(re.sub(r'\W', '', x)) + 1.5 + (3.5 if re.search(r'[.؟!…]$', x) else 1.8 if re.search(r'[،:]$', x) else 0) for x in w]
        k = (len(w) / RATE) / sum(cost); a = LEAD; ws = []
        for x, c in zip(w, cost): ws.append([x, round(a, 3), round(a + c * k * .85, 3)]); a += c * k
        end = a
    d = round((end + TAIL + EXTRA.get(n, 0) * .55) * 30) / 30; out.append(dict(n=n, start=round(t, 4), dur=round(d, 4), recorded=str(n) in rec, words=ws)); t += d
json.dump(dict(scenes=out), open(H + '/film-timing.json', 'w'), ensure_ascii=False); print(len(out), 'scenes', f'{int(t // 60)}:{t % 60:04.1f}', 'part 1 ends', round(out[18]['start'] + out[18]['dur'], 1))
