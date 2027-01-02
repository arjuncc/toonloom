# What to look for

## The user said so

- **Voices always.** An episode without voices is not finished. Children's voices, never adult ones; no voice pitched up by computer. The cast is decided (in `data/episodes/olichukali/eleven/ep2.mjs`); keep it.
- **The user's words exactly.** Everyday spoken Malayalam, four little friends playing, no lessons preached.
- **No steady or swelling noise** (wind, water, leaves): it was heard as the sea. Use music, birds and single sounds. A river is a few drops.
- **Bodies never overlap** or run through each other, and nobody hides the one the shot is about.
- **Whoever holds a thing faces it**, with the paws on it. Chikku once held the ball backwards.
- **Things move briskly.** A rolling ball that crawls looks broken: about 1.5 to 2.5 lengths a second while it is seen. (A boat on calm water may be slower.)
- **Title and jingle after the story**, not in front.
- **Subtitles off** in the video.
- **Only characters from `character-list/`; tell the user about any new one before making it.** The talking butterfly Minnaminni in the rainbow film came from the storyboard, was not in the folder, and was built without asking.
- Minnu, Mittu, Kunju and Chikku lead; Malu and July when the story needs them. Kathu, Kittu and Appu are switched off.
- The user edits projects in the app. Never write over one without comparing; `mampazhv` and `olichu02` are the user's.

## Checks keep finding

At cuts:
- a friend stands, sits or looks the other way on the two sides of a cut, or jumps to another place
- a thing (ball, boat, flower) is somewhere else, or has another size
- all have walked off at the end of a part and stand there again at the beginning of the next
- the friends have changed places, or one lands where another stands
- the weather jumps back (a bright sky turns grey again)

In the frame:
- a head cut by the edge; four friends in a shot that is too small
- half a face, an ear or a tail of a neighbour poking into a close-up: move the neighbour a little or tighten the shot
- the friend who speaks is not in the picture
- a close shot of a thing (flowers, water, a butterfly) shows a friend behind it without a head, or ears along the lower edge
- a flying thing is cut at the top: feelers and wings need more room than its middle
- the moment of the story (the rainbow comes) begins in a shot that shows only a piece of it: begin it wide
- an empty picture for more than about two seconds
- a held thing sweeps over a friend's face

In the movement:
- a push begins before the paw arrives, or the paw, foot or leaf does not reach the thing
- a thing held at one end leaves the paw or the target when the friend leans or the target moves: check the whole push, not only its start
- a thing in the hand disappears or flashes when the action ends: let the action run to a cut, and show the thing lying there afterwards
- a very short step to the side makes a friend turn round for a moment: let it stand still instead
- a wave seen from the side hides the hand: whoever waves faces the camera, and turns before the shot begins
- a small thing that looks like something painted in the picture (a pink flower before pink flowers): give it another colour
- `look` turns Kunju's head right round when Kunju faces left or right: only a yellow ball is left. Use `idle` for Kunju
- whoever speaks looks at us or to the side, not up to the sky: with the head back the beak or mouth cannot be seen
- a friend sits in the last picture before a cut and stands in the first one after it
- a friend stands behind a post, rail or reed painted in front
- a friend runs with its back to us
- the paw pulls at one leaf and another one moves: `order` on the heap says which goes when
- Mittu's spin draws the tail over the face for a moment; `dance` is safer in a close shot
- something is cut off by an invisible plane (a flat sheet that writes depth): look closely where a thing crosses the edge of the grass

In the sound:
- the mouth stops before the voice does, or moves during somebody else's line (laughing, cheering and flapping open the mouth too)
- a small sound nobody can hear, or one that covers a word
- a silent hole: with no noise bed under it, it stands out
- a line with long pauses (counting) gets mouths in the wrong places: `say(34,95.2,1,[['one',0],['two',1.25]])` gives each piece its second

Tests that mislead:
- pictures made with `snap` have no sound, so mouths stay shut; judge mouths in the saved video
- a comparison with an older video differs in rain lines and mouths only: look before calling it broken

## Found in Episode 07 (December 2026)

