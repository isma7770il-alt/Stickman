# CLAUDE.md

## Project
AI Stickman Animation Studio: a browser app that turns Arabic stories
or narration audio into animated stickman videos. It must run in
Safari on iPad.

The full requirements are in `PROJECT_INSTRUCTIONS.md`. Read it before
any development work and follow it.

## Current status
- No application code yet.
- Next: Stage 1 (Foundation), section 12 of `PROJECT_INSTRUCTIONS.md`.

## Repository layout
- `PROJECT_INSTRUCTIONS.md`: master requirements for the app.
- `assets/audio/stickman-voice-sample.mp3`: 6.8-second ElevenLabs voice
  sample, useful for testing audio upload.
- `.claude/skills/stickman-master-studio/`: skill for video production
  (stories, scenes, prompts, voiceover, publishing).

## Working with the user
- Always reply in simple Arabic. The user is a beginner on an iPad.
- Ask one question at a time.
- Get the user's approval before every change, commit or push.
- Report only what was actually done and tested.
- Video content tasks: use the stickman-master-studio skill.
- App development: follow `PROJECT_INSTRUCTIONS.md`.

## Technical rules
- The app runs as static files in the browser (section 10).
- File names in English, without spaces.
- Never commit API keys or secrets.
- Never push to `main` without the user's approval.
