# Toonloom

Make short cartoons with Minnu the kitten, Mittu the puppy, Kunju the chick, Chikku the squirrel, Malu the mother cat and July the mother dog, and save them as MP4 videos. Everything runs on this computer: making and saving videos uses no AI and costs nothing.

## Start

Needs Node 22.12 or newer, and ffmpeg on the PATH.

On Windows, double-click `start.bat`: it installs what is missing the first time, starts the app and opens the browser. Close its window to stop the app. Or by hand:

```
npm install      # first time only
npm start        # then open http://localhost:5180
npm stop
npm restart
```

`stop.bat` and `restart.bat` do the same with a double click, also when Toonloom was started in another window. While a video is being saved or posted they stop nothing and say so; `stop.bat --force` or `npm stop -- --force` stops all the same. The agent goes on working while Toonloom is stopped.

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
  - **Malu** the orange mother cat (scarf with green leaves) and **July** the Shih Tzu mother dog (red bow, purple collar) are drawn after the sheets in `ref-img/malu` and `ref-img/july`, a quarter bigger than Minnu and Mittu. Both can do all that Minnu can and also chase the tail, tumble over and cheer someone on with a raised paw ("You can do it"). They wave, cheer, sing and laugh sitting down; Both pat the wool sitting down and tumble right over onto the back, head down and paws in the air. Malu laughs sitting back on the grass, leans forward on the hind legs to pull a rope with the front paws, and ends the tail chase standing up with the back to us, reaching for the tail, the sole of one hind paw showing. Startled, both leap up off all four feet and then stand up with the paws before the chest. For peek-a-boo they have their own box on its corner, with four open flaps and a toy block beside it. July pulls the rope with the mouth and runs with the ears flying up. July has no mouth sheet of its own, so it talks with Mittu's mouth shapes. In stories: Malu, mother cat, മാളു, മാലു, അമ്മപ്പൂച്ച; July, mother dog, ജൂലി, ജൂലൈ, അമ്മപ്പട്ടി.
- **3D**: Kathu, Kittu and Appu in the meadow, the treehouse and the house.

### The mango garden

The 2D screen has a second place, the **Mango garden**, made from `ref-img/backgrounds/mangotree.png` (with more grass painted below it, so that the words fit under the friends). One ripe mango hangs on the branch. Click *Mango garden* under *Place*, or use the word mango in your story.

- Chikku can **climb the tree** and **push the mango down**. It falls on the grass by itself.
- Anyone can **share the mango**: it lies on a leaf, cut into pieces. Minnu and Mittu can also **point**.
- *Turn towards: The mango* makes a friend look at it, also while it falls. A camera shot can show *The mango* too.
- Click a scene to choose how the mango is at its start: on the tree, on the grass, cut into pieces, or not there.
- Try this story: "Minnu points up at the mango tree. Chikku climbs the tree. Chikku pushes the mango. Everyone cheers. Minnu shares the mango. Everyone eats."

### Hide and seek

- **Things to hide behind** (*Scenes* on the left, then *To hide behind*): a big bush, a low bush, a rock, a flower pot and tall grass, in both 2D places. Click one to put it into the scene. Click it on the picture to move it, turn it round or take it out.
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

### The echo, the evening and the paint

- **By the rocks** is a place with a rocky hill. Add **Echo** there: when a friend talks or sings, rings of sound fly to the rocks and come back softer. The echo you hear is the same voice added a second time, later and quieter.
- The weather **Evening** makes any 2D garden dark blue with stars. **Firefly** and **A few fireflies far away** glow in it. Chikku can **Move a leaf aside** and **Shrug**.
- **Large paper for prints** lies on the grass. Choose what appears on it: paw prints, chick prints, or two colours that turn into a new one. A tick shows the paper straight from above.
- **Bowl of paint** comes in five colours. Minnu and Mittu can **Press a paw print** and **Push with the nose**; Minnu, Mittu and Chikku can **Show a paw**.

### Does it float or sink?

