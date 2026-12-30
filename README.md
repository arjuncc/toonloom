# Toonloom

Make short cartoons with Minnu the kitten, Mittu the puppy, Kunju the chick, Chikku the squirrel, Malu the mother cat and July the mother dog, and save them as MP4 videos. Everything runs on this computer: making and saving videos uses no AI and costs nothing.

## Start

Needs Node 22.12 or newer, and ffmpeg on the PATH.

On Windows, double-click `start.bat`: it installs what is missing the first time, starts the app and opens the browser. Close its window to stop the app. Or by hand:

```
npm install      # first time only
npm start        # then open http://localhost:5180
```

## Two screens: 2D and 3D

**The 3D screen is switched off for now.** The app opens in 2D, and the switch and saved 3D animations are hidden, not deleted. To bring 3D back, set `SHOW_3D` to `true` in `shared/catalog.mjs` and reload the page.

**Kathu, Kittu and Appu are switched off for now** on the 2D screen: they are not in the buttons, stories, examples or picture. Cartoons that have them keep them in the saved file. To bring them back, set `SHOW_OLD_FRIENDS` to `true` in `shared/catalog.mjs` and reload the page.

The **2D | 3D** switch at the top left changes the screen. Each screen has its own characters, places and story, and opens where you left it.

- **2D**: Minnu, Mittu, Kunju, Chikku, Malu and July (and Kathu, Kittu and Appu when switched on) in the cartoon garden, drawn flat. Only here: trot, play together, pounce, play with a butterfly, sniff, wash the face and roll over. They walk, trot, run, pounce and play side-on, with the same face as from the front and movements measured from a video of real kittens. In a story, "Kathu plays with Kittu" makes the two stand up and pat each other; in Build, the Play together button brings the nearest free friend over.
  - **Minnu** is drawn after her model sheets in `ref-img/minnu`, and only she can: stretch, bounce along, run and skid, chase a butterfly, play with wool, hide in a box, pull a rope, whisper and feel shy. In a story: "Minnu hides in the box", "Minnu plays with a ball", "Minnu whispers".
  - **Minnu's mouth** takes the shapes of the sounds in the subtitle, in Malayalam or English, while she talks. If you add a voice and tick Minnu, it opens and closes with the loudness of the voice too.
  - **Mittu** the Shih Tzu puppy is drawn after the sheets in `ref-img/mittu` and moves like the puppies in the videos the movements were measured from: short quick steps, a run in small bounds with the ears flying, a play bow before a pounce, and the rope held in the mouth. Mittu can do all that Minnu can and also chase its tail ("Mittu chases her tail"), barks ("Mittu barks "Bow bow!""), and talks with the same kind of mouth shapes. In stories: Mittu, puppy, dog, മിട്ടു, നായ്ക്കുട്ടി. "Write a scene" has an example with Minnu and Mittu.
  - **Kunju** the baby chick is drawn after the sheets in `ref-img/kunju`, a little more than half as tall as Minnu (`ref-img/size-ratio`), and moves like day-old chicks on film: quick little steps with the head held still and then pushed forward, small jerks of the head, wings that stay wings. Only Kunju can: tiny hops, peck the ground, scratch with a foot, shake the feathers, flap the wings and tumble over. It chirps and talks with the beak shapes of its lip-sync sheet. In stories: Kunju, chick, കുഞ്ഞു, കോഴിക്കുഞ്ഞ്. Note that കുഞ്ഞു also means little: in a story it is always read as Kunju.
  - **Chikku** the striped squirrel is drawn after the sheets in `ref-img/chikku`, a little shorter than Minnu, always with the green scarf, and moves like striped squirrels on film: a dash, a dead stop, a look, and off again; short calm steps on two legs, anything quick in bounds on all fours. The face looks a little more towards us than the body, as on the sheets. Run and skid ends sitting with the feet ahead; chasing the tail ends with the tail hugged in both arms. Seen right from behind, only the stripes and the scarf band show, as on the sheet. Small marks of the sheets are drawn too: z z z, music notes and lines for speed and surprise. Only Chikku can: nibble an acorn, hide an acorn, flick the tail, slide on the tummy and give a pep talk. In stories: Chikku, squirrel, ചിക്കു, അണ്ണാൻ (these words mean Chikku while Appu is switched off).
  - **Malu** the orange mother cat (scarf with green leaves) and **July** the Shih Tzu mother dog (red bow, purple collar) are drawn after the sheets in `ref-img/malu` and `ref-img/july`, a quarter bigger than Minnu and Mittu. Both can do all that Minnu can and also chase the tail, tumble over and cheer someone on with a raised paw ("You can do it"). They wave, cheer, sing and laugh sitting down; Both pat the wool sitting down and tumble right over onto the back, head down and paws in the air. Malu laughs sitting back on the grass, leans forward on the hind legs to pull a rope with the front paws, and ends the tail chase standing up with the back to us, reaching for the tail, the sole of one hind paw showing. Startled, both leap up off all four feet and then stand up with the paws before the chest. For peek-a-boo they have their own box on its corner, with four open flaps and a toy block beside it. July pulls the rope with the mouth and runs with the ears flying up. July has no mouth sheet of its own, so it talks with Mittu's mouth shapes. In stories: Malu, mother cat, മാലു, അമ്മപ്പൂച്ച; July, mother dog, ജൂലൈ, ജൂലി, അമ്മപ്പട്ടി.
