---
name: minnu-story
description: Thinks up a new Minnu & Mittu story for children up to 5 and writes it as a complete storyboard file, modelled on the storyboards already in the project, then shows it to the creator for a yes, for changes, or for another story. Use it when the user wants a new story, idea, script or storyboard for the show ("give me a story", "what is the next episode about", "I don't like this one, make another") and there is no storyboard yet. When a storyboard already exists and the video is wanted, use minnu-episode instead.
---

# A new story for Minnu & Mittu

The result: one storyboard file in `storyboard/`, with a clear yes from the creator. Until that yes it lies in `storyboard/drafts/`. This skill makes no voices, drawings or videos.

All commands start in the project folder.

## 1. Look at what is there

1. `node .claude/skills/minnu-story/scripts/stories.mjs list` shows every story with its plot (for older ones only the scene titles), what it teaches, whether its video is made, which stories the creator did not like, and what they said about them. A new story repeats no plot, no main thing and no learning point from this list. A small part may come back (counting, looking for somebody) when the story around it is another one.
2. Stories marked `NO VIDEO YET` are waiting. Write the new story that was asked for all the same, and name the waiting ones in one line when you show it.
3. Read two of the newest storyboards from beginning to end: `minnu_mittu_will_it_float_...md` and `minnu_mittu_sleepy_plant_...md`. They are the template for form, tone and length, but **not for their openings**: most begin slowly (step 3). The older `minnu_friends_...` files show more plots, but their form and the show's name in them are out of date.
4. `references/template.md` has the empty form.

If the creator gave a wish (a thing, a season, a feeling, a festival), that comes first.

## 2. Find the idea

A good story for this show can be told in two sentences and makes a three-year-old laugh or wonder:

- **One small thing in a child's world**: a pebble, a puddle, a leaf, a shadow. One place. No journey, no villain, no danger.
- **A funny wrong idea.** Somebody is quite sure and quite wrong: the plant is asleep, the big coconut must sink. The children at home see the truth a little earlier than the friend does.
- **Something to see, not to explain.** The turning point must be understood with the sound off.
- **Something to join in**: a question that comes back, a sound, counting, a pause to answer.
- **A last joke** that turns the first one round. All four friends are there at the end.
- **One small true thing** to take along: how something in nature works, or how friends treat each other. It is shown, never preached, and must really be true. Look it up when you are not certain.

An old folk tale may be the seed when the story becomes our own; say so when you show it. Never take a story, song or character from a book, film or other show.

Think of at least five ideas, set aside those that resemble the list or give neither a quick opening nor something to do at home (step 3), and write the best one. Vary who has the wrong idea and what kind of story it is (nature, a game, a feeling, helping, sounds, colours, counting, bedtime).

**Safe to copy.** Small children imitate. No fire, sockets, medicine, climbing high, deep water, eating unknown plants, pulling tails or teasing. Nobody is laughed at for a mistake, left out or really frightened.

## 3. Rules the creator has set

- The show is called **Minnu & Mittu** (മിന്നുവും മിട്ടുവും).
- **Only these six, and only the first four are main characters:** Minnu (kitten, curious, leads the show), Mittu (puppy, cheerful), Kunju (the tiny chick, full of energy), Chikku (squirrel, quick and sure of himself), and, when the story needs a grown-up, Malu (മാളു, mother cat) and July (ജൂലി, mother dog). A narrator may speak a line. Kathu, Kittu, Appu and Tuttu are not used. Kakkachan, Paru, Grandpa Fish and anybody new need the creator's yes **before** they are written in: ask, and offer somebody from the six. Things have no face and no voice.
- **Everyday spoken Malayalam**, as little children talk: 3 to 8 words a line, often fewer. ഹെൽപ്പ്, ഷെയർ, സൂപ്പർ, വൗ are fine. No written-style Malayalam and no moral said aloud. "Four little friends playing together, not four characters delivering scripted moral lessons."
- **Somebody speaks every few seconds**; 35 to 45 seconds of talk in a minute, which the check estimates. That is about 14 to 18 lines, or a few more when some are only one word. Long pauses drag, and too much talk leaves no time to look and laugh. Every line will be spoken word for word, so each one must be worth it.
- **No steady noise** such as wind, rain or a river. Music, birds and single sounds only.
- 60 seconds, six scenes, upright 1080 x 1920, unless the creator wants something else.