- Under *Things to play with*: a **Glass tub of water**, a **Grey pebble**, a **Mango leaf**, a **Dry coconut**, a **Flat stone to stand on** and a **Small mound of earth**. Add the tub first.
- For the pebble, the leaf and the coconut choose *The tub of water*: it falls in at a second you choose, or it is in the water already. The pebble sinks, the leaf floats, and the coconut goes under and pops up again.
- Chikku can **Let a leaf fall**. Kunju can jump onto the coconut when it lies in the water, and it carries him.
- Next to the floating coconut, **Tap** and **Stop the ball** put the paw over the rim and onto the coconut: a tap, or holding it. When Kunju stands on it, **Flap** is the captain: wings up, feet on the coconut, bobbing.
- **Banana leaf to sit on** (*Things to play with*) lies flat on the ground in every 2D place. Put a friend in the middle of it and choose **Sit**.
- **Rock like a train**: a friend sits and rocks from side to side. Give it to everybody at the same time and they rock together.
- Chikku standing on such a leaf and doing **Move a leaf aside** lifts its front corner and looks underneath.
- Episode 14 (*പൊങ്ങുമോ? മുങ്ങുമോ?*) uses all of them; its scripts are in `data/episodes/pongumo`.

### The pinwheel and the breeze

- Under *Things to play with*: a **Pinwheel** and a **Breeze with flying leaves**. Put the pinwheel on the **Small mound of earth** and it stands on top.
- For the breeze choose how often it comes, the second it begins and how long it lasts. Dry leaves lift and fly past, and the pinwheel turns. No leaves, no turning.
- **Blow air** (under *Play*, not for Kunju) makes a puff from the mouth. Kunju makes hers with **Flap**. A pinwheel beside them turns.
- Minnu, Mittu, Malu and July also have **Ears up** (they have understood) and **Point with the nose**.
- Episode 16 (*കറങ്ങ് കാറ്റാടീ, കറങ്ങ്!*) uses them; its scripts are in `data/episodes/kattadi`.

### The tiny shell and the clay pot

- Under *Things to play with*: a **Tiny shell** (put it on the low flat stone and it lies on top) and a **Big clay pot on its side**.
- **Lay an ear on it and listen** (Minnu and Mittu, under *Play*): face them to the shell or the pot, a small step away.
- For the shell choose when it tips over, so that three grains of sand fall out, and whether rings of sound drift into it from a small bird.
- Chikku in front of the pot can **Hide in the clay pot**, so that only the tail looks out, and **Look out of the clay pot**. Turn him away from us for the first, towards us for the second.
- Episode 17 (*മിട്ടുവിന്റെ കുഞ്ഞു കടൽ*) uses them; its scripts are in `data/episodes/kadal`.

### Drawing with water

- Under *Things to play with*: a **Wide flat stone to draw on**, a **Coconut shell of water**, a **Picture drawn with water** (a fish, or a squirrel with a great tail), the **Shade of a tree** and **The sun in the sky** (mango tree, path and old tree).
- For the picture choose what happens in the scene: it is drawn line by line, it dries away (thinnest parts first), only its tail dries, or it is drawn again.
- **Draw with a wet paw** and **Stare very closely** (Minnu and Mittu, under *Play*), **Show a fish swimming** (Chikku).
- To dip a paw: **Press a paw print** beside the shell and tick **Into a bowl**. For drops from the paw: **Show the paw** and tick **The paw is wet and drips**.

### The touch-me-not

- Under *Things to play with*: a **Touch-me-not** whose leaves fold up when they are touched and open again, and **Sunlight wandering over the grass**, to show that time goes by.
- For the plant choose what the leaves do in the scene and when. Let them fold at the moment a friend beside it does **Tap gently** or **Stare very closely**.
- Episode 22 (*മിട്ടുവും തൊട്ടാവാടിയും*) uses them; its scripts are in `data/episodes/thottavadi`.

### The bean that grows

- Under *Things to play with*: a **patch of earth with a bean**. Choose what happens in the scene: the bean is dropped in, covered, a green tip looks out, the sprout stands with the brown skin as a hat, the leaves open and the hat falls on Kunju's head.
- Chikku beside it can hold the bean, dig, drop it, pat the earth, reach for the sprout and water it from a leaf; standing, he can put his hands on his hips.
- As weather there is **rain and then sun**, to show that days go by.
- Episode 23 (*ചിക്കുവിന്റെ പയറുമണി*) uses them; its scripts are in `data/episodes/payar`.

### From caterpillar to butterfly

Also under *Things to play with*, in every place of the 2D screen. Add the **leafy plant** first; the others find their place on it.

