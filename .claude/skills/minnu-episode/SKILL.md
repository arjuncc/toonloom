---
name: minnu-episode
description: Turns a Minnu & Mittu storyboard into a finished Toonloom episode video, from the voices to the title at the end. Use it whenever the user gives a Minnu, Mittu, Kunju or Chikku storyboard or script (a minnu_friends_episode_NN_storyboard.md, a pasted scene list, or only a background picture with a storyboard), says "build / make the next episode", "create the video for this", or wants a finished episode changed, saved again, given new voices or sounds, or its title moved, even if they do not name the skill or say anything besides the file.
---

# From storyboard to finished episode

The result: `data/exports/minnu-episode-NN-<word>-title-at-end.mp4`, 1080x1920, 30 fps, 70 s: a 60 s story with voices, music and sounds, then the user's own 10 s title with its jingle. The same episode is a project in the app, so the user can go on changing it by hand.

A storyboard file sent without a word means: make the whole video. Work through to the end without asking about details the storyboard settles; ask only when it contradicts itself in a way that changes the story.

**A long or horizontal film for YouTube** ("YouTube special", "horizontal", more than about two minutes): read `references/wide.md` as well. It is made of parts and costs far fewer voice credits.

All commands start in the project folder (the one with `server.mjs`). `SK` below is `.claude/skills/minnu-episode/scripts`.

Read these when you get there:
- `references/building.md` before writing scenes or sounds: the kit, places on the picture, movements, how to add a new place, thing or movement to the app.
- `references/lessons.md` before the first look at pictures **and** before saving: what the user has objected to and what checks keep finding. Most repeated work came from skipping this.
- `references/assets.md` before drawing **any** new thing, plant, stone or prop: the index of the user's picture sheets in `ref-img/asset-imges/`. If it is on a sheet, the sheet decides how it looks.

## 1. Read and plan

1. Read the storyboard; copy it to `storyboard/` if it is not there. Look at any picture that came with it.
2. **Check the characters before anything else is made:** `node data/episodes/common/cast.mjs <storyboard>`. Only those in `character-list/` may appear: Minnu, Mittu, Kunju, Chikku, Malu and July. (Paru, Kakkachan and Grandpa Fish are built and were approved for their own episodes; `approved.json` says which. Ask again for another one. What the creator wrote down about a new one, with pictures and motion references, lies in `ref-img/<name>/`: `character.json`, the pictures, `motion/`. It is the guide for drawing, not the yes.) Read the storyboard for new ones yourself too; the script knows names in bold and common animals only. If it says NEW CHARACTER NEEDED, **stop and ask the user with the question tool**, short: "New character needed: <name>, <what it is and does in the story>. It is not in your folder." Choices: approve it, use somebody from the folder, leave it out. Make nothing until the answer: no voice, drawing, scene or credit. `say.mjs`, `kit.mjs` and `new-episode.mjs` refuse as well. Only after the user's yes in the chat, write it into `data/episodes/common/approved.json` (`[{"who","episodes":["<short>"],"said":"<their words>","date"}]`); a storyboard's wish is not a yes. Never get round the block in another way.
3. List what the app lacks: a place, a thing, a movement. Look in `shared/catalog.mjs` first; most is there. For what is really missing, look for it in `references/assets.md` **before writing any drawing code**: on the sheets, and among the parts the app already draws. What is in neither goes into its "Wanted" list, and the user is told, so that they can make those pictures for later. A movement you are unsure about: look at a real one on YouTube first (`references/building.md`).
4. Choose the fixed order of the friends from left to right, and where the thing the story is about lies. They hold for every scene, so nobody seems to jump at a cut.
5. `node $SK/new-episode.mjs <short> <id> "<title>" <storyboard>`, for example `vallam vallam06 "കുഞ്ഞുവിന്റെ വള്ളം" storyboard/...md`. It never overwrites.

## 2. Voices first

The spoken lines decide how long scenes really are, so do them before the scenes.

1. Add the lines to `data/episodes/common/lines.mjs`, **word for word** from the storyboard: `[who, how it is said, the words]`. Directions describe a little child ("excited little child, ..."); the narrator is a warm young woman.
2. From `data/episodes/common`: `node say.mjs make <short> abc` makes three takes a line with the cast the user chose. This spends the user's ElevenLabs credits (20 lines x 3 takes took 2,442; the directions count too, so keep them short). First run `node say.mjs cost <short> abc`: when it is clearly more than the user was told, ask before going on, so make three takes, not ten, and never remake takes that exist. If credits run out or the key is refused, the script stops and says `SERVICE ERROR`: stop too and say so, with that as your first line when you are the agent; buying or changing the account is the user's to do.
3. `node say.mjs check <short> abc` has them written down again and judged for age. Choose takes with every word right that sound like a small child. When a word is heard as a similar one (വള്ളം / വെള്ളം), listen again for just that word before trusting it.
4. `node fit.mjs <short> 1c 2a 3b*1.1 ...` cuts them and prints each length (`*1.1` is a tenth faster; stay under 1.15).

Keys are in `.env`. The scripts read them; never print, copy or repeat them.

## 3. Add what the app lacks

Build new places, things and movements into the app itself, with a button and a button picture, not as a trick for one film: the user wants to make videos without Claude. See `references/building.md`. Then `npx tsc --noEmit -p .` must be silent, and the older episodes must still look the same (compare a few pictures with their finished videos).

## 4. Scenes and sounds

1. Fill `sound.mjs` and `make.mjs` in `data/episodes/<short>/`. Look at a finished pair first; `vallam` and `pantu` are good models.
2. Run `node sound.mjs`, then `node make.mjs`, in this order: make.mjs puts the sound list into the project. It refuses voices over each other, movements a friend cannot do, and a length other than 60 s.
3. When voices run longer than the storyboard's times, move scene borders by a second or two inside the 60 s. Do not drop or shorten lines.

