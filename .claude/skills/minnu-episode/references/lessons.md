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