- The storyboard asked for 16:9, the user wanted it upright. Say in the first message which shape is being made.
- When the user puts drawings of a character into `ref-img/`, they decide the look: compare from the front and while turning, side by side.
- A thing that comes out of another one (a butterfly out of its case) must be cut off at the outline of that thing until it is really out; feelers and wing tips stuck out before.
- A plan made for a wide picture does not fit an upright one: friends need new places (about 1.9 apart), tall things must be taller, and flying things must keep to the middle.
- With too little free memory for two pages (under about 2 GB), save a long upright story as two shares one after the other: `saveShare('<id>', 0, 51)`, then `saveShare('<id>', 51, 105)`, then `node parts.mjs <id> <share1> <share2>`. Cut at a cut. The first share can be checked while the second is saved, and a fault costs only one share.
- A neighbour's nose, ear or tail in a close-up was the commonest fault: whoever arrives must be there and still before the close-up begins, and give each close-up its own check at its first and last picture.
- Whoever speaks to somebody at the side needs `face:'left'` or `'right'` in `line()`; with `camera` Kunju's head turns away while speaking. `stay:1` keeps the others from flipping round when somebody else begins to speak.
- The clip of a drawing must follow what covers it, or wings look torn. Rather let the part grow (`tuck`) than cut it.
- What the story promises (landing on a flower) must happen while it is in the picture, not behind another shot.
- A flat drawing that touches the ground needs `near` (0.55) in `Life.at`, or the lawn cuts its foot and shadow off in a straight line.
- Friends outside the picture are no longer drawn, which makes close-ups quicker to save.

## Found in Episode 08 (December 2026)

- A close-up on one friend while the others stand near always caught a strip of a neighbour or a neighbour's shadow. Give the close-up a scene of its own (a new border in `LEN`) with only that friend in it; the places stay the same, so nobody jumps.
- With long shadows the whole shadow must be in the picture too: tail tips, ears and raised arms reach further than the friend. When somebody stands up on two legs, the shadow gets twice as long; look at the last cheering shot friend by friend.
- "Points down" and "looks down" from the storyboard must be seen without the text: `point` with `low:true`, `idle` with `face:'shadow'`. A lifted paw at the side looks like a wave.
- Laughter begins only after the last word of the line, not after the time the storyboard gives.
- The first check by the independent agent failed the video on things I had looked past, and it missed one that I found later. Do both: look yourself, and have it checked.

## Found in Episode 09 (December 2026)

- A wide shot in the place `path` ends at about 6.3 across; beyond that the picture has no more to show.
- Nobody stands under a branch until the bird has left it, and nobody turns round there: the head passes over the bird's feet. The bird starts first.
- A paw that polishes and a foot that lands must really touch. Look at 10 pictures a second.
- A speaking friend must show the mouth: turned a quarter away the beak hides it.
- Shadows and other sheets lying on the ground must not write depth, or they cut whatever stands behind them.
- An elder's voice needs a check for tone as well as age: warm, not gruff.

## Found in Episode 10 (December 2026)

- Somebody in the water behind the friends is covered by them quickly. Turn the fish to the camera when it stands between two friends; then it is narrow. Give it more distance when it swims in a circle.
- Moving water tears the outline of a boat or leaf that touches it (small black dashes). `waters(..., trim)` keeps the movement a few points away from outlines.
- A thing put down must not lie on the ground while the paw still shows it: let the action end 0.15 s before the cut.
- A shot under the water is a good way to show what lies in the water; from the bank it is small.
- The speaker's close-up begins with the first word, not a second later.

## Found in the short special (December 2026)

- When a line names a thing ("this little twig"), the right thing must be in the beak or paw at that moment. In a leaf heap, pieces 3 and 6 are twigs; choose them with `order`.
- Two friends who arrive one behind the other: the one in front must start first and stay a body and a tail ahead. Chikku's tail is long and covers faces.
- The painted garden has a pale star in its lower right corner (about x 11, y -1). Keep the right edge of wide shots under x 10.7.
- A shot that follows running water: aim a little ahead, so that the water fills the right half; look at its first and last picture.
- If saving stays at its last pictures and the file keeps growing, the video writer has not noticed the end. Repaired in `server.mjs` on 29 December 2026; a server started before that needs a restart.

## Found in Episodes 11 to 13 (December 2026)