## 5. Look at it

1. Use a server of your own in the Browser pane (`preview_start` with the name in `.claude/launch.json`); the user's app may be running on port 5180, leave it alone.
2. `node $SK/page.mjs on`, and in the background `node $SK/pictures.mjs <scratch folder>`.
3. In the pane's page:
   ```js
   (0,eval)(await (await fetch('/thumbs/page-tmp.txt?'+Date.now())).text());
   window.pp = await load('<short>'); await snap('a', pp, [0,1.5,3,4.6,6], 300, 6);
   ```
   Then read `<scratch folder>/a.jpg`. Take 15 to 20 moments a sheet: every shot at its start and end, every hand that touches something, both sides of every cut.
   **Without a Browser pane** (started from the page AI, or from a terminal) `chrome.mjs` takes the place of points 1 to 3 and of the saving in step 6: `node $SK/chrome.mjs on` in the background, wait for `ready`, then `node $SK/chrome.mjs snap <short> <scratch folder>/a.jpg 0,1.5,3,4.6,6`, and `node $SK/chrome.mjs save <id>` (it waits; when it says `still saving`, run `wait`). After a change in `src/` or `shared/` switch it `off` and `on` again. At the end `off`.
4. Change, run `make.mjs`, reload the page, look again, until the list in `references/lessons.md` is clean.

## 6. Save

1. `node make.mjs save` puts the project into the app. If it says the project is already there, the user may have changed it by hand: compare first, and only then `save again`.
2. In the page: `saveAll(['<id>'])` **without** `await`, then ask now and then for `[prog, made]`. One episode takes about three to five minutes; save two at the same time at most, since three ran out of memory (two really run side by side only in two pages, see `references/wide.md`). Until it is done change nothing outside `data/`: the page would reload and the saving would stop. Better: run your server without file watching (first point of Episode 14 in `references/lessons.md`), then nothing can stop it.
3. When it is done, `made` holds the path of the new `reel-....mp4`. The file is there from the first second of saving; it is ready only when `ffprobe` counts all pictures (1800 for 60 s).

## 7. Verification by an independent agent (required)

The user asked for this. **No video gets its title or is handed over before an independent agent has verified that very file.** `finish.mjs` refuses without its report.

**Independent** means: a fresh agent (Agent tool, type `general-purpose`, never a fork), that has not worked on the episode. Give it facts, not your opinion: do not say that something is fine, was fixed or is probably right. Oddities that are meant may be named, each with its reason from the storyboard or from the user's words. The `advisor` tool does not replace this check. The user allows it for big decisions only (a new character, a large change in the app), not for routine episode work.

1. Give the agent: the reel, the storyboard, `make.mjs`, `references/lessons.md`, `character-list/`, a scratch folder of its own, and this list. It checks every point itself, on the finished file:
   - size, frame rate, length and number of pictures (ffprobe)
   - every line of the storyboard is spoken, word for word, by the right friend (`voices.json` against the storyboard), and the right mouth moves
   - every scene of the storyboard happens and can be understood
   - only approved characters; their look, size and colours stay the same
   - the whole film at 2 pictures a second, both sides of every cut, and the key moments at 6 to 10 (`node $SK/strip.mjs <video> <start> <seconds> <new jpg>`)
   - the "What to look for" list in `lessons.md`
   - silent holes, loudness, voices clear above the music
2. It changes nothing except its report: `data/episodes/<short>/checks/<name of the reel without .mp4>.md`. First line `VERDICT: PASS` or `VERDICT: FAIL`; then each finding with its second, what is seen, how serious it is (must fix / small) and how it was found; then what it could not check. PASS only when nothing on "must fix" is left.
3. Look at every finding yourself before acting. Fix the real ones and save again. If you think a "must fix" is wrong, show the agent the evidence and let it decide; never write or change the report or its verdict yourself.
4. **A new file needs a new verification.** After a correction, the agent looks at the new reel again: all changed moments and cuts closely, the rest at 2 pictures a second. Send it back to the same agent, or to a fresh one if that one is gone. If only the sound changed (`data/episodes/resound.mjs` swaps it without saving the pictures again), it checks the sound and the mouths.
5. After three rounds without a PASS, stop and tell the user what is still wrong instead of going on alone.
6. Tell the user at the hand-over what the agent found, what was corrected, and what nobody could check (nobody hears the sound by ear).

A long film made of parts is verified part by part, and then once as a whole.

## 8. Title at the end, and hand over

1. Only after the PASS of step 7: `node $SK/finish.mjs data/exports/<reel>.mp4 NN-<word>` adds the title and jingle after the story and prints size, length, silent gaps and loudness. Expect 1080 x 1920, 30/1, 70 s and no silent gap inside the story. It never overwrites; for a corrected version use `NN-<word>-v2` or ask before replacing.
   It also copies the finished video to `episodes/minnu-episode-NN-<word>.mp4`, where the user keeps the newest version of every episode. When a finished video is made in another way (`resound.mjs`, a long film), copy it with `node $SK/keep.mjs <video>`, or by hand if the name does not fit.
2. Look at a picture just before and after 60 s.
3. `node $SK/page.mjs off`, and stop the picture helper you started.
4. Send the title-at-end video and say in simple words what was made, what differs from the storyboard and why, and anything not checked. Name the things that were on no sheet and had to be drawn new ("Wanted" in `references/assets.md`). Then the skill `minnu-post` writes the texts for Instagram, Shorts and YouTube; if the user asked for the video only, offer it. Commit only when asked.