- The **caterpillar** sits on the big leaf and can creep along. In the details of the plant, *the caterpillar eats it in this scene*.
- The **chrysalis** hangs from the twig: shut, opening in this scene, or empty. Add the **new butterfly** to the same scene and it comes out; its wings can be small and soft, open slowly, or be open. With no chrysalis it flies.
- **Paru the butterfly** flies round her place, and a voice can be hers: choose her under *Who says it*. She and the caterpillar are drawn after the sheets in `ref-img/paru` and `ref-img/catepiller`.
- **From egg to butterfly** shows the four stages over the whole picture. The weather *the days go by* lets evening, night and morning pass.
- Episode 07 (*പുഴുവിൽ നിന്ന് പൂമ്പാറ്റയിലേക്ക്*) uses all of them; its scripts are in `data/episodes/puzhu`. The butterfly of the rainbow film has no button any more, but that film still works.

### Ball, bubbles and rain

All of this is in the Mango garden of the 2D screen.

- **Things to play with** (*Scenes* on the left, then *To play with*): a red ball, a bubble bottle, floating bubbles and a puddle. Click one to put it into the scene.
- **Push the ball**, **Stop the ball** (turned to the ball, Chikku holds it with both paws; turned away from it, Chikku stops it with the tail), **Try to catch a bubble**. The ball only moves when the friend stands next to it. In the details of that action, *The ball rolls to* sends it to another friend.
- Minnu can **pick up the bubble wand** and **blow bubbles**; the bottle stands in front of her.
- Click a scene to choose the **weather**: sunny, clouds come and it starts to rain, light rain, the rain slowly stops, a rainbow comes out. Minnu gets **a raindrop on the nose**, Chikku walks under a **leaf umbrella**, Mittu and Kunju **shake** the water off, and everyone can **splash in a puddle**.
- Episodes 03 (*കുമിളകളുടെ കളി*), 04 (*കുഞ്ഞുവിന്റെ ചുവന്ന പന്ത്*) and 05 (*മിന്നുവിന്റെ മഴക്കളി*) use them. Their scripts are in `data/episodes`; `common` holds what every episode shares (how to build one, voices, music).

The first episode, **മിന്നുവിന്റെ മാമ്പഴം** (60 seconds, tall), is a project you can open and change under *Open*.

## Make a cartoon

The window has five parts. **Top**: name, undo, shape, *Edit* or *Preview*, open and export. **Left**: the library, with *Scenes* (places and things), *Characters*, *Actions* and *Audio*. **Middle**: the picture and the player. **Right**: the details of whatever you click. **Bottom**: the timeline. The edges between them can be dragged, and a double-click puts them back; the two side panels can be closed.

- **YouTube** or **Reel / Short** (top of the window): a wide picture, 16:9, or a tall one, 9:16, for Instagram Reels and YouTube Shorts. The camera finds its own framing for each, so the same cartoon works in both. Switch any time.
- **Build**: click a character to choose them and see their actions, then click an action, or drag it to a friend's track. Each part of the library has a search. Drag clips on the timeline to move them, drag their ends to change their length.
- **Write a scene** (top of the library) opens a page for your text: one short sentence at a time, in English or Malayalam, with spoken words in "quotes". The right side shows at once what was understood and what will be left out. A line that starts with "Scene 2" begins another scene. Choose *Add at the end* or *Replace all scenes*, then *Make animation*. One Undo takes it back.
- **Storyboard**: on the same page, *Upload storyboard (.md)* reads a storyboard file (or drop the file on the text). Each heading like `## Scene 1` becomes a scene, with its place, its length and every spoken line, word for word. What is seen is understood as far as the app knows the words; the rest is listed under each scene, to add by hand. It is a first draft: voices, music and finer movements come after. The file stays with the animation, under *Storyboard* on the right when nothing is selected.
- **New characters**: somebody in the storyboard who is not in the app is named there, with room for **YouTube Shorts links** that show how they should move. The same list is at the end of *Characters*, where you can also add a new one yourself. The app keeps the links and your description; it cannot draw a new friend by itself.
- **Camera shot**: choose a close-up, whole body and so on, or press *Frame by hand* and drag the picture.
- **Subtitle**: type Malayalam or English. *Who says it* picks whose mouth moves, or the storyteller, who is not in the picture. Untick *Show subtitles* (above the timeline, or in *Export video*) to leave the words off the picture; they are kept, and mouths still follow them.
- **Friends stay exactly where I put them** (click a scene): normally friends make room for each other by themselves; tick this to place everybody by hand.
- **Song or voice**: add your own sound file, and tick whose mouth follows it.
- **Export video** (top right): pick *YouTube* or *Reel / Short*, then the quality: 480p, 720p or 1080p. One cartoon can be saved in both sizes; a tall video's file name starts with `reel`.