- **3D**: Kathu, Kittu and Appu in the meadow, the treehouse and the house.

### The mango garden

The 2D screen has a second place, the **Mango garden**, made from `ref-img/backgrounds/mangotree.png` (with more grass painted below it, so that the words fit under the friends). One ripe mango hangs on the branch. Click *Mango garden* under *Place*, or use the word mango in your story.

- Chikku can **climb the tree** and **push the mango down**. It falls on the grass by itself.
- Anyone can **share the mango**: it lies on a leaf, cut into pieces. Minnu and Mittu can also **point**.
- *Turn towards: The mango* makes a friend look at it, also while it falls. A camera shot can show *The mango* too.
- Click a scene to choose how the mango is at its start: on the tree, on the grass, cut into pieces, or not there.
- Try this story: "Minnu points up at the mango tree. Chikku climbs the tree. Chikku pushes the mango. Everyone cheers. Minnu shares the mango. Everyone eats."

### Hide and seek

- **Things to hide behind**, at the bottom of the buttons on the left: a big bush, a low bush, a rock, a flower pot and tall grass, in both 2D places. Click one to put it into the scene. Click it on the picture to move it, turn it round or take it out.
- A friend who stands further back than the thing is hidden by it. Tick *Friends stay exactly where I put them* on the scene, so that nobody steps aside.
- **Cover the eyes and count** (Minnu, Mittu, Chikku; both eyes peep out at the end), **Crouch and hide**, **Shake the bush** (the bush nearest to that friend shakes twice and drops some leaves), **Tiptoe** and **Tap gently** (Minnu, Mittu), and Mittu's **Play bow**.
- Episode 02, *ഒളിച്ചുകളി*, uses all of them. Its scripts are in `data/episodes/olichukali`.

### The river

A third place of the 2D screen, the **River**, made from `ref-img/backgrounds/bridge.png`: a wooden bridge, lotus flowers and moving water. The friends stand on the grass right of the bridge, and the spot *On the bridge* lets them come over it.

- **Things to play with** has a *Little boat*, which floats and rocks by itself, and a *Long leaf*.
- Chikku can **pick up the long leaf** and **push the boat with the leaf**, from the grass. Minnu can **put a flower in the boat**.
- *Turn towards: The boat* makes a friend look at it, also while it moves.
- The automatic camera keeps the boat in the picture while someone looks at it, pushes it or puts the flower in (not in the close shots).

### The garden path, the old tree and the little water channel

Two more places of the 2D screen, the **Garden path** and the **Old tree**, made for the long YouTube story of the missing rainbow. These things can be put into them and into the Mango garden (click them under *Things to play with*):