- A thing moved by a hand must be held by it first. A leaf sank before the paws touched it: draw it so that its tip is where the paws are, and let it start only when they have closed.
- Friends who watch something in the air look up: `face:'sky'`. Otherwise they look straight ahead at nothing.
- An `idle` clip longer than 4.5 s makes the friend sit down. Split it.
- A friend who faces 'camera' stands turned to the left. After an action to the right this is a sudden turn; let them speak with `face:'right'` instead.
- Two rounds of drawing shapes on top of each other in one path need the same direction (clockwise), or holes appear where they cross.
- Two who run together: work out head and tail (.75 each way) for the way there and the way back. The turn is where they touch.
- Put all times of a story with many touches into one `times.mjs` that make.mjs and sound.mjs both read; then every sound sits on its touch.
- Close-ups of the faces one after the other (.8 s each) show small things, such as a dot on a nose; in the group picture nobody sees them.
- When more than two call at once, the rings of sound must pass above the heads.

**From the first check of Episode 13 (failed, then repaired)**
- A friend must never walk through a bowl or another thing on the ground. When the way leads past it, cut: the next scene begins with the friend already on the other side.
- Whoever stands beside something in the last picture of a scene is also in the next one when that shows the same spot, or it looks as if they vanished.
- A paw that goes into a bowl: `press` with `low: true`, the friend's middle about 0.85 from the middle of the bowl. The paw changes colour only while it is hidden behind the rim (about 0.5 s after the start).
- An upright picture of the mango garden shows about 5 units across at the depth of the paper, however large the shot is asked for. Four friends and three bowls do not fit; show those who matter.
- When all come running into a wide picture, start the small one in the middle later, so that nobody crosses.

## Found in Episode 14 (December 2026)

- Save with a server that does not watch the files, or a change by the user or another session (even in `.env`) reloads the page and the saving stops after minutes: `CHOKIDAR_USEPOLLING=1 CHOKIDAR_INTERVAL=2000000000 PORT=5296 node server.mjs`. After a change in `src/` start it again and open the page with a new `?v=`.
- After a change in the drawing code look whether the pictures really changed. The page may still show the old code; opening it with a new `?v=` helps.
- Something high on a mound is not reached by `kick` (low paw) or `shove` (nose near the ground): `point` puts the paw on it at about .85 high.
- Whoever comes in while speaking must be in the picture with the first word: begin the shot further out and let it follow.
- Kunju alone in a close-up beside Chikku always caught the tail: a scene of its own (a border in `LEN`) is quicker than moving friends.
- A canvas that is used again keeps its settings: set `globalCompositeOperation` back before drawing, or things vanish in every second picture.
- What the independent check found and what helped: a close-up of a thing showed Minnu behind it without a head (keep the whole speaking face in it and move in slowly instead); Minnu's back end stood in Mittu's close-up (Mittu got a scene alone); "holding" hands that ended beside the thing or behind the glass (look at every hand that holds in a LARGE picture); beating wings over a neighbour's face (check a movement at its widest, not at its beginning).
- Have the **cut** voices (`takes/finN.wav`) written down again, not only the takes: a cut had kept a wrong extra word at its start.
- When a correction takes a movement out, read the storyboard sentence again: Kunju's raised wings ("like a proud captain") got lost that way, while their sound stayed.
- A jump away from the audience ended with the back of Kunju's head for two pictures. Mended in `places.ts` (`headingAt`); still look at every picture of the first 0.3 s after a landing.

## Found in Episode 15 (December 2026)

- Chikku's tail reaches about .8 behind him. Next to a bigger friend let him look towards that friend, or the tail lies over the neighbour's face; looking at us he needs about 1.45 to the next one.
- A standing Minnu or Mittu who looks at the camera turns the body to the LEFT. Frame the shot for that (head at the left), and give the actor's first `face` in the new scene as it was before the cut, so that the turn is seen and does not happen on the cut.
- Name the scenes in make.mjs (list of [name, begin]) instead of counting them; then a new scene in the middle changes nothing else.
- Four friends side by side need a wide shot of about r 4.9 in upright pictures; between the wide ones show one friend alone in a scene of its own.
- Rocking and other small movements vanish in a wide shot: look at two opposite moments side by side, and check that all lean the same way.
- The voices often say a counted or called word twice. Listen for it in the takes and cut with `@from-to`; long directions count as credits too: 20 lines with 3 takes each cost 2,442.
- What the independent check found and what helped: a leaf at the edge whose friend was not in the scene (put the friend in, or frame the thing out; one scene with several shots is safer than several scenes); mouths wide open while somebody else counts (`hush: true` on the clip keeps the mouth shut); `showpaw` looked like a wave (`face: "shadow"` makes her look down at the paw); a turn one picture before the cut, because `line` turns the speaker .25 s before the first word (begin the scene .26 s before the line).
- Kunju seen from the side cannot show the wing. For pointing beside the body: `point` with `face: "camera"` and `low: true` (to the left, with `up: true` to the right).
- The reel file is there from the first second of saving. It is ready only when `ffprobe` shows all 1800 pictures or `made` in the page names it.