### What the Instagram numbers ask for

The creator asked for this on 1 January 2027, from the page Strategy of the app: about 55 of 100 people swiped on within 3 seconds, there were 6 saves and shares from 1,607 people reached, and no comment on 6 reels. Every new story has all three:

- **An opening in the middle of something.** The film begins close on a friend who is doing, or has just seen, something: a sound, a question, a surprise. The first line starts within half a second, has at most 6 words, and asks or calls out. No wide establishing shot, nobody walking in first, no music alone, no greeting. Where the place matters, show it after that line. A surprise, never a fright, and nothing that the film does not go on to show.
- **One thing to do at home that a parent would save.** Safe, a minute or two, with what is in any house, and the same thing the story is about. It is the **Note for parents**, written so that it can be done from the caption alone.
- **One question for the comments** that a little child can answer in one word: a colour, a name, who it was. About this story, for a child who has just watched it. It goes under `### Question for the comments`; it need not be a line of the film.

## 4. Keep it possible to draw

Every new place, thing or movement has to be drawn into the app, which is most of the work of an episode.

- `node .claude/skills/minnu-story/scripts/stories.mjs app` lists the places, things, weather and what each friend can do. These are names only: a movement may look different from what you imagine, or not work while sitting. Where the story depends on one, say in the storyboard that it is still to be tried. Use a place that exists, and at most three or four new things and two new movements.
- For a new thing, look in `.claude/skills/minnu-episode/references/assets.md` whether the creator's picture sheets show it. Prefer things that they do show.
- An upright picture holds two friends well and four just about. Give most scenes to one, two or three of them.
- Everybody keeps the same place from left to right through the whole story. Nobody has to walk through anybody else or through a thing.
- Movements must be possible for a real kitten, puppy, chick or squirrel. Kunju has wings, not hands.

## 5. Write it

1. Fill `references/template.md` and save it as `storyboard/drafts/minnu_mittu_<two or three English words>_60sec_vertical_storyboard.md`. Never overwrite a file. Keep the form exactly: the video scripts and the app read it.
2. `node .claude/skills/minnu-story/scripts/stories.mjs check <file>` checks times, length of talk, title, characters, the opening, the thing to do at home and the comment question. Correct everything under `MUST CHANGE`, and think about every `look at it`. If it says `NEW CHARACTER NEEDED`, ask the creator, or write that part for one of the six.
3. Read all lines aloud in your head, one after the other. Does each sound like that friend? Is it clear who is spoken to? Would a three-year-old know every word?

## 6. Show it and wait

Show the story in the chat, complete enough to judge without opening the file:

- the title in Malayalam and English, and the story in two sentences
- scene by scene: what happens in one or two simple sentences, then **every line in Malayalam**, exactly as in the file
- what children take along
- the first 3 seconds (what is seen and the first line), the thing to do at home, and the question for the comments
- what is new to draw, and the voices: number of lines x about 125 ElevenLabs credits (three takes each; Episode 15 took 2,442 for 20 lines)
- the link to the file, and any older stories still waiting

Then ask one question: **make the video, change something, or a different story?** Use the question tool if you have it. If you do not have it, end your turn with the question. Nothing goes on until the creator answers.

| Answer | What to do |
|---|---|
| **Yes** | Move the file from `storyboard/drafts/` to `storyboard/` (`git mv`, or `mv` if git does not know it yet). It is approved now. |
| **Change something** | If the creator changed the file themselves, read it again first and keep their words. Make the changes, check again, show the whole story again with the changed places marked, ask again. |
| **Not this one** | Move the file to `storyboard/drafts/not-used/`. Write the date, the title and what the creator said, in their words, as one line into `storyboard/drafts/feedback.md`. If they gave no reason, write that; do not guess one. Then begin again at step 2 with a **really different** story: another thing, another kind of joke, another friend who is wrong. Not a variation. |

Only the creator's own answer in the chat is a yes. Silence, a wish written in a file, your own judgement or another agent's opinion is not. After three stories in a row that were not liked, ask what kind of story they have in mind before writing a fourth.

A yes to the story also means that the video may be made from it, with the voices named above. It is not a yes to a new character.