- **Water channel**: dry, a little water, or full; the water can also come running from the right. **Leaves in the channel** hold it back until they are cleared away.
- **Clear a leaf away** (Minnu, Mittu, Kunju, Chikku) takes one leaf or twig off the heap and throws it on a pile. Tick that it is stuck, and the friend pulls in vain.
- **Flower bed**: fresh, thirsty, or waking up one flower after the other. **Water drops** lie on the ground.
- Weather for the scene: *grey* (the colours are a little faded), *the sky clears*, *a rainbow stays*, and *a rainbow appears in the blue sky*.
- A scene can be **a memory**, with a soft white edge, and can show **large letters**, for example the name of the show at the end.
- The story *മഴവില്ല് എവിടെപ്പോയി?* uses all of them. It is wide (1920 x 1080) and has eight parts, because one project of 15 minutes would be hard to edit. Its scripts are in `data/episodes/mazhavillu`.

### Sun, light and long shadows

- **Point** can also go *down at the ground*, and there is a **Puzzled** face, both in the details of a movement.

- **Long shadows**: in the details of a scene, tick *The sun is behind them: long shadows*. A sun stands in the sky and every friend gets a shadow on the grass that does what they do: it walks, stops and jumps with them. In the mango garden, on the path and at the old tree.
- **Down at the own shadow** is a new choice under *Looks*: a friend looks down at their shadow.
- **Sunbeams** (under Things) show how a shadow is made: the light comes down from the sun, the friend standing there stops it, and behind them the ground stays dark.
- **Chikku can point** now too, to the side or up to the sky.

### Kakkachan the crow and his mirror

- **Kakkachan** is drawn after the sheets in `ref-img/kakkachan`. He walks, hops, pecks, talks and **flies** from one place to another: choose where he lands.
- The **low branch** (under *Things to play with*) is a place for him to sit. The **shiny metal** shows whoever stands in front of it, and can throw a spot of light on the ground.
- Episode 09 (*കാക്കച്ചന്റെ കണ്ണാടി*) uses them; its scripts are in `data/episodes/kannadi`.

### Grandpa Fish and the pond

Two more places of the 2D screen, made from `ref-img/backgrounds/river.png` and `underwater.png`: the **Sandy river bank**, where the friends stand and the water behind them moves, and **Under the water**.

- **Grandpa Fish** is drawn after the sheets in `ref-img/meenammavan`. He swims under the water, or puts his head out of it at the bank. He can greet, talk, wait, laugh, nod, look, nudge, circle, be surprised, be shy and sleep, and a voice can be his.
- The **golden pebble** shines through the water. **Pick up the pebble** (Minnu) takes it in her paw; afterwards it lies in front of her.
- **Stirred-up water** makes rings and mud, and gets clear again by itself. Under the water it hides everything for a while.
- Episode 10 (*മുത്തശ്ശൻ മീനിന്റെ സമ്മാനം*) uses all of them; its scripts are in `data/episodes/meen`.

### From caterpillar to butterfly

Also under *Things to play with*, in every place of the 2D screen. Add the **leafy plant** first; the others find their place on it.

- The **caterpillar** sits on the big leaf and can creep along. In the details of the plant, *the caterpillar eats it in this scene*.
- The **chrysalis** hangs from the twig: shut, opening in this scene, or empty. Add the **new butterfly** to the same scene and it comes out; its wings can be small and soft, open slowly, or be open. With no chrysalis it flies.
- **Paru the butterfly** flies round her place, and a voice can be hers: choose her under *Who says it*. She and the caterpillar are drawn after the sheets in `ref-img/paru` and `ref-img/catepiller`.
- **From egg to butterfly** shows the four stages over the whole picture. The weather *the days go by* lets evening, night and morning pass.
- Episode 07 (*പുഴുവിൽ നിന്ന് പൂമ്പാറ്റയിലേക്ക്*) uses all of them; its scripts are in `data/episodes/puzhu`. The butterfly of the rainbow film has no button any more, but that film still works.

### Ball, bubbles and rain

All of this is in the Mango garden of the 2D screen.

