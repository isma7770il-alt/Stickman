# Records the narration with ElevenLabs, one clip per scene, then writes timeline.json
# so the video and the captions follow the real voice.
# The API key is never read here: the session's network proxy adds it to requests
# to api.elevenlabs.io. Usage: python3 -I tts.py [--voice-name "صوت ستيك مان"]
import json, os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
API = 'https://api.elevenlabs.io/v1'
VOICE_NAME = sys.argv[sys.argv.index('--voice-name') + 1] if '--voice-name' in sys.argv else 'صوت ستيك مان'
MODEL = 'eleven_v4'
# Said before every line but not spoken: Gulf accent, talking casually like to a friend.
STYLE = '[strong Gulf Arabic accent] [casually] '
SETTINGS = {'stability': 0.5, 'similarity_boost': 0.75}      # the voice's saved settings
MP3_DIR = os.path.join(ROOT, '05-voiceover', 'audio')
WAV_DIR = os.path.join(ROOT, 'output', 'voice')
# Shortest length each scene needs for its animation, in seconds.
MIN_SCENE = [4.5, 4.5, 5.2, 7.2, 7.5, 5.5, 7.2, 3.9, 9.0, 6.0]
LEAD, TAIL = 0.25, 0.45                                         # silence before and after each line

def call(args, out=None):
    cmd = ['curl', '-sS', '--max-time', '120', '-w', '%{http_code}'] + (['-o', out] if out else []) + args
    r = subprocess.run(cmd, capture_output=True, text=True)
    return r.stdout[-3:], (r.stdout[:-3] if not out else '')

def find_voice():
    code, body = call([f'{API}/voices'])
    if code != '200': sys.exit(f'voices request failed: {code} {body[:200]}')
    voices = json.loads(body)['voices']
    for v in voices:
        if v['name'].strip() == VOICE_NAME: return v['voice_id']
    for v in voices:
        if 'ستيك' in v['name']: return v['voice_id']
    sys.exit('voice not found. Names: ' + ', '.join(v['name'] for v in voices if v.get('category') != 'premade'))

def duration(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', path], capture_output=True, text=True)
    return float(r.stdout.strip())

def main():
    lines = open(os.path.join(ROOT, '05-voiceover', 'voiceover.txt'), encoding='utf-8').read().strip().split('\n\n')
    os.makedirs(MP3_DIR, exist_ok=True); os.makedirs(WAV_DIR, exist_ok=True)
    voice = find_voice()
    for i, text in enumerate(lines):
        mp3 = os.path.join(MP3_DIR, f'scene-{i + 1:02d}.mp3')
        body = {'text': STYLE + text.strip(), 'model_id': MODEL, 'voice_settings': SETTINGS}
        code, _ = call(['-X', 'POST', f'{API}/text-to-speech/{voice}?output_format=mp3_44100_128',
                        '-H', 'Content-Type: application/json', '--data-binary', json.dumps(body, ensure_ascii=False)], out=mp3)
        if code != '200': sys.exit(f'scene {i + 1}: request failed with {code}: {open(mp3, errors="ignore").read()[:300]}')
        wav = os.path.join(WAV_DIR, f'scene-{i + 1:02d}.wav')
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', mp3, '-ac', '1', '-ar', '44100', wav], check=True)
        print(f'scene {i + 1}: {duration(wav):.2f}s')
    write_timeline()

def write_timeline():
    durs, speech, voice, at = [], [], [], 0.0
    for i in range(10):
        wav = os.path.join(WAV_DIR, f'scene-{i + 1:02d}.wav')
        L = duration(wav)
        d = round(max(MIN_SCENE[i], LEAD + L + TAIL), 2)
        durs.append(d); speech.append([LEAD, round(LEAD + L, 2)])
        voice.append({'file': os.path.relpath(wav, HERE), 'at': round(at + LEAD, 3)})
        at += d
    json.dump({'durations': durs, 'speech': speech, 'voice': voice}, open(os.path.join(HERE, 'timeline.json'), 'w'), indent=1)
    print('total', round(sum(durs), 2), 's')

if __name__ == '__main__':
    write_timeline() if '--timeline-only' in sys.argv else main()
