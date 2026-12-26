# Toonloom

Make short cartoons with Minnu the kitten, Mittu the puppy, Kunju the chick and Chikku the squirrel, and save them as MP4 videos. Everything runs on this computer: making and saving videos uses no AI and costs nothing.

## Start

Needs Node 22.12 or newer, and ffmpeg on the PATH.

```
npm install      # first time only
npm start        # then open http://localhost:5180
```

## Two screens: 2D and 3D

**The 3D screen is switched off for now.** The app opens in 2D, and the switch and saved 3D animations are hidden, not deleted. To bring 3D back, set `SHOW_3D` to `true` in `shared/catalog.mjs` and reload the page.

**Kathu, Kittu and Appu are switched off for now** on the 2D screen: they are not in the buttons, stories, examples or picture. Cartoons that have them keep them in the saved file. To bring them back, set `SHOW_OLD_FRIENDS` to `true` in `shared/catalog.mjs` and reload the page.

The **2D | 3D** switch at the top left changes the screen. Each screen has its own characters, places and story, and opens where you left it.

- **2D**: Minnu, Mittu, Kunju and Chikku (and Kathu, Kittu and Appu when switched on) in the cartoon garden, drawn flat. Only here: trot, play together, pounce, play with a butterfly, sniff, wash the face and roll over. They walk, trot, run, pounce and play side-on, with the same face as from the front and movements measured from a video of real kittens. In a story, "Kathu plays with Kittu" makes the two stand up and pat each other; in Build, the Play together button brings the nearest free friend over.
  - **Minnu** is drawn after her model sheets in `ref-img/minnu`, and only she can: stretch, bounce along, run and skid, chase a butterfly, play with wool, hide in a box, pull a rope, whisper and feel shy. In a story: "Minnu hides in the box", "Minnu plays with a ball", "Minnu whispers".
  - **Minnu's mouth** takes the shapes of the sounds in the subtitle, in Malayalam or English, while she talks. If you add a voice and tick Minnu, it opens and closes with the loudness of the voice too.
  - **Mittu** the Shih Tzu puppy is drawn after the sheets in `ref-img/mittu` and moves like the puppies in the videos the movements were measured from: short quick steps, a run in small bounds with the ears flying, a play bow before a pounce, and the rope held in the mouth. Mittu can do all that Minnu can and also chase its tail ("Mittu chases her tail"), barks ("Mittu barks "Bow bow!""), and talks with the same kind of mouth shapes. In stories: Mittu, puppy, dog, മിട്ടു, നായ്ക്കുട്ടി. "Write a scene" has an example with Minnu and Mittu.
  - **Kunju** the baby chick is drawn after the sheets in `ref-img/kunju`, a little more than half as tall as Minnu (`ref-img/size-ratio`), and moves like day-old chicks on film: quick little steps with the head held still and then pushed forward, small jerks of the head, wings that stay wings. Only Kunju can: tiny hops, peck the ground, scratch with a foot, shake the feathers, flap the wings and tumble over. It chirps and talks with the beak shapes of its lip-sync sheet. In stories: Kunju, chick, കുഞ്ഞു, കോഴിക്കുഞ്ഞ്. Note that കുഞ്ഞു also means little: in a story it is always read as Kunju.
  - **Chikku** the striped squirrel is drawn after the sheets in `ref-img/chikku`, a little shorter than Minnu, always with the green scarf, and moves like striped squirrels on film: a dash, a dead stop, a look, and off again; short calm steps on two legs, anything quick in bounds on all fours. The face looks a little more towards us than the body, as on the sheets. Run and skid ends sitting with the feet ahead; chasing the tail ends with the tail hugged in both arms. Seen right from behind, only the stripes and the scarf band show, as on the sheet. Small marks of the sheets are drawn too: z z z, music notes and lines for speed and surprise. Only Chikku can: nibble an acorn, hide an acorn, flick the tail, slide on the tummy and give a pep talk. In stories: Chikku, squirrel, ചിക്കു, അണ്ണാൻ (these words mean Chikku while Appu is switched off).
- **3D**: Kathu, Kittu and Appu in the meadow, the treehouse and the house.

## Make a cartoon

- **YouTube** or **Reel / Short** (top of the window): a wide picture, 16:9, or a tall one, 9:16, for Instagram Reels and YouTube Shorts. The camera finds its own framing for each, so the same cartoon works in both. Switch any time.
- **Build**: add characters and click actions; *Find an action* searches them by name. (Places show up when there is more than one to pick.) Drag clips on the timeline to move them, drag their ends to change their length.
- **Write a scene** (top left) opens a window for your text: one short sentence at a time, in English or Malayalam, with spoken words in "quotes". The right side shows at once what was understood and what will be left out. A line that starts with "Scene 2" begins another scene. Choose *Add at the end* or *Replace all scenes*, then *Make animation*. One Undo takes it back.
- **Camera shot**: choose a close-up, whole body and so on, or press *Frame by hand* and drag the picture.
- **Subtitle**: type Malayalam or English.
- **Song or voice**: add your own sound file, and tick whose mouth follows it.
- **Save video**: pick *YouTube* or *Reel / Short*, then the quality: 480p, 720p or 1080p. One cartoon can be saved in both sizes; a tall video's file name starts with `reel`.

Space plays and pauses. Ctrl+Z undoes. Delete removes what is selected.

## Make with AI (optional)

*Make animation* is free and works offline. *Make with AI* understands any story and is billed to your Claude Console account. To turn it on:

```
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

A key can also go in a file named `.env` (copy `.env.example`). Restart afterwards. The story text is sent to Anthropic; nothing else is.

## Where things are

- `data/projects`, `data/assets`, `data/exports`: your cartoons, sounds and videos. Back up this folder.
- `src/engine/cast.ts`: the characters. `src/engine/flat.ts`: the 2D cats (`flatpen.ts`: colours and drawing tools, `flatheads.ts`: heads of Kathu, Kittu and Appu, `squirrel.ts`: Appu's body, `flatkitten.ts`: Minnu on her feet, `flatprops.ts`: her wool, box and rope, `visemes.ts`: her mouth shapes for talking, `flatpup.ts`: how Mittu looks, `puppy.ts`: how Mittu moves, `pupturn.ts`: Mittu seen from all round while chasing the tail, `flatchikku.ts`: how Chikku looks from every side, `chikku.ts`: how Chikku moves, `flatchick.ts`: how Kunju looks from every side, `chick.ts`: how Kunju moves); Minnu's head picture is `public/art/minnu-head.png`. `src/engine/actions.ts`: what they can do. `src/engine/sets`: the places. `shared/catalog.mjs`: names and lists; `kind` says which screen a character or place is on, `only` who can do an action and `near` what the others do instead. `public/thumbs/2d`: the action pictures of the 2D screen, `public/thumbs/mittu` and `public/thumbs/kunju`: those of Mittu and Kunju.
- `src/ui`: the screens. `styles.css` holds all colours and sizes, `Prompt.tsx` the "Write a scene" window.
- `look.html`: a page for checking characters and actions while changing them (http://localhost:5180/look.html).
