# Handover: making a 1-minute Minnu & Mittu video

As of 29 December 2026. This is for whoever makes the next episode, a person or a new Claude session. For the whole project, see [HANDOVER.md](HANDOVER.md).

**The result of one run:** `data/exports/minnu-episode-NN-<word>-title-at-end.mp4`, upright 1080 x 1920, 30 pictures a second, 70 seconds: a 60-second story, then the 10-second title with its jingle. The same episode is also a project in Toonloom, where it can be changed by hand.

## The short way

1. Open this project folder in Claude Code.
2. Send the storyboard file, for example `minnu_friends_episode_07_storyboard.md`, and a background picture if the place is new.
3. Claude uses the project skill `minnu-episode` and works through to the finished video.
4. Watch and listen to the video once before you post it.

The rest of this document says what happens on the way, and what to know when something goes wrong.

## Before you start

| Needed | Where |
|---|---|
| Node 22.12 or newer, and ffmpeg | on the PATH (now: Node 24.12, ffmpeg 9.0.2) |
| Toonloom | `npm install` once, then `npm start`, then http://localhost:5180 |
| ElevenLabs key, for the voices | `ELEVENLABS_API_KEY` in `.env` in this folder |
| Gemini key, only for checking the voices | `GEMINI_API_KEY` in `F:\Voleergo\cadence\.env` |
| Title video | `title-vid/long.mp4` |

Never copy, print or send the keys. The scripts read them by themselves.

**Two limits for voices.** The ElevenLabs account has a balance, and the key "Toonloom" has a credit limit of its own. If voices are refused although the account still has credits, raise the limit of the key on the ElevenLabs website (Developers, API keys). The user raised it on 29 December 2026. One episode needs about 1,300 credits.

## Rules the user has set

- **Every storyboard dialogue, word for word.** Do not leave lines out: long pauses make the film drag.
- **Voices always, and they must sound like small children.** Never raise a voice by computer; it sounds robotic.
- **No steady noise** such as wind or flowing water; it was heard as the sea. Music, birds and single sounds only.
- **Friends never overlap** or walk through each other.
- **Whoever holds a thing faces it**, with the paws on it. Balls roll briskly.
- **Title and jingle come after the story.** Subtitles are off.
- **Only characters from the folder `character-list`.** If a storyboard needs a new one, everything stops with "NEW CHARACTER NEEDED" and the user is asked. Nothing is made before their yes.
- **Minnu, Mittu, Kunju and Chikku lead.** Kathu, Kittu and Appu are switched off for now.
- **An independent agent verifies every finished video** before the title goes on (a report with VERDICT: PASS, or `finish.mjs` refuses). Real faults are corrected and the new file is verified again.
- **Never save over a project the user has changed.** `mampazhv` (Episode 01) and `olichu02` (Episode 02) are the user's own.

### The voices

| Friend | ElevenLabs voice (start of its id) |
|---|---|
| Minnu | Kavya (`bA58y3`) |
| Mittu | Vardan (`bBG9ww`) |
| Kunju | Munni (`VOGEEZ`) |
| Chikku | Adik M (`pt0Iai`) |
| Malu | Samitha (`OVkoEb`) |
| Storyteller | Sunaina (`8VTILy`) |

The user chose Mittu and Chikku and did not object to the others. The list the scripts use is in `data/episodes/olichukali/eleven/ep2.mjs`.

## Step by step

Run the commands in the project folder unless it says otherwise. The example is a made-up Episode 07 about a kite: short name `pattam`, project `pattam07`.

### 1. Plan

- Copy the storyboard to `storyboard/`.
- Add up the talk. If somebody speaks only now and then, make the film shorter rather than slow.
- List what Toonloom lacks: a place, a thing, a movement. `shared/catalog.mjs` shows what is there.
- Fix the order of the friends from left to right. It stays the same in every scene.

```
node .claude/skills/minnu-episode/scripts/new-episode.mjs pattam pattam07 "<title in Malayalam>" storyboard/<file>.md
```

### 2. Voices first

The spoken lines decide how long the scenes are. Add them to `data/episodes/common/lines.mjs`, then in `data/episodes/common`:

```
node say.mjs make pattam abc
node say.mjs check pattam abc
node fit.mjs pattam 1a 2c 3b
```

- `make` records three versions of each line and **spends credits**.
- `check` writes down what was said and judges the age of the voice.
- `fit` takes the versions you choose: `2c` is line 2, version c. Name all lines each time. `2c*1.1` is a tenth faster (stay under 1.15), and `2c@0.9-2.4` keeps only those seconds.

### 3. Add what is missing

Build new places, things and movements into Toonloom itself, with a button, so that they can be used without Claude too. `references/building.md` in the skill explains how. Then this must print nothing:

```
npx tsc --noEmit -p .
```

### 4. Scenes and sounds

Fill `sound.mjs` and `make.mjs` in `data/episodes/pattam`. Good examples are `data/episodes/vallam` and `data/episodes/pantu`. Then, in this order:

```
node data/episodes/pattam/sound.mjs
node data/episodes/pattam/make.mjs
```

`make.mjs` stops when voices overlap, when a friend cannot do a movement, or when the length is not 60 seconds.

### 5. Look at it before saving

Start a second copy of Toonloom, so that the user's own on port 5180 is left alone. Each of the last two commands keeps running, so give it a terminal of its own (Git Bash; in PowerShell set the port with `$env:PORT=5296` first).

```
node .claude/skills/minnu-episode/scripts/page.mjs on
PORT=5296 node server.mjs
node .claude/skills/minnu-episode/scripts/pictures.mjs <folder for the pictures>
```

Open http://127.0.0.1:5296 and run this in the page's console:

```js
(0,eval)(await (await fetch('/thumbs/page-tmp.txt?'+Date.now())).text());
window.pp = await load('pattam'); await snap('a', pp, [0,1.5,3,4.6,6], 300, 6);
```

It puts `a.jpg` into your folder. Look at every shot at its start and end, and at both sides of every cut. The list of usual faults is `references/lessons.md` in the skill. Mouths stay shut in these pictures; that is normal.

### 6. Save the video

```
node data/episodes/pattam/make.mjs save
```

If it says the project is already there, the user may have changed it: compare first, and only then use `save again`. Then in the page's console:

```js
saveAll(['pattam07'])
```

Now and then ask for `[prog, made]`. When it is done, `made` gives the path of the new video. Meanwhile change nothing outside `data/`, or the page reloads and the saving stops. Save two videos at the same time at most.

### 7. Second look

A fresh, independent agent checks the finished video against the storyboard and `lessons.md` and writes `data/episodes/<short>/checks/<video name>.md`, first line `VERDICT: PASS` or `VERDICT: FAIL`. Correct the real faults, save again and have the new file checked: step 8 refuses a video without a PASS. If only the sound changed, `data/episodes/resound.mjs` swaps it in seconds.

### 8. Title, last check, tidy up

```
node .claude/skills/minnu-episode/scripts/finish.mjs <saved video> 07-kite
node .claude/skills/minnu-episode/scripts/page.mjs off
```

Expect 1080 x 1920, 30 pictures a second, 70 seconds and no silent gap in the story. Listen to it once by ear. Then stop the two programs from step 5. Opening a new address for the first time makes a small project called "Minnu says hello"; it can be removed.

## What is done

All ten videos are in `data/exports`, each 70 seconds (Episode 07 has 115, Episode 08 has 80), with the title at the end.

| Episode | Video | Project | Scripts in `data/episodes` |
|---|---|---|---|
| 01 Mango | `minnu-episode-01-mango-title-at-end.mp4` | `mampazhe`; `mampazhv` is the user's own version | `mampazham` |
| 02 Hide and seek | `minnu-episode-02-hide-and-seek-title-at-end.mp4` | `olichu02` | `olichukali` |
| 03 Bubbles | `minnu-episode-03-bubbles-title-at-end.mp4` | `kumila03` | `kumilakal` |
| 04 Red ball | `minnu-episode-04-red-ball-title-at-end.mp4` | `pantu04` | `pantu` |
| 05 Rain | `minnu-episode-05-rain-title-at-end.mp4` | `mazha05` | `mazha` |
| 06 Boat | `minnu-episode-06-boat-title-at-end.mp4` | `vallam06` | `vallam` |
| 07 Butterfly (115 seconds) | `minnu-episode-07-butterfly-title-at-end.mp4` | `puzhu07` | `puzhu` |
| 08 Whose shadow (80 seconds) | `minnu-episode-08-shadow-title-at-end.mp4` | `nizhal08` | `nizhal` |
| 09 Mirror | `minnu-episode-09-mirror-title-at-end.mp4` | `kannad09` | `kannadi` |
| 10 Grandpa Fish's gift | `minnu-episode-10-gift-title-at-end.mp4` | `meenam10` | `meen` |
| 11 Mittu's echo | `minnu-episode-11-echo-title-at-end.mp4` | `dhwani11` | `dhwani` |
| 12 Kunju's little star | `minnu-episode-12-star-title-at-end.mp4` | `naksha12` | `nakshatram` |
| 13 Minnu's magic colour | `minnu-episode-13-colour-title-at-end.mp4` | `niram013` | `niram` |
| 14 Will it float | `minnu-episode-14-float-title-at-end.mp4` | `pongum14` | `pongumo` |

Episodes 01 and 02 were built before the shared kit. Copy from 03 to 06 instead.

## Still open

- **No backup.** The folder `data` (projects, voices, scripts and finished videos, about 6 GB) and `.env` are left out of git, and this project has no copy online. If this computer fails, they are gone. Copy `data`, `title-vid` and `ref-img` to another disk.
- **The work is committed on the branch `minnu-episodes`**, not yet merged into `main`.
- **The folder must stay at `F:\Voleergo\animation-maker`.** Many episode scripts have this address written in them.
- **Episodes 01 and 02 still have the old noise** that sounds like the sea, in their projects and `title-at-end` videos. The YouTube Shorts `minnu-short-01-mango.mp4` and `minnu-short-02-hide-and-seek.mp4` are clean.
- **Episode 04:** "അയ്യേ!" or "ഹായ്!" is still undecided.

## When something goes wrong

| What you see | What to do |
|---|---|
| `quota_exceeded` while making voices | The limit of the key is reached; see "Before you start". |
| "The computer ran out of memory" while saving | Reload the page, close other programs and save one video at a time. |
| The saved video is too short or shows a strange length | The save failed near its end. Ask the page for `made`, and save again. |
| Saving stopped halfway | A file outside `data/` was changed. Save again and wait until it is done. |
| Saving hangs at the last pictures and the file keeps growing | Repaired in Toonloom on 29 December 2026. Restart Toonloom if it has been running since before then. |
| "already there" | Nothing was overwritten. Compare, or choose a new name. |

## Where to read more

- `.claude/skills/minnu-episode/SKILL.md`: the whole way, as Claude follows it
- `.claude/skills/minnu-episode/references/building.md`: scenes, cameras, sounds, new places and things
- `.claude/skills/minnu-episode/references/lessons.md`: the faults to look for; add new ones here
- `.claude/skills/minnu-episode/references/wide.md`: long horizontal films for YouTube
- `README.md`: Toonloom itself