Space plays and pauses, the arrows go one frame back or on, P shows only the picture. Ctrl+Z undoes, Ctrl+S saves at once (every change is saved by itself too), Delete removes what is selected. **?** lists all of them. None of them works while you type in a field.

## Make with AI (optional)

*Make animation* is free and works offline. *Make with AI* understands any story and is billed to your Claude Console account. To turn it on:

```
ant auth login   # or set ANTHROPIC_API_KEY, ant CLI: https://platform.claude.com/docs/en/cli-sdks-libraries/cli/quickstart
```

A key can also go in a file named `.env` (copy `.env.example`). Restart afterwards. The story text is sent to Anthropic; nothing else is.

## The AI studio

This is the first screen of the app. Write what the next episode is about, choose who is in it, and press *Write the story*, or press *Surprise me*. *Story settings* takes the place and what children should learn. The four steps at the top (write, review, build, preview) show where an episode is. The Minnu Mittu agent (`.claude/agents/minnu-mittu.md`) then works in the background:

1. It shows the whole story as cards, every line word for word. **Nothing is recorded or drawn before you press *Yes, make the video*.** You can also ask for changes or for a different story.
2. It makes the voices, the scenes and the video, has it checked, and adds the title. The bar at the top shows how far it is; it is read from the episode's own files.
3. It writes the texts for Instagram, Shorts and YouTube, each with a *Copy* button.

**A story of your own:** press *Upload storyboard* or drop an `.md` or `.txt` file on the box. A file with headings like `## Scene 1` is copied into `storyboard/` and opens as scene cards, where you press *Make the video*. Any other text becomes the idea, and the agent writes the scenes from it. Nothing in `storyboard/` is ever written over.

**Scripts** shows every story in `storyboard/`: those waiting for a video, drafts by the agent, and those with a video. Open one to read it scene by scene. *New script* is a page to write a story yourself, scene by scene, choosing who says each line; no AI is used, what you type is kept in this browser until you save it, and it becomes a file in `storyboard/` like all others. *Add scripts* takes one or more `.md` or `.txt` files; nothing is ever written over, and a script that is there already is not added twice.

**Assets** shows the backgrounds of the app, your background pictures (`ref-img/backgrounds/`), your asset sheets (`ref-img/asset-imges/`) and every thing that is drawn already. The search also finds what is on a sheet, for example *kite*. A picture you put into one of these folders appears by itself; the names of the things on a sheet come from `.claude/skills/minnu-episode/references/assets.md`.

**Characters** shows the main characters (Minnu, Mittu, Kunju, Chikku), the grown-ups Malu and July, the guests and the new ones. Everybody who is drawn has a page with a picture, a description, looks, clothes, size, movement and the names to write in a story, taken from the character document (`shared/profiles.mjs`); *Change details* changes them, and the change is kept in `ref-img/<name>/character.json`. *New character* takes the name, the details, reference pictures (PNG, JPG, WebP) and motion references (YouTube links, or MP4, WebM and MOV videos). Everything lies in `ref-img/<name>/`: the pictures, `motion/` and `character.json`. Saving does not draw anybody: name the character in the idea of an episode, and the agent asks for your yes before it draws. What you take out is moved to `data/removed-references`, not deleted.

You can close the page meanwhile; the agent goes on even when Toonloom is restarted, but not when the computer is switched off. Then press *Go on*. It makes one video at a time, and beside it it can write one story: for that it uses only the skill `minnu-story` and touches nothing of the video. A story you like meanwhile is kept under *Stories waiting for a video*. An episode that is being made in Claude Code can be watched here too, but is answered there.