## Found in Episode 16 (January 2027)

- In the garden the back flowers hide the feet of friends who stand at z about 1. Put the friends and their things at z 2.8.
- Two friends who must stand close (Minnu and Mittu beside each other) should sit: standing they need about 1.6 to 2 between them, sitting about 1.4. `puffair` keeps a sitting friend sitting.
- When a friend sits, give the next scene a short `sit` at its start, and keep them sitting over the cut.
- A friend who spins goes round a little to the side: give the last wide shot room on that side.
- A thing that moves only while something else happens (the pinwheel and the breeze) gets the times in one place (`gusts` in make.mjs), and `sound.mjs` plays its notes in the same times.
- `say.mjs cost` before making voices; a line cut too close can sound unclear, two more takes of that one line cost little.
- Two things the independent check found in the first saved file: a raised tail of a friend who walks in can lie over the next face (let the first one sit down before the second comes), and a friend turned to us swings the tail over the thing beside it (Chikku stays side on next to the pinwheel).
- Air from a sitting friend goes over the friend's own face if it leaves the mouth sideways: the puffs start beside the cheek and fly in an arc over the heads.
- A written action (pointing, ears up, looking from one thing to another) needs its own clip; the spoken line does not replace it.
- `wave` and `point` make a sitting Minnu or Mittu stand up in one picture. Use them only when standing.
- Saving needs about 2 to 3 GB of free memory. "ran out of memory for the pictures": wait until memory is free, load the page again and save without taking pictures first.
- `face:'sky'` threw a **sitting** kitten's head so far back that it came off the body in a close-up (the app now holds it to a small tilt for a sitting kitten or puppy). Look at a close-up of every look up, enlarged at the neck.
- Air puffs must be looked at for **each** blower: one who stands close to the thing, or is seen from the side, can end up with none.
- After changing anyone's starting facing or place, step through every picture around the start of their next clip and around each cut: a head can turn for a single picture, which a contact sheet never shows.

## From Episode 17 (the tiny sea in the shell)

- `headR` is counted on the screen, not by the side a kitten or puppy faces: leaning the ear onto a thing needs the sign of that side (`c.left` in `listen`). Look where the *ear* is, not only that the head leans.
- Somebody who goes **into** a thing: show the head at the opening, cut to another face, and cut back with only the tail inside. Shrinking him in the air, letting him get dark from behind and turning the tail over inside the pot were all refused by the check. The tail stays small, on the far side of the opening, and ends behind the near rim.
- What is cut off at a thing's opening must stand at the same depth (z) as that thing, otherwise the cut is beside it.
- A tail swings to the other side when the facing changes: give both sides of a cut the same facing, also for a friend of whom only the tail is seen.
- A friend in front of another's chest hides the pointing paw: make room between them, then point with `up`.
- A wait over a cut (paws over the eyes): `count` with `low` keeps them there, with `held` it goes on and one eye peeps.
- A project file that did not exist when `chrome.mjs on` was started is not found: after the very first `make.mjs`, off and on again. Several starts in a row with other programs open ran out of memory; black pictures or a save that stands still mean: off, wait, on, save.

## From Episode 18 (Minnu's water fish)

- A line, a print or a splash must come from the paw. The first saved file failed because the pictures drew themselves and the paw stopped above the water. Look at every touch enlarged, at 6 to 10 pictures a second, **before** the first saving.
- "It is gone" needs the empty place in the same shot as the one who says so.
- One who stands at the edge of a shot only with a tail, half a face or a back is a fault each time. Count half the width of the shot (height x 9/16) and the whole friend with tail before choosing the numbers; for a close-up of one friend make a scene of its own without the others.
- Standing to sitting is another drawing: put it on a cut, and keep the same facing, otherwise the tail jumps to the other side.
- `surprise` ends with Chikku's hands on his cheeks, over his mouth: let it end before he speaks.
- Beside somebody small (Kunju) leave room for the big friend's raised tail and for a pointing paw.
- A blink falls wherever the time puts it: a friend who says "I will not blink" blinked in the middle of the line. `peer` no longer blinks; step through every picture of a close-up of eyes, and again after each change of the scene times.

