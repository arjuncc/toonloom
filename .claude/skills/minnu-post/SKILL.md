---
name: minnu-post
description: Writes the texts for posting a finished Minnu & Mittu video, namely the Instagram description, the YouTube Shorts title and description, and the YouTube title, description and tags, in Malayalam with a little English, and keeps them as a file in posts/. Use it after an episode video is finished, or whenever the user asks for a description, caption, title, hashtags or tags for a Minnu & Mittu video, Reel or Short. Use this rather than a general caption skill for this show.
---

# The texts for a finished video

The result: `posts/<name of the video>.md`, for example `posts/minnu-episode-14-float.md`, with ready texts to copy for Instagram, YouTube Shorts and YouTube. This skill writes; the creator posts. Never upload or publish anything.

All commands start in the project folder. `references/example.md` is a finished one (Episode 13); take its form and its tone.

## 1. Know the video

1. The video is `data/exports/minnu-episode-NN-<word>-title-at-end.mp4`. If it is not there, it is not finished: say so.
2. Read its storyboard in `storyboard/`, and the words that were really spoken in `data/episodes/common/lines.mjs`. Read the newest report in `data/episodes/<short>/checks/` for what differs from the storyboard. **The texts tell only what is in the film.**
3. `ffprobe` gives length and shape. Upright and up to three minutes is a Short on YouTube. The part "YouTube" is written all the same, for a wide or longer version or a collection; say in the file that an upright video of this length goes up as a Short.
4. Read one or two files in `posts/`, so that the texts do not all begin in the same way.

## 2. Write

Parents read these texts; the children only watch. Write to the parents, warmly and simply, in everyday Malayalam as it is spoken.

**The first line decides.** It is the only one seen before "more": a line from the film or a question that makes one want to know, at most about 100 characters. Do not give away the end or the answer.

| | Instagram | YouTube Shorts | YouTube |
|---|---|---|---|
| Title | none | Malayalam title, one emoji, `\| Minnu & Mittu \| Malayalam Cartoon #shorts`; 100 characters at most | Malayalam title, one emoji, `\| Minnu & Mittu \| Malayalam Cartoon for Kids`; 100 at most |
| Text | first line; two or three short lines of story; what children discover; a small thing to do at home; one or two lines of English; last, before the hashtags, the one request | first line; one line of English | first line; the story in two or three sentences; what children discover; the friends who are in it; a paragraph of English; the request to subscribe |
| Hashtags | 3 to 5 at the end, never more than 5 | 3 at the end | 3 at the end |
| Tags | none | none | about 12 to 15, separated by commas, 500 characters at most, in both languages |

- The show is **Minnu & Mittu** (മിന്നുവും മിട്ടുവും), never "Minnu & Friends", also when the storyboard says so.
- Always `#MinnuAndMittu #MalayalamCartoon #KidsStory`; on Instagram up to two more that fit this story. No `#viral`, `#fyp` and the like.
- The words parents search for (Malayalam cartoon, kids story, കുട്ടിക്കഥ) stand in a natural sentence, not in a heap.
- The thing to do at home comes from the storyboard's note for parents, with its warning (water, thorns, small parts).
- **YouTube videos for children have no comments.** So ask for no comment there.
- **The Instagram caption ends with one clear request.** Usually it is the storyboard's `### Question for the comments`, answered in one word. When the last two files in `posts/` both ended with a question, ask to send it on or to save it instead, and say why ("അടുത്ത തവണ കുഞ്ഞിനെ കാണിക്കാൻ സേവ് ചെയ്തോളൂ"). Older storyboards have no question: write one.
- One request in each text, not three. Few emojis: one in the title, one to three in the text.
- No promises ("makes your child clever"), no made-up numbers, praise or reviews.
- For a film of more than about three minutes, add chapters to the YouTube text (`0:00 ...`, at least three, each 10 seconds or longer), with times taken from the film.

## 3. Check and hand over

1. `node .claude/skills/minnu-post/scripts/check.mjs posts/<file>.md` counts characters, hashtags and tags and looks for the old name. Correct what it says.
2. Read the Malayalam once more: spelling, joined letters, names (മിന്നു, മിട്ടു, കുഞ്ഞു, ചിക്കു, മാളു (Malu), ജൂലി (July)).
3. Show all texts in the chat, each in its own code block so that it can be copied, and link the file and the video.
4. Remind the creator, in one or two lines: choose **"Yes, it's made for kids"** on YouTube, play the video once with sound before posting, since nobody has listened to it by ear, and answer every Instagram comment on the first day.

When the creator changes a text, put their words into the file too, so that the next ones sound like them. Never overwrite the file of another video.