It uses Claude Code with the sign-in of this computer, so your Claude plan; the voices cost ElevenLabs credits. It works in Claude Code's own *auto* mode: steps that its safety check refuses are not done. Connectors such as Gmail are switched off for it. The conversations lie in `data/agent`.

**Dark mode** (bottom left) switches the studio between cream and navy; this browser remembers it. **Open the editor** (below it) leads to the timeline, and **AI studio** (top left) back. **Episodes** shows everything in the folder `episodes/`, to watch, download or post.

## Instagram statistics

**Instagram** (top right), page **Statistics**, shows how the show is doing on Instagram: followers, views and people reached, each day in a chart, every reel with its views, likes, comments, shares, saves, how long people watched and how many skipped it, and the age, country and city of the followers. It compares the last 7 or 30 days with the days before. It only reads; it never posts or changes anything. It works without Claude and costs nothing.

It needs an access token from Instagram. Without one the page says what to do:

1. The Instagram account must be a professional account (creator or business).
2. On developers.facebook.com, open or make an app with Instagram, go to *API setup with Unified login* (older apps: *with Instagram login*) and press *Generate token* beside the account. The token needs the permissions `instagram_basic` and `instagram_manage_insights` (older apps: `instagram_business_basic` and `instagram_business_manage_insights`). For the show this is the app *EduManager* and the account *minnu_mittu_cartoon*. If the list of Instagram accounts in the popup is empty, first add the account to the business portfolio (Meta Business Suite, *Settings*, *Instagram profiles*, *Add*).
3. Put it into the file `.env`: `IG_ACCESS_TOKEN=` and then the token. Save, and press *Check again* on the page; no restart is needed. A token that begins with `EAA` also needs `IG_USER_ID=`, the number shown with the account. `IG_GRAPH_VERSION` is optional (`v27.0`).

A token works for about 60 days. Then the page says so, and you put a new one in the same place. The token stays in `.env` on this computer: only `server.mjs` uses it, the browser never gets it, and `.env` is not in git.

- A dash (–) means that Instagram gave no number. It can take up to two days to count, and it tells nothing about the followers of an account with fewer than 100.
- The reels are in the order of shares and saves for every 1,000 people reached. The *interaction score* counts a save 3, a share 2 and a like 1, for every 100 people reached.
- To look at the page without an account, `test/instagram-sample.mjs` pretends to be Instagram, with made-up numbers; the first lines of that file say how. The page then shows *Sample numbers*. `npm test` checks the calculations and the errors with it.

## Sending to Telegram

Every episode has the button *Send to Telegram…* on its page (below it stand the texts for Instagram and YouTube out of `posts/`, each with a button to copy it). It sends the video, with a text you can change, to one chat of yours. Nothing is sent before you press *Send*. It is set up once:

1. In Telegram, write to **@BotFather**, send `/newbot` and follow it. It gives you a token. A bot you already have works too.
2. Put it into the file `.env` in this folder as `TELEGRAM_BOT_TOKEN=...`. Keep it to yourself: whoever has it can use your bot.
3. Write "hello" to your bot in Telegram, or add it to a group and write there.
4. Open *Send to Telegram…* again. The page shows the line `TELEGRAM_CHAT_ID=...` to copy into `.env`.

A bot may send 50 MB at most. For a larger episode a smaller copy is made first; the file in `episodes/` stays as it is. `telegram.mjs` does the work; `test/telegram-sample.mjs` is a pretended Telegram for trying it out.

## Strategy, assessment and posting

They are the other pages of **Instagram**.

- **Strategy** opens with the numbers of last time and reads newer ones meanwhile. It says what to work on first, what to post in the next days and at what time, what the numbers show so far, and which kind of story is running out. It is worked out from your own numbers and files, without AI. With few reels it says that it is too early to tell. A reel that was posted from somewhere else must be matched with its video once, so that the plan does not suggest it again.
- **Assessment** looks at a storyboard from `storyboard/`. The quick look (opening, questions, pace…) costs nothing. **Write hooks and ideas** asks Claude for a review, five openings for the first 3 seconds, two captions, and ideas for comments, saves and shares. It uses Claude Code with the sign-in of this computer, not an API key, takes about a minute and is kept in `data/assessments`. It never changes a storyboard. `CLAUDE_BIN` (where Claude Code is) and `CLAUDE_MODEL` (`opus`) are optional.
- **Post** puts a finished video on Instagram as a Reel, now or later. You choose the cover and the caption, and it asks once more before it posts. The first caption comes from `posts/<name of the video>.md` when there is one. `data/instagram-posts.json` remembers what is posted: the same story is not posted twice, and after a lost answer Toonloom first looks whether the video went public. It cannot know what you have planned in the Instagram app.