## From Episode 19 (the yawn that hopped away)

- The first saved file failed because Minnu's head left her shoulders in `nose` while she sat. A movement made for a standing friend must be looked at enlarged when it is used sitting (and the other way round). `nose` now only leans a little when the friend sits.
- A yawn easily looks like laughing. It is a yawn with: no smile, eyes closed and not squeezed, the mouth much wider than for any word (`gape`), the head back, a slow opening and a quick end.
- A mouth that is open over a cut needs `stuck` before the cut and `held` after it. Otherwise it shuts for two pictures.
- When all sit for the whole film, set `sits` on every actor; otherwise they get up at the beginning of each scene.
- `evening` in another place than before: look at the whole sky. In the mango garden a strip of rainbow and grey clouds showed (corrected in `toys.ts`).
- "too short ... idle" from `make.mjs`: a line begins just after a scene border. Put the border exactly .25 s before the line.
- "Only a tongue!" needs the mouth seen close. What a line names must be seen large while, or just before, it is said.
- `Failed to fetch` after a very long saving: the computer had probably gone to sleep. Off, on, save again.

## From Episode 20 (big Kunju behind the bowl)

- Glass that enlarges hides the face of whoever is half behind it. Keep a speaker's whole face either in the bowl or beside it, and nobody walks face first behind it: let him stand there when the scene begins.
- The same friend must always pass on the same side of the glass (behind it: z smaller than the bowl's). In front once and behind the next time was refused.
- "She points at it" needs a standing friend, room between paw and thing, and the thing in the same shot, with what it shows.
- One who talks about his own tail must look at it: `look` with `back`.
- Look through the first half second of every reveal: a blink there spoils it. Another actor id moves the blinks.
- Laughter needs at least 1.3 s after the last word. Plan it before the scene times.
- `path`, close shot near the flowers at the left: a seam of the painted background shows. Frame lower.
- Chikku running towards us: a speed line crosses his eye. Put `steady` on the run clip.

## From Episode 21 (Minnu is a statue)

- The tip of a tail tears when `tailF` is large in a swing. Swing with `tailP`, and look at the tip in every picture.
- Something that flies is cut off by a level line at the edge of the friend's own drawing. Let it fade before that edge.
- A `laugh` that ends with the film goes back to sitting in the last third of a second, and Malu's tail whipped over Minnu. Use `sit` with `glee` to the end, and step through the last second picture by picture.
- When a `cheer` ends, Mittu comes down further forward. Leave room for Kunju.
- "Now you are free": everybody must visibly move, not only the ears. Mittu was the weak place.
- A thing called `butterfly` counts as a character with a face. The faceless little one of `statue` does not.

## From Episode 22 (the touch-me-not)

- After "a touch folds the leaf", nothing may touch an open leaf by accident. A waving paw that only crossed a leaf was refused: leave clear air between paw and plant at the widest point of the wave.
- One folded leaf hides behind its open neighbour. When others talk about it ("it is asleep"), let the lower leaf on the same side fold too.
- Kunju turned half away showed a grey, half-transparent far eye (corrected in `flatchick.ts`: it is there or not, never in between).
- A tail that has to brush something: put the friend so near that the rump almost touches, and a little in front (larger z).
- `fit.mjs` can cut off a soft first sound ("ര" of രാരീരം). Have sung lines heard again after cutting.
- A group shot of Mittu to Chikku needs about 5.3 in `U`; with less Chikku's face or a tail is cut off.

## From Episode 23 (Chikku's bean)

- A movement borrowed from another thing (`held` with a leaf) put the paws over his mouth, and the leaf hung in the air. What is held needs its own hands: chest height, mouth free, up to the last picture.
- Drops must start at the tip of the very leaf that is held. Look at it enlarged; in small pictures they seem to come from the plant.
- Hops must be finished before a cut, never half way.
- What somebody holds in the next shot should lie in the grass in the shot before.
- A sniffing pose at the end of a walk puts a leg over the muzzle. Mittu walks with his nose down (`shove`) all the way instead.
- A reach shows only when the hands begin low. Start of the clip: arms down.
- The first picture of a scene is wrong when a clip begins a little later than the scene. Begin it exactly with the scene, or before.
- Group shots: let Minnu sit, or her tail lies over Mittu's face.
- Listening models disagree about a child's age from one try to the next. Ask several times before buying more takes; four extra takes of one line were no better.
