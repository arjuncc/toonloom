# Handover: Toonloom and the show "Minnu & Mittu"

As of 29 December 2026. This is for whoever takes over the project, a person or a new Claude session. It covers everything: the program, the show, the finished videos, the rules, and what is still open.

To make the next 1-minute episode, read [HANDOVER-1-minute-video.md](HANDOVER-1-minute-video.md) as well. It has every step.

**Contents**

1. [The project in short](#1-the-project-in-short)
2. [Do these first](#2-do-these-first)
3. [Starting Toonloom](#3-starting-toonloom)
4. [The show and its characters](#4-the-show-and-its-characters)
5. [Rules the user has set](#5-rules-the-user-has-set)
6. [Finished videos](#6-finished-videos)
7. [Where everything is](#7-where-everything-is)
8. [How Toonloom works inside](#8-how-toonloom-works-inside)
9. [How a video is made](#9-how-a-video-is-made)
10. [Voices, keys and credits](#10-voices-keys-and-credits)
11. [Changing Toonloom safely](#11-changing-toonloom-safely)
12. [Posting on YouTube and Instagram](#12-posting-on-youtube-and-instagram)
13. [Still open](#13-still-open)
14. [When something goes wrong](#14-when-something-goes-wrong)
15. [Where to read more](#15-where-to-read-more)

---

## 1. The project in short

There are two things in this folder:

- **Toonloom**, a program that makes 2D cartoons and saves them as MP4 videos. It runs in the browser, on this computer only. Making and saving videos uses no AI and costs nothing.
- **The show "Minnu & Mittu"** (മിന്നുവും മിട്ടുവും), a Malayalam cartoon for children up to 5, made with Toonloom.

So far there are six 1-minute episodes, three YouTube Shorts, and a YouTube film about a missing rainbow in a short and a long version.

Two aims of the user guide the work:

- They want to make videos **themselves, without AI**. So a new place, thing or movement is built into Toonloom with a button, never as a trick for one film.
- The show should feel like **four little friends playing**, not characters who teach lessons.

## 2. Do these first

1. **Make a backup.** `data` (6.3 GB: projects, voices, episode scripts, videos) and `.env` are not in git, and the project has no copy online. If this disk fails, they are gone. Copy the whole folder `F:\Voleergo\animation-maker` to another disk; `node_modules` can be left out.
2. **Restart Toonloom once.** The one running on port 5180 was started on 25 December. A repair of 29 December, for videos that hang at the end of saving, works only after a restart.
3. **Merge the branch.** All work up to 29 December 2026 is committed on the branch `minnu-episodes`; `main` still has the older state. Merge it when the user agrees. Commit later work only when the user asks.
4. **Watch the space on drive C.** It is 97% full, with about 6.6 GB free. Joining long films and the browser both use C for temporary files.

## 3. Starting Toonloom

Needed: Node 22.12 or newer and ffmpeg, both on the PATH. This computer has Node 24.12 and ffmpeg 9.0.2.

```
npm install
npm start
```

`npm install` is needed only the first time. Then open http://localhost:5180.

- **Every change is saved at once** into the open project. To try something out, make a new project first.
- **A second copy**, for tests and for saving videos, leaves the user's own alone. In Git Bash:

  ```
  PORT=5296 node server.mjs
  ```

  It also uses the next port number, here 5297. In PowerShell, set the port with `$env:PORT=5296` first.
- Opening a new address for the first time makes a small project called "Minnu says hello". It can be removed.

[README.md](README.md) explains every button.

## 4. The show and its characters

The name is **Minnu & Mittu**. The storyboards still say "Minnu & Friends"; that is the old name and must not appear in a video or a text.

| Character | Who | Part in the show |
|---|---|---|
| Minnu മിന്നു | Orange kitten, teal eyes | Main character, curious |
| Mittu മിട്ടു | Cream and brown Shih Tzu puppy, blue collar | Cheerful friend |
| Kunju കുഞ്ഞു | Tiny yellow chick | The smallest, full of energy |
| Chikku ചിക്കു | Striped squirrel, green scarf | Quick and clever |
| Malu മാളു | Mother cat, scarf with leaves | Now and then; only heard in Episode 02 |
| July ജൂലി | Mother dog, red bow, purple collar | Not in an episode yet |

- **Switched off for now:** Kathu, Kittu and Appu, and the whole 3D screen. They are hidden, not deleted. `SHOW_OLD_FRIENDS` and `SHOW_3D` in `shared/catalog.mjs` bring them back; only on the user's wish.
- **Drawn, but not in Toonloom yet:** Kakkachan the crow (`ref-img/kakkachan`; his only name, never Kaakku or Kakku) and Tuttu the puppy (`ref-img/tuttu`). Kakkachan is a wise adult; the user said yes to him on 30 December 2026 for the crow's mirror story, which comes after Episode 08.
- **Minnaminni the butterfly** appears only in the rainbow film. She came from its storyboard and is not one of the approved characters. The user left that film as it is, and her button is gone from the app.
- **Paru the butterfly** (പാറു), a small green **caterpillar** that does not speak, and the **new butterfly** it turns into were approved by the user for Episode 07 only. Their look comes from the user's own sheets in `ref-img/paru` and `ref-img/catepiller`. Ask again before using them in another episode.

The characters are in `character-list/minnu-and-mittu-characters.pdf`. Minnu, Mittu, Kunju, Chikku, Malu and July may be in every episode; the others in it (Kakkachan, Paru, Grandpa Fish, the small parts, Tuttu and the three who are switched off) still need the user's yes for each episode. Their drawing sheets are in `ref-img`, one folder each.

### New characters are blocked

If a story needs somebody who is not in `character-list`, **nothing is made until the user says yes**: no voice, no drawing, no scene. The user gets a short question with three choices: approve, use somebody from the folder, or leave them out.

The scripts enforce this and stop with `NEW CHARACTER NEEDED`. To check a storyboard by hand:

```
node data/episodes/common/cast.mjs storyboard/<file>.md
```

- A yes is written into `data/episodes/common/approved.json`, for one episode unless the user says otherwise. The file does not exist until the first yes.
- The check knows names in bold and common animals. An unnamed "small bird who helps" can slip through, so read the storyboard too.
- If the folder gets a new character, add it to the list at the top of `cast.mjs`.

## 5. Rules the user has set

**Story and words**

- Every storyboard dialogue, word for word. Leaving lines out made the first long film drag.
- Somebody should speak every few seconds. If the talk is too little for the length, suggest a shorter film.
- Everyday spoken Malayalam. English words such as ഷെയർ or സൂപ്പർ are fine.

**Voices and sound**

- Always with voices, and they must sound like small children. The user rejected adult voices.
- Never raise a voice by computer; it sounds robotic. Record it again instead.
- No steady noise such as wind or water. The user heard it as the sea. Use music, birds and single sounds.

**Pictures**

- Friends never overlap or run through each other.
- Whoever holds a thing faces it, with the paws on it. Balls roll briskly.
- Limbs bend like a real animal's. No front leg goes back over the shoulder, and no paw sinks into the ground.
- A character has the same face and proportions from the front, from the side and while turning. Never fake a turn by flipping or squeezing the drawing.
- Compare each character with its drawing sheets after every change.

**Finished videos**

- The title and its jingle come after the story, not before it.
- Subtitles are off.
- An independent agent verifies every finished video before the title goes on (a report with VERDICT: PASS, or `finish.mjs` refuses); real faults are corrected and the new file is verified again.

**Working together**

- The user changes projects in Toonloom by hand. Never save over one without comparing first. `mampazhv` and `olichu02` are the user's own.
- Watch the ElevenLabs credits, and say honestly what was used.
- Give honest times, and say what was not checked.

## 6. Finished videos

All are in `data/exports`.

### Episodes: 1080 x 1920, 70 seconds (Episode 07: 115, Episode 08: 80), title at the end

| Episode | Video | Project | Scripts in `data/episodes` |
|---|---|---|---|
| 01 Mango, മിന്നുവിന്റെ മാമ്പഴം | `minnu-episode-01-mango-title-at-end.mp4` | `mampazhe` | `mampazham` |
| 02 Hide and seek, ഒളിച്ചുകളി | `minnu-episode-02-hide-and-seek-title-at-end.mp4` | `olichu02` | `olichukali` |
| 03 Bubbles, കുമിളകളുടെ കളി | `minnu-episode-03-bubbles-title-at-end.mp4` | `kumila03` | `kumilakal` |
| 04 Red ball, കുഞ്ഞുവിന്റെ ചുവന്ന പന്ത് | `minnu-episode-04-red-ball-title-at-end.mp4` | `pantu04` | `pantu` |
| 05 Rain, മിന്നുവിന്റെ മഴക്കളി | `minnu-episode-05-rain-title-at-end.mp4` | `mazha05` | `mazha` |
| 06 Boat, കുഞ്ഞുവിന്റെ വള്ളം | `minnu-episode-06-boat-title-at-end.mp4` | `vallam06` | `vallam` |
| 07 Butterfly, പുഴുവിൽ നിന്ന് പൂമ്പാറ്റയിലേക്ക് | `minnu-episode-07-butterfly-title-at-end.mp4` | `puzhu07` | `puzhu` |
| 08 Whose shadow, ആരുടെ നിഴലാണിത്? | `minnu-episode-08-shadow-title-at-end.mp4` | `nizhal08` | `nizhal` |
| 09 Mirror, കാക്കച്ചന്റെ കണ്ണാടി | `minnu-episode-09-mirror-title-at-end.mp4` | `kannad09` | `kannadi` |
| 10 Grandpa Fish's gift, മുത്തശ്ശൻ മീനിന്റെ സമ്മാനം | `minnu-episode-10-gift-title-at-end.mp4` | `meenam10` | `meen` |
| 11 Mittu's echo, മിട്ടുവിന്റെ പ്രതിധ്വനി | `minnu-episode-11-echo-title-at-end.mp4` | `dhwani11` | `dhwani` |
| 12 Kunju's little star, കുഞ്ഞുവിന്റെ നക്ഷത്രം | `minnu-episode-12-star-title-at-end.mp4` | `naksha12` | `nakshatram` |
| 13 Minnu's magic colour, മിന്നുവിന്റെ മാജിക് നിറം | `minnu-episode-13-colour-title-at-end.mp4` | `niram013` | `niram` |

Episode 01 exists three times as a project:

- `mampazhe` is the one in the finished video, with the ElevenLabs voices.
- `mampazhv` is the user's own version, with July in it and older voices.
- `mampazh1` has no voices.

Files ending in `-with-title.mp4` have the title in front. That is the old order; keep them, because `resound.mjs` needs them.

### YouTube Shorts: the same episodes with better sound

`minnu-short-01-mango.mp4`, `minnu-short-02-hide-and-seek.mp4` and `minnu-short-03-bubbles.mp4`.

The sea-like noise is gone from 01 and 02, and all three are equally loud (-15 LUFS). **Use these for posting, not the `title-at-end` files of 01 to 03.**

### The rainbow film, മഴവില്ല് എവിടെപ്പോയി?: 1920 x 1080

| Version | Video | Projects | Scripts |
|---|---|---|---|
| **Short, 5:19, all 45 dialogues** | `minnu-special-mazhavillu-short-v4.mp4` | `mw1` to `mw5` | `mazhavillu2` |
| Long, 14:58, only 38 lines | `minnu-special-mazhavillu-v2.mp4` | `mv1` to `mv8` | `mazhavillu` |

- **Post the short one, `short-v4`.** `short-v2` lacks some voices, and `short-v2` and `short-v3` end with the wrong name of the show.
- The long one drags, and it also ends with "Minnu & Friends". Do not post it without correcting the name. `minnu-special-mazhavillu.mp4` is its faulty first version, with a black background in places.

The other files in `data/exports` are parts of these films (`1-8-...`, `short-1-5-...`), earlier saves (`reel-...`) and test clips from building the characters.

## 7. Where everything is

| Folder or file | What it holds | In git? |
|---|---|---|
| `src` | Toonloom: `engine` draws, `ui` holds the screens, `store.ts` the open project and undo | Yes |
| `shared/catalog.mjs` | The lists of characters, places, movements and things | Yes |
| `server.mjs` | The local server: projects, sounds, saving videos | Yes |
| `story.mjs` | "Make with AI", optional and paid | Yes |
| `look.html`, `src/look.ts` | A page for checking characters while changing them | Yes |
| `public/art`, `public/thumbs` | Painted places and button pictures | Yes |
| `.claude/skills/minnu-episode` | How Claude makes an episode, with helper scripts | Yes |
| `storyboard` | The user's storyboards | Yes |
| `character-list` | The approved characters | Yes |
| `title-vid/long.mp4` | The user's 10-second title with its jingle | Yes |
| `ref-img` | Drawing sheets and pictures of places | Yes; `ref-img/kathu` is left out on purpose |
| `data/projects` | Every cartoon, one file each | **No** |
| `data/assets` | Every sound and voice, 1.4 GB | **No** |
| `data/exports` | Every saved video, 4.8 GB | **No** |
| `data/episodes` | The scripts and voice recordings of the show | **No** |
| `data/backup-before-...` | Older states of the program | **No** |
| `.env` | The ElevenLabs key | **No, and it must stay so** |

**The folder must stay at `F:\Voleergo\animation-maker`.** Many episode scripts have this address written in them.

Claude's own notes about the user's wishes are outside the project, in `C:\Users\arjun\.claude\projects\F--Voleergo-animation-maker\memory`. Copy that folder too when moving to another computer.

## 8. How Toonloom works inside

It is written in TypeScript with React, three.js for drawing and zustand for the open project. `server.mjs` also starts Vite, which delivers the page. There is no separate build step.

### A project

A project is one JSON file. Its full description is `src/engine/types.ts`.

- **Scenes** follow one after the other. Each has a place, a length, friends, things, weather and camera shots.
- Each **friend** has clips: a movement with its start and length, a direction to look, and a mood. Times count from the start of the scene.
- **Sounds** and **subtitles** count from the start of the film. A sound names a file in `data/assets`.
- `mouths` on a sound and `who` on a subtitle say whose mouth moves.
- `hideSubtitles` takes the words off the picture. The mouths still follow them.
- `storyboard` is the .md file the user uploaded in the app, as it was written. `newcomers` are friends of the story who are not drawn yet: name, look, and the YouTube Shorts that show how they should move (`links`, each with what it shows). **Read both before building an episode or drawing a new character.**

### From project to picture

- `evaluate.ts` works out where everybody is at a given moment, and `stage.ts` draws it.
- **Every picture depends only on its time.** Nothing may remember the picture before. Otherwise the saved video differs from the preview.
- `script.ts` turns written sentences into scenes, in English or Malayalam. `storyboard.ts` does it for a whole storyboard file and keeps every spoken line.
- `visemes.ts` gives the mouth shapes for the sounds in the words.
- The files for each character are listed at the end of [README.md](README.md).

### Saving a video

`exporter.ts` draws one picture after the other and sends each to `server.mjs`, which gives them to ffmpeg together with the sounds. A slow computer only takes longer; the video never jerks.

- One minute of film takes about three to five minutes to save.
- Save two videos at the same time at most, each in its own browser page.
- **Change no file outside `data` while saving.** The page would reload and the saving would stop.

The server listens on this computer only and refuses requests from other websites.

### What is there to use

The 2D screen has 68 movements and five places: Cartoon garden, Mango garden, Garden path, Old tree and River. The things include bushes, a rock, a ball, bubbles, a boat, a puddle, a water channel, a flower bed and a leaf heap.

## 9. How a video is made

The user sends a storyboard, and Claude follows the skill `minnu-episode`. In short:

1. **Read the storyboard** and check it for new characters. Stop if there is one.
2. **Record the voices** first, because they decide how long the scenes are. Check the words and how old the voices sound.
3. **Add what Toonloom lacks**, with a button.
4. **Write scenes and sounds** as two small scripts, `make.mjs` and `sound.mjs`.
5. **Look at pictures of every shot** and both sides of every cut, before saving.
6. **Save** the project and the video.
7. **An independent agent must pass it**: it writes a report into `data/episodes/<short>/checks/`, and `finish.mjs` refuses a video without `VERDICT: PASS`. Correct what it finds, save again, have the new file checked.
8. **Add the title** at the end, check length and loudness, and hand it over.

Upright 1-minute episodes: [HANDOVER-1-minute-video.md](HANDOVER-1-minute-video.md).

Long, wide films: [references/wide.md](.claude/skills/minnu-episode/references/wide.md). They are made in parts and joined. Copy `data/episodes/mazhavillu2`.

### The shared tools in `data/episodes/common`

| File | What it does |
|---|---|
| `lines.mjs` | The dialogues from Episode 03 on |
| `cast.mjs` | Blocks new characters |
| `say.mjs` | Records and checks voices |
| `fit.mjs` | Cuts the chosen recordings and makes them equally loud |
| `kit.mjs` | Friends, shots, things and voices of a scene, with checks |
| `band.mjs` | Music, birds and small sounds |
| `pictures.js` | Button pictures for new places and movements |

One folder up:

- `title.mjs` puts the title in front, and `title-last.mjs` moves it to the end.
- `resound.mjs` gives a finished video new sound in seconds, without saving the pictures again.

Episodes 01 and 02 were made before these tools and have their own scripts. Copy from 03 to 06 instead.

## 10. Voices, keys and credits

| Who | ElevenLabs voice (start of its id) |
|---|---|
| Minnu | Kavya (`bA58y3`) |
| Mittu | Vardan (`bBG9ww`), chosen by the user |
| Kunju | Munni (`VOGEEZ`) |
| Chikku | Adik M (`pt0Iai`), chosen by the user |
| Malu | Samitha (`OVkoEb`) |
| Storyteller | Sunaina (`8VTILy`) |

July has no voice yet. The list the scripts use is in `data/episodes/olichukali/eleven/ep2.mjs`, and the voice model is `eleven_v4`.

**Keys**

| Key | Where | Used for |
|---|---|---|
| `ELEVENLABS_API_KEY`, and only when it is not set `ELEVENLABS_API_KEY_2` | `.env` in this folder or in Cadence | Recording voices, paid |
| `GEMINI_API_KEY` | `F:\Voleergo\cadence\.env`, shared with that project | Checking the recordings |
| `ANTHROPIC_API_KEY` | Not set | Only "Make with AI" in Toonloom |

Never copy, print or send a key. The scripts read them by themselves.

**Credits**

- One 1-minute episode needs about 1,300 credits, with three recordings of each line.
- There are two limits: the balance of the account, and a separate limit on the key "Toonloom". The message `quota_exceeded` while the account still has credits means the limit of the key. Only the user raises it, on the ElevenLabs website. They last did so on 29 December 2026.
- A line said in an earlier episode can be used again for nothing: see [references/wide.md](.claude/skills/minnu-episode/references/wide.md).

## 11. Changing Toonloom safely

1. Copy the files you will change into a new `data/backup-before-<what>-<date>`, as was done before every large change.
2. Test in a new project, never in one of the user's.
3. This must print nothing:

   ```
   npx tsc --noEmit -p .
   ```

4. Build the finished episodes again **without** `save`. Each must say `ok`. For example:

   ```
   node data/episodes/vallam/make.mjs
   ```

   Afterwards, remove the helper files this leaves in `public/thumbs`:

   ```
   node .claude/skills/minnu-episode/scripts/page.mjs off
   ```

5. Compare a few pictures of older episodes with their finished videos.
6. For a changed character, put the drawing beside its sheet from the front, from the side and while turning. Look at 12 pictures of a full step.

There are no automatic tests besides these checks.

A new place, thing or movement touches several files. [references/building.md](.claude/skills/minnu-episode/references/building.md) lists them; the river of Episode 06 is the example to copy.

**Where the drawings still differ from the sheets**

- Fur is drawn in flat colours, not painted.
- Mittu sleeps lying straight, not curled up.
- July has no mouth sheet of its own and uses Mittu's mouth shapes.
- The user approved Kunju, Malu and July. Chikku has not been approved in so many words.

## 12. Posting on YouTube and Instagram

Nothing has been uploaded by Claude. The user posts the videos.

- Choose **"Yes, it's made for kids"** on YouTube. It turns off comments.
- Play each video once with sound before posting. Claude measures the sound and lets a program write down the words, but cannot listen by ear.
- Instagram allows five hashtags at most.
- The Instagram descriptions for Episodes 01 to 07 were written in the chat and are not stored in the project.

### Rainbow film (`minnu-special-mazhavillu-short-v4.mp4`)

Title:

```
മഴവില്ല് എവിടെപ്പോയി? 🌈 മിന്നുവും മിട്ടുവും | Minnu & Mittu | Malayalam Cartoon for Kids
```

Description:

```
പൂന്തോട്ടത്തിലെ പൂക്കളെല്ലാം വാടിപ്പോയി! മഴവില്ലിനെയും കാണാനില്ല! 🌈
എന്താണ് പറ്റിയത്? മിന്നുവും മിട്ടുവും കൂട്ടുകാരായ കുഞ്ഞുവിനും ചിക്കുവിനും ഒപ്പം കാരണം കണ്ടുപിടിക്കാൻ പോകുന്നു. വഴിയിൽ അവർക്ക് ഒരു പുതിയ കൂട്ടുകാരിയെയും കിട്ടുന്നു: മിന്നാമിന്നി എന്ന ചിത്രശലഭം! 🦋

കുഞ്ഞുങ്ങൾക്ക് ഈ കഥയിൽ നിന്ന് പഠിക്കാം:
🌱 ചെടികൾക്ക് വെള്ളം വേണം
🤝 ഒരുമിച്ച് ചെയ്താൽ വലിയ ജോലിയും എളുപ്പമാണ്
🌼 നമ്മുടെ പൂന്തോട്ടം നമ്മൾ തന്നെ നോക്കണം

0:00 പൂക്കൾ വാടിയല്ലോ!
0:45 മഴവില്ല് എവിടെ?
1:20 വരണ്ട മണ്ണ്
1:58 പുഴക്കരയിലെ ചിത്രശലഭം
2:32 പഴയ മരവും ഇലകളും
3:32 വെള്ളം വരുന്നേ!
4:08 പൂന്തോട്ടം ഉണരുന്നു
4:22 മഴവില്ല്!

കഥാപാത്രങ്ങൾ:
🐱 മിന്നു
🐶 മിട്ടു
🐥 കുഞ്ഞു
🐿️ ചിക്കു
🦋 മിന്നാമിന്നി

Minnu & Mittu: The flowers are fading and the rainbow is missing! Minnu the kitten and Mittu the puppy set out with Kunju the chick and Chikku the squirrel to find out why. A gentle Malayalam cartoon story about friendship, teamwork and caring for nature, for children up to 5.

പുതിയ കഥകൾക്കായി ചാനൽ സബ്‌സ്‌ക്രൈബ് ചെയ്യൂ! 💛

#MinnuAndMittu #MalayalamCartoon #KidsStory
```

Tags:

```
minnu and mittu, minnu mittu, minnu mittu cartoon, malayalam cartoon, malayalam cartoon for kids, malayalam kids story, malayalam stories for children, kunju kathakal, malayalam moral story, rainbow story for kids, മിന്നുവും മിട്ടുവും, മലയാളം കാർട്ടൂൺ, കുട്ടിക്കഥകൾ, മഴവില്ല്
```

### Short 1, mango (`minnu-short-01-mango.mp4`)

```
മിന്നുവിന്റെ മാമ്പഴം 🥭 | Minnu & Mittu | Malayalam Cartoon #shorts
```

```
മരത്തിൽ ഒരു നല്ല മാമ്പഴം! പക്ഷേ മിന്നുവിന് എത്തുന്നില്ലല്ലോ! 🥭 കൂട്ടുകാർ സഹായിക്കുമോ?
Minnu wants the mango, but it hangs too high. Her friends come to help, and they share it together.

#MinnuAndMittu #MalayalamCartoon #KidsStory
```

### Short 2, hide and seek (`minnu-short-02-hide-and-seek.mp4`)

```
ഒളിച്ചുകളി 🙈 മിട്ടു എവിടെപ്പോയി? | Minnu & Mittu | Malayalam Cartoon #shorts
```

```
ഒന്ന്, രണ്ട്, മൂന്ന്... ഞാൻ വരുന്നേ! 🙈 മിന്നു എല്ലാവരെയും കണ്ടുപിടിക്കുമോ?
Minnu counts, and her friends hide. Can your little one spot them first?

#MinnuAndMittu #MalayalamCartoon #KidsStory
```

### Short 3, bubbles (`minnu-short-03-bubbles.mp4`)

```
കുമിളകളുടെ കളി 🫧 | Minnu & Mittu | Malayalam Cartoon #shorts
```

```
ആഹാ! ഒരു കുമിള! 🫧 പതുക്കെ... പതുക്കെ... പിടിക്കാൻ പറ്റുമോ?
Minnu finds a bottle of bubbles in the garden, and all the friends want to catch one.

#MinnuAndMittu #MalayalamCartoon #KidsStory
```

## 13. Still open

**For the user to decide**

- **Backup and merging the branch**: see [Do these first](#2-do-these-first).
- **Episodes 01 and 02** still have the sea-like noise in their projects and in the `title-at-end` videos. Only the Shorts are clean.
- **Episode 04** begins with "അയ്യേ!", which can sound like disgust. "ഹായ്!" was suggested; not decided.
- **The long rainbow film** still ends with the old name.
- **Tuttu**: whether and when to build this puppy. (Kakkachan the crow is being built for the mirror story.)

**Known weak points**

- In the short rainbow film, two lines may still sound a little grown-up: Mittu at 0:10 and Kunju at 0:21. All three recordings of each were judged that way.
- The newest sound (the rainbow film and the Shorts) has been measured but not yet confirmed by ear.
- The character PDF and the storyboards still say "Minnu and friends".

## 14. When something goes wrong

| What you see | What to do |
|---|---|
| Saving hangs at the last pictures and the file keeps growing | Restart Toonloom. The repair of 29 December 2026 works only after a restart. |
| "The computer ran out of memory" while saving | Reload the page, close other programs, and save one video at a time. |
| The saved video is too short or shows a strange length | The save failed near its end. Save again. |
| Saving stopped halfway | A file outside `data` was changed. Save again and wait until it is done. |
| `NEW CHARACTER NEEDED` | Meant to happen. Ask the user; never get round it. |
| `quota_exceeded` while making voices | The limit of the ElevenLabs key is reached. The user raises it. |
| "ffmpeg was not found" | Install ffmpeg, put it on the PATH, and restart Toonloom. |
| "already there" | Nothing was overwritten. Compare, or choose a new name. |
| Port 5180 is in use | Toonloom is probably running already. Open the page, or use another port. |
| Mouths stay shut in test pictures | Normal: they have no sound. Judge the mouths in the saved video. |

## 15. Where to read more

- [README.md](README.md): every button of Toonloom, and which file draws what
- [HANDOVER-1-minute-video.md](HANDOVER-1-minute-video.md): the next episode, step by step
- [.claude/skills/minnu-episode/SKILL.md](.claude/skills/minnu-episode/SKILL.md): the same way, as Claude follows it
- [references/building.md](.claude/skills/minnu-episode/references/building.md): scenes, cameras, sounds, new places and things
- [references/lessons.md](.claude/skills/minnu-episode/references/lessons.md): faults that keep coming back; add new ones here
- [references/wide.md](.claude/skills/minnu-episode/references/wide.md): long films for YouTube
