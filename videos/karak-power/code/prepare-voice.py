# Cuts the seven recorded takes (05-voiceover/audio/take-N.mp3) into one WAV per scene,
# at the silences listed in 05-voiceover/cuts.json, then writes timeline.json so the
# animation, the captions and Stiko's mouth follow the real voice.
# Usage: python3 -I prepare-voice.py
import json, os, subprocess

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
VO = os.path.join(ROOT, '05-voiceover')
WAV_DIR = os.path.join(ROOT, 'output', 'voice')
LEAD, TAIL = 0.3, 0.4                    # silence before and after each line
MIN_SCENE = 4.5
# Extra seconds after the words, where the picture needs time of its own.
EXTRA = {1: 1.1, 2: 0.5, 4: 0.3, 14: 0.5, 16: 0.3, 22: 0.3, 24: 0.3, 25: 1.4, 26: 1.2, 27: 0.8, 28: 0.7, 29: 0.6, 30: 0.9}

def duration(path):
    out = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True, check=True)
    return float(out.stdout)

def cut_one(take, start, end, gain, wav):
    af = 'afade=t=in:d=0.005,areverse,afade=t=in:d=0.01,areverse' + (f',volume={gain}dB' if gain else '')
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', os.path.join(VO, 'audio', take), '-ss', str(start), '-to', str(end),
                    '-af', af, '-ac', '1', '-ar', '44100', wav], check=True)

# A scene's voice: one piece of a take, or several pieces (and silent gaps) joined in order.
#   cuts.json: {"take", "from", "to"}  or  {"parts": [{"take", "from", "to", "gain"?}, {"gap": seconds}, ...]}
def cut(parts, wav):
    if len(parts) == 1:
        p = parts[0]
        return cut_one(p['take'], p['from'], p['to'], p.get('gain', 0), wav)
    pieces = []
    for k, p in enumerate(parts):
        piece = f'{wav[:-4]}-part{k}.wav'
        if 'gap' in p:
            subprocess.run(['ffmpeg', '-y', '-v', 'error', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', str(p['gap']), piece], check=True)
        else:
            cut_one(p['take'], p['from'], p['to'], p.get('gain', 0), piece)
        pieces.append(piece)
    inputs = sum((['-i', x] for x in pieces), [])
    subprocess.run(['ffmpeg', '-y', '-v', 'error', *inputs, '-filter_complex', f'concat=n={len(pieces)}:v=0:a=1', '-ac', '1', '-ar', '44100', wav], check=True)
    for x in pieces:
        os.remove(x)

def main():
    cuts = json.load(open(os.path.join(VO, 'cuts.json')))
    os.makedirs(WAV_DIR, exist_ok=True)
    durs, speech, voice, at = [], [], [], 0.0
    for i in range(1, len(cuts) + 1):
        c = cuts[str(i)]
        wav = os.path.join(WAV_DIR, f'scene-{i:02d}.wav')
        cut(c.get('parts', [c]), wav)
        L = duration(wav)
        d = round(max(MIN_SCENE, LEAD + L + TAIL + EXTRA.get(i, 0)), 2)
        durs.append(d); speech.append([LEAD, round(LEAD + L, 2)])
        voice.append({'file': os.path.relpath(wav, HERE), 'at': round(at + LEAD, 3)})
        at += d
    json.dump({'durations': durs, 'speech': speech, 'voice': voice}, open(os.path.join(HERE, 'timeline.json'), 'w'), indent=1)
    print(f'{len(durs)} scenes, {at:.1f} s ({int(at // 60)}:{at % 60:04.1f})')

if __name__ == '__main__':
    main()
