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

## Found in the short special (December 2026)

- When a line names a thing ("this little twig"), the right thing must be in the beak or paw at that moment. In a leaf heap, pieces 3 and 6 are twigs; choose them with `order`.
- Two friends who arrive one behind the other: the one in front must start first and stay a body and a tail ahead. Chikku's tail is long and covers faces.
- The painted garden has a pale star in its lower right corner (about x 11, y -1). Keep the right edge of wide shots under x 10.7.
- A shot that follows running water: aim a little ahead, so that the water fills the right half; look at its first and last picture.
- If saving stays at its last pictures and the file keeps growing, the video writer has not noticed the end. Repaired in `server.mjs` on 29 December 2026; a server started before that needs a restart.
