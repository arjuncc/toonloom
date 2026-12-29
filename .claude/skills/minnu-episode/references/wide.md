# A long wide film for YouTube

The model is the special of the missing rainbow: `data/episodes/mazhavillu` (15 minutes, 1920 x 1080, eight parts `mv1` to `mv8`). Everything in SKILL.md holds; this is what differs.

## Every line, and a length that fits them

Say every storyboard line word for word. The first 15-minute special was cut to 38 lines to save credits; it had only 87 seconds of talk, with pauses of up to two minutes, and the user found that it dragged. So add up the talk first. If somebody would not speak about every 8 seconds, make the film shorter (45 lines carry 5 to 7 minutes) and tell the user why.
- Save credits elsewhere: two takes a line instead of three, a third only for a line that failed the check.
- A line that was said in an earlier episode costs nothing: give it a fourth entry in `lines.mjs`, `['mampazham',5]` or `['vallam',3]` (episode, line number). It must be the same words and mood.
- Never raise a voice by computer to make it younger. Make a new take.
- `data/episodes/mazhavillu2/film.mjs` is the model to copy: `line()` places a line, `cast()` takes only the special movements and fills the rest, so that everybody looks at the one who speaks and the speaker looks at us.
- Part lengths times 24 must be whole numbers, or `join.mjs` refuses the part.

## Parts

One project of 15 minutes is hard to edit and too much to save at once. Make parts of 60 to 150 s, cut where the place or the mood changes, so that a joint is an ordinary cut.
- `film.mjs` holds what the parts share: the standing places, the channel and the flower bed, `wait()` (quiet movements one after the other, so nobody stands like a statue).
- `episode({ep,id:'mv1',key:'mv1',name,LEN,extra,total,wide:true,fps:24,lines:[1,2,3]})`: `key` gives each part its own project and sound file, `lines` are the ones said in it. Times are seconds of the part.
- What goes on across a cut (water running, flowers waking, a butterfly) must be at the same point on both sides. Things are functions of time, so work out the start of the next scene from the end of the last.

## Cameras in a wide picture

- Half the width is `r*1.78`. Four friends fit from `r` 2.6; two from 1.4; one from 1.1 to 1.3. `M(x,2.6,.74)` is the friendly shot of all four.
- Close shots show much of both sides: check for a slice of the neighbour's face at the edge, and move the middle away from the neighbour.
- Whoever speaks behind flowers must stand, not sit: a flower hides the mouth.
- Limits: garden x -5.4 to 11.4; river right edge about 3; path x -8.4 to 8.4; old tree right edge below 6.8 (its shadow ends there).

## Sound

Run the parts, then `node sound.mjs [part...]`, then the parts again with `save`: the small sounds are worked out from the movements in the parts. The music is a plan of moods (`calm warm think curious walk magic comic work joy`), each until a certain second; change moods where the story does.

## A saved file is not always a good file

When memory runs out near the end, a file is left behind that opens but lacks its last pictures (part 8 of the special: 1,354 of 1,392, and 679 s long). Ask the page for `made` (it says `failed ...`) and count the pictures before joining; `join.mjs` refuses a short part. Then save that part alone on a freshly loaded page.

## Check before saving, not after

Every repair costs another save, so first make a sheet of every shot (start, end, both sides of each cut) and go through `lessons.md`. In the special, three rounds of saving were needed for things a sheet would have shown.
- `film.mjs` there makes a friend who sits at the end of a scene stand up before the cut when the next scene begins standing (`E.done`). Copy it.
- Have the checkers look at finished parts while the others are still being saved; correct everything they find in one go.

## Save and join

- Use two pages, one queue in each (`queue('a',[...])`, code below): two queues in one page share one processor thread and gain nothing. The pages must be two programs for the browser, so open one as `http://localhost:<port>` and the other as `http://127.0.0.1:<port>`. Not three: with two, less than 1 GB of 16 was left. Give each page only two parts, then reload it before the next: after three long parts in a row the graphics memory was used up and the app stopped (cleanly; the parts before are good). The second address begins with an empty "Minnu says hello" project of its own; take that away afterwards.
- Two pages make about 13 pictures a second, so 15 minutes of film take about half an hour. If it is under 5 a second, something is wrong; the drawing canvases must have `willReadFrequently: true`, otherwise every picture waits for the graphics chip.
- **Before joining, look at the whole film** on one sheet per part, `ffmpeg -i <part> -vf "fps=1/4,scale=300:-1,tile=6x7" -frames:v 1 <sheet.jpg>`, and again after joining. The first version of the special went to the user with a black background in five of its fifteen minutes, because nobody had looked. (Its cause, two pages of the app sharing one place, is repaired.)
- To learn when it is done, ask the page (`[prog,made]`) about every 20 minutes. Do not wait for a file name: Malayalam names are left out of it, so part 1/8 is called `1-8-<time>.mp4`, not `reel-...`; a wait for `reel-*` once ran the whole night.
- `node join.mjs <new.mp4> <part1> ... <part8>` checks every part's size and number of pictures, joins them without drift, sets the loudness for YouTube and fades out.
- The user's title video is upright (720 x 1280) and does not fit a wide film: use its jingle and the app's large letters (`title:{text,start}` on a scene) over the last wide shot.

```js
window.made={};window.prog={};window.queue=async(name,ids)=>{const S=await import('/src/engine/stage.ts'),X=await import('/src/engine/exporter.ts'),stage=new S.Stage();for(const id of ids){try{const p=await(await fetch('/api/projects/'+id)).json();made[id]=await X.exportVideo(stage,p,1080,(n,of)=>{if(n%20===0)prog[name]=`${id} ${n}/${of}`},new AbortController().signal)}catch(e){made[id]='failed '+e;break}}prog[name]='all done'};
```
