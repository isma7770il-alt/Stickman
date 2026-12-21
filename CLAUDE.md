# CLAUDE.md

## Project
AI Stickman Animation Studio: a browser app that turns Arabic stories
or narration audio into animated stickman videos. It must run in
Safari on iPad.

The full requirements are in `PROJECT_INSTRUCTIONS.md`. Read it before
any development work and follow it.

## Current status
- Stage 1 (Foundation) is complete: Arabic RTL shell, navigation between
  the 10 sections, projects saved in IndexedDB (create, open, edit,
  duplicate, delete), backup download and import.
- Next: Stage 2 (Character Studio), section 12 of `PROJECT_INSTRUCTIONS.md`.
- When a stage is finished, update `COMPLETED_STAGE` in `js/config.js`,
  this section, and the stage table in `README.md`.

## Code structure
Plain HTML, CSS and JavaScript ES modules. No build step, no dependencies.
- `index.html`: app shell. Entry script: `js/app.js` (boot, routing, menu).
- `js/config.js`: version, locale (Arabic-Indic digits), stage list.
- `js/sections.js`: the 10 sections, their routes and planned features.
- `js/storage/`: `db.js` (IndexedDB wrapper), `projects.js` (project
  schema, validation, backups), `persistence.js` (storage status).
- `js/ui/`: `dom.js` (`h()` element builder: never use innerHTML with
  user data), dialogs, toasts, icons, formatting, shared components.
- `js/views/`: one module per page.
- Project data has `schemaVersion`. When the structure changes, bump
  `SCHEMA_VERSION` and upgrade old data in `normalizeProject()`.
- All user-facing text is Arabic. Code and comments are English.

## Testing
- `tests/stage1.test.js`: Playwright end-to-end test with iPad sizes.
  How to run it is in the file header. Run it after every change.
- Playwright here uses Chromium, not Safari. Say so when reporting, and
  ask the user to confirm on a real iPad.

## Repository layout
- `PROJECT_INSTRUCTIONS.md`: master requirements for the app.
- `assets/audio/stickman-voice-sample.mp3`: 6.8-second ElevenLabs voice
  sample, useful for testing audio upload.
- `.claude/skills/stickman-master-studio/`: skill for video production
  (stories, scenes, prompts, voiceover, publishing).
- `brand/stiko/`: Stiko, the channel's narrator and hero: character card,
  expression sheet, voice settings, and `draw-stiko.js`.
- `videos/<name>/`: one folder per video, in the skill's numbered structure.
  `videos/snow-in-gulf/code/` draws, animates and encodes the first video;
  its `output/` folder is generated and not committed.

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