Instagram fetches a video from the internet, so posting needs a bucket (Cloudflare R2, as in Cadence):

1. Make a bucket for this show, for example `minnu-mittu`, and switch on its *Public development URL* or connect a domain.
2. The key must be allowed to read and write objects in this bucket.
3. Fill in the `S3_` lines of `.env` (see `.env.example`). They have the same names as in Cadence; only `S3_BUCKET` and `S3_PUBLIC_BASE_URL` differ. Press *Check again*; no restart is needed.
4. The Instagram token also needs the permission `instagram_content_publish`.

After posting, the video is deleted from the bucket.

**Later** needs the publisher, a small app of its own on a server: `../toonloom-twin`. It posts at the planned time, also while this computer is off. Its README says how to put it on a server; then fill in `TWIN_URL` and `TWIN_API_KEY` in `.env`. The page **Planned** shows what waits there; you can change the time and the caption, post at once or take a plan away. A planned story counts as taken: it cannot be posted from here as well, and Strategy does not suggest it again. While Toonloom runs, it asks the publisher every 10 minutes what became of the plans, and then deletes their videos from the bucket. **Sync now**, on the pages Planned and Calendar, asks at once; on the Calendar it reads YouTube anew too.

`npm test` posts into a pretended Instagram and bucket (`test/posting-sample.mjs`), never into the real ones.

## YouTube

The screen **YouTube** puts a finished video on the channel, straight from this computer. No bucket and no publisher is needed. An upright video of up to 3 minutes becomes a Short by itself, every other one a normal video; the same story may be there as both.

- **Upload**: choose the video, its cover, title, description and tags (they come from `posts/`), and who sees it: *Only me*, *Everybody, now* or *Everybody, later*. A planned video is uploaded at once and stays private; YouTube itself makes it public at its time, also while this computer is off. "Made for kids" is ticked, because the show is for children up to 5.
- **On the channel**: what is planned, private and public, with views and likes. A planned video can get another time or become public at once. Texts are changed, and videos deleted, in YouTube Studio. A video you uploaded by hand is recognised by the Malayalam title of its story; if not, say once which one it is. Toonloom then does not upload the same story again.

It is set up once:

1. Make [a new project](https://console.cloud.google.com/projectcreate) in the Google Cloud console, for example `toonloom`.
2. In this project, open [YouTube Data API v3](https://console.cloud.google.com/apis/library/youtube.googleapis.com) and press *Enable*.
3. Open [Google Auth Platform](https://console.cloud.google.com/auth/overview), press *Get started* and fill it in. As audience choose **External**.
4. Under [Audience](https://console.cloud.google.com/auth/audience) press **Publish app**, so that it is "In production". In "Testing" the sign-in runs out after 7 days.
5. Under [Clients](https://console.cloud.google.com/auth/clients) make a client of the type **Desktop app**. Put its two values into `.env` as `YT_CLIENT_ID=...` and `YT_CLIENT_SECRET=...`. Keep them to yourself.
6. Open **YouTube** in Toonloom, press *Sign in with Google*, choose the channel and allow it. Google warns that it has not checked the app; it is your own, so press *Advanced* and go on.

Do not choose "Personal" as the type of the project: it lets in only the very account that made it, and then Google answers `client_user_mismatch` for a channel with an account of its own. It cannot be changed later, so make a new project. If Google says `redirect_uri_mismatch`, make a client of the type *Web application* instead, with `http://127.0.0.1:5180/api/youtube/back` as its authorised redirect address (not tried yet).

When the connection breaks, press Upload again: it goes on where it stopped, and the video never appears twice. Google allows 100 uploads a day. The sign-in is kept in `data/youtube-signin.json`, and `data/youtube-posts.json` remembers which video is which. `youtube.mjs` does the work; `test/youtube-sample.mjs` is a pretended YouTube for trying it out.

## Calendar

The screen **Calendar** shows month by month what goes out on Instagram and on YouTube, and what is out already. Choose a day to see its videos, change a time, or plan another one for that day. It knows the reels that wait at the publisher, those Toonloom posted or that you ticked on the page Strategy, and the newest 200 videos of the channel. What you plan in the Instagram app itself it cannot see. `calendar.mjs` puts it together.

## Where things are

- `data/projects`, `data/assets`, `data/exports`: your cartoons, sounds and videos. Back up this folder.
- `src/engine/cast.ts`: the characters. `src/engine/flat.ts`: the 2D cats (`flatpen.ts`: colours and drawing tools, `flatheads.ts`: heads of Kathu, Kittu and Appu, `squirrel.ts`: Appu's body, `flatkitten.ts`: Minnu on her feet, `flatprops.ts`: her wool, box and rope, `visemes.ts`: her mouth shapes for talking, `flatpup.ts`: how Mittu looks, `puppy.ts`: how Mittu moves, `pupturn.ts`: Mittu seen from all round while chasing the tail, `flatchikku.ts`: how Chikku looks from every side, `chikku.ts`: how Chikku moves, `flatchick.ts`: how Kunju looks from every side, `chick.ts`: how Kunju moves, `flatmum.ts`: how Malu and July look, `mumheads.ts`: their heads, `fur.ts`: their fur, `furtails.ts`: their tails, `mum.ts`: how they move); Minnu's head picture is `public/art/minnu-head.png`. `src/engine/actions.ts`: what they can do. `src/engine/sets`: the places. `shared/catalog.mjs`: names and lists; `kind` says which screen a character or place is on, `only` who can do an action and `near` what the others do instead. `public/thumbs/2d`: the action pictures of the 2D screen, `public/thumbs/mittu` and `public/thumbs/kunju`: those of Mittu and Kunju.
- `src/engine/orchard.ts` and `src/engine/sets/mango.ts`: the mango garden, the climb and the mango. `src/engine/sets/things.ts`: the bushes, rock, pot and grass to hide behind. `src/engine/river.ts` and `src/engine/sets/river.ts`: the river, the bridge and the boat. `src/engine/toys.ts` and `src/engine/sets/toys.ts`: ball, bubbles, puddle and weather. `src/engine/storyboard.ts`: reads storyboard files. `src/ui`: the window. `App.tsx` puts it together, `Toolbar.tsx`, `Library.tsx` (its four parts are in `tabs`), `Preview.tsx`, `Inspector.tsx` (one file for each kind of thing in `inspect`) and `Timeline.tsx` are its parts, `layout.ts` remembers their sizes, `Prompt.tsx` is the "Write a scene" window, `Newcomers.tsx` the new characters, and `styles.css` holds all colours and sizes: navy for the editor, cream for the studio (`.studio`). `Brand.tsx` has the logo, the small coloured pictures on the buttons and the four steps. `public/brand`: the logo files `logo-*.png`, cut from the sheets `ref-img/logo-2027-*.webp`.
- `instagram.mjs`: asks Instagram for the numbers. `strategy.mjs`: the plan. `assessment.mjs` and `claude.mjs`: the review of a story. `posting.mjs` and `bucket.mjs`: posting. `twin.mjs`: the plans at the publisher (`../toonloom-twin`). `show.mjs`: the stories, the finished videos and what is posted. `src/ui/Instagram.tsx`: the window, with its pages `Strategy.tsx`, `Assessment.tsx`, `Post.tsx`, `Planned.tsx` and `Statistics.tsx`.
- `pictures.mjs` and `src/ui/Assets.tsx`: the page *Assets* with all backgrounds and sheets. `agent.mjs`: starts the agent and reads what it does. `service.mjs` and `src/ui/Trouble.tsx`: what is shown when ElevenLabs, Claude, Instagram or another service fails: one card with the service, its own answer, what to do, and *Try again*. `src/ui/Studio.tsx` and `src/ui/Work.tsx`: the AI studio. `src/ui/Episodes.tsx`: the finished episodes. `src/ui/Scripts.tsx`: the scripts. `characters.mjs` and `src/ui/Characters.tsx`: the characters. `src/ui/route.ts`: which screen is open; it stands in the address, so the Back button works.
- `look.html`: a page for checking characters and actions while changing them (http://localhost:5180/look.html).