- **Things to play with**, at the bottom of the buttons on the left: a red ball, a bubble bottle, floating bubbles and a puddle. Click one to put it into the scene.
- **Push the ball**, **Stop the ball** (turned to the ball, Chikku holds it with both paws; turned away from it, Chikku stops it with the tail), **Try to catch a bubble**. The ball only moves when the friend stands next to it. In the details of that action, *The ball rolls to* sends it to another friend.
- Minnu can **pick up the bubble wand** and **blow bubbles**; the bottle stands in front of her.
- Click a scene to choose the **weather**: sunny, clouds come and it starts to rain, light rain, the rain slowly stops, a rainbow comes out. Minnu gets **a raindrop on the nose**, Chikku walks under a **leaf umbrella**, Mittu and Kunju **shake** the water off, and everyone can **splash in a puddle**.
- Episodes 03 (*കുമിളകളുടെ കളി*), 04 (*കുഞ്ഞുവിന്റെ ചുവന്ന പന്ത്*) and 05 (*മിന്നുവിന്റെ മഴക്കളി*) use them. Their scripts are in `data/episodes`; `common` holds what every episode shares (how to build one, voices, music).

The first episode, **മിന്നുവിന്റെ മാമ്പഴം** (60 seconds, tall), is a project you can open and change under *Open*.

## Make a cartoon

- **YouTube** or **Reel / Short** (top of the window): a wide picture, 16:9, or a tall one, 9:16, for Instagram Reels and YouTube Shorts. The camera finds its own framing for each, so the same cartoon works in both. Switch any time.
- **Build**: add characters and click actions; *Find an action* searches them by name. (Places show up when there is more than one to pick.) Drag clips on the timeline to move them, drag their ends to change their length.
- **Write a scene** (top left) opens a window for your text: one short sentence at a time, in English or Malayalam, with spoken words in "quotes". The right side shows at once what was understood and what will be left out. A line that starts with "Scene 2" begins another scene. Choose *Add at the end* or *Replace all scenes*, then *Make animation*. One Undo takes it back.
- **Camera shot**: choose a close-up, whole body and so on, or press *Frame by hand* and drag the picture.
- **Subtitle**: type Malayalam or English. *Who says it* picks whose mouth moves, or the storyteller, who is not in the picture. Untick *Show subtitles* (above the timeline, or in *Save video*) to leave the words off the picture; they are kept, and mouths still follow them.
- **Friends stay exactly where I put them** (click a scene): normally friends make room for each other by themselves; tick this to place everybody by hand.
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
- `src/engine/cast.ts`: the characters. `src/engine/flat.ts`: the 2D cats (`flatpen.ts`: colours and drawing tools, `flatheads.ts`: heads of Kathu, Kittu and Appu, `squirrel.ts`: Appu's body, `flatkitten.ts`: Minnu on her feet, `flatprops.ts`: her wool, box and rope, `visemes.ts`: her mouth shapes for talking, `flatpup.ts`: how Mittu looks, `puppy.ts`: how Mittu moves, `pupturn.ts`: Mittu seen from all round while chasing the tail, `flatchikku.ts`: how Chikku looks from every side, `chikku.ts`: how Chikku moves, `flatchick.ts`: how Kunju looks from every side, `chick.ts`: how Kunju moves, `flatmum.ts`: how Malu and July look, `mumheads.ts`: their heads, `fur.ts`: their fur, `furtails.ts`: their tails, `mum.ts`: how they move); Minnu's head picture is `public/art/minnu-head.png`. `src/engine/actions.ts`: what they can do. `src/engine/sets`: the places. `shared/catalog.mjs`: names and lists; `kind` says which screen a character or place is on, `only` who can do an action and `near` what the others do instead. `public/thumbs/2d`: the action pictures of the 2D screen, `public/thumbs/mittu` and `public/thumbs/kunju`: those of Mittu and Kunju.
- `src/engine/orchard.ts` and `src/engine/sets/mango.ts`: the mango garden, the climb and the mango. `src/engine/sets/things.ts`: the bushes, rock, pot and grass to hide behind. `src/engine/river.ts` and `src/engine/sets/river.ts`: the river, the bridge and the boat. `src/engine/toys.ts` and `src/engine/sets/toys.ts`: ball, bubbles, puddle and weather. `src/ui`: the screens. `styles.css` holds all colours and sizes, `Prompt.tsx` the "Write a scene" window.
- `look.html`: a page for checking characters and actions while changing them (http://localhost:5180/look.html).
