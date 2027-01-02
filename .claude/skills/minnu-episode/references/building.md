# Building scenes, sounds and new parts

1. [The kit](#the-kit) 2. [Cameras](#cameras) 3. [Movements](#movements) 4. [Sounds](#sounds) 5. [A new place, thing or movement](#a-new-place-thing-or-movement)

## The kit

`data/episodes/common/kit.mjs`. **All times are seconds of the whole film**, not of the scene.

```js
const R={set:'river',mango:undefined},
E=episode({ep:'vallam',id:'vallam06',name:'...',LEN:[8,10,10,15,8.6,8.4],extra:[R,R,R,R,R,R]}),{actor,shot,thing,say}=E;
say(1,2.5);                                         // line 1 begins at 2.5 s
thing(1,'boat',.86,3.4);                            // scene, kind, sx, z, more
actor(1,'minnu',-4,-1,'right',[                     // scene, who, sx, z, looks to
  ['walk',0,3.2,{to:[-.95,.8]}],['point',3.25,5.2,{face:'right',mood:'happy'}],['idle',5.25,8,{face:'boat'}]]);
shot(1,0,V(-1.7,1.336,5.9),V(-1,1.336,5.9));        // scene, from when, camera, moves to
E.done();
```

- `LEN`: scene lengths, together 60. `extra`: more for each scene: place, weather, bubbles. Without it the place is the mango garden.
- `sx` is the place **as seen in the picture** (0 is the middle, about 1 is a cat-length); `z` is how far to the front. The kit corrects the spreading, so two things with the same `sx` line up whatever their `z`.
- `face`: `left right camera away sky`, a friend's name, or `ball bubble boat mango`. `mood`: `happy calm sad surprised cheeky sleepy`.
- An `idle` longer than about 4.5 s sits down and licks a paw. That is nice for waiting but wrong for a worried friend: split it into shorter ones. Use `sit` when somebody must stay small. Posture does not carry over a scene border: begin the next scene the way the last one ended.
- Who speaks needs a clip that does not hide the mouth. Mouths follow the voice by themselves.

## Cameras

- `V(x,y,r)`: middle of the picture and half its height. Half the width is `r*0.5625`: at `r` 3.6 that is 2 to each side.
- `M(x,r,foot)`: the same, with the feet at that part of the picture's height (0.66 is a good start).
- Four friends side by side need `r` about 5.3 or more; two need about 2.5 to 3; Kunju alone about 1.1; Minnu, Mittu or Chikku alone about 1.5 to 2.2.
- A second camera makes it glide over the length of the shot. Keep glides small and shots at least 1.5 s; the show is calm.

Place limits: the river's friends stand at sx -2.7 to 2.2 with z up to 1.45 (then comes the water), the bridge leads in from sx -8.75, z 4.05. In the mango garden keep cameras away from x about 10.7 low on the right.

## Movements

`shared/catalog.mjs` is the list; `only` says who can do it. Useful for stories: walk trot run hop bounce, point tap wave cheer laugh surprise look sit, flap (Kunju), kick stop (ball), wand blow catch (bubbles), longleaf guide (Chikku and the boat), flower (Minnu), hide peek count rustle.

- `kick` and `guide` take `ball:{to:[sx,z],sec}`: where the thing goes and how long it takes. `guide` with `held:true` begins with the leaf already at the boat.
- `thing(..., {roll:{to:[sx,z],sec,start}})`: it moves by itself, such as a ball pushed in the scene before or a boat on the water.

## Sounds

`common/band.mjs`: `parts(b)` gives phrases of 2 s: `oom` (bouncy), `mel` (a tune of 8 half-beats), `creep` (careful), `dream` (soft), `warm`, `ending` (57 to 60 s). `garden([[time,pitch,count,side],...])` is birds. `track()` gives `put(name,title,at,volume,length)`.

Music at .3 and birds at .5 stay under the voices. Small sounds need .3 or more to be heard, less under a voice. Give every visible touch a sound, at the very moment of contact.

## A new place, thing or movement

The river (Episode 06) is the model for all three.

**A place from one picture.** Put the picture in `ref-img/backgrounds/`. Paint out whatever must move (the boat was cut out and is a drawing of its own) and leave out the generator's small star mark. Save it twice as large in `public/art/`. Measure the row of the horizon, the row of the ground where the friends stand, and dots per cat-length there; that is the `Pic` in `src/engine/river.ts`. What stands in front of friends (a handrail, reeds) is cut from the same picture as cards in `src/engine/sets/river.ts`. Then add it to: `types.ts` (SetKey, yard), `catalog.mjs` (SETS), `orchard.ts` (picOf), `sets/index.ts` (BUILD), `sets/ground.ts`, `places.ts` (SOLID, fit), `evaluate.ts` (WIDE), `exporter.ts` (wait for the picture), `script.ts` (HOME, SET_WORDS), and `kit.start` in this skill's `page.js`.

**A thing.** First look for it in the user's sheets (`assets.md`, pictures in `ref-img/asset-imges/`) and follow the drawing there. `types.ts` (ThingKey), `catalog.mjs` (THINGS; `set` if it belongs to one place), its drawing and place in `sets/toys.ts`, `sets/things.ts` (Toy), help text in `ui/Inspector.tsx`, and `needs` in `store.ts` when a movement needs it. Things are a function of time only: no memory between pictures, or the saved video differs from the preview.

**A movement.** `types.ts` (ActionKey), `catalog.mjs` (ACTIONS with words for the story box), the pose in `actions.ts` (Minnu), `puppy.ts`, `chick.ts` or `chikku.ts`. Joints bend like a real animal's. **Whenever you are in doubt how it should look, get a shot from YouTube and work from it** (the user, 2026-12-31): search for the real animal doing it, step through it in the Browser pane with pictures of the screen (do not download it), write down what body, head and limbs do and how long it takes, draw that, compare. Videos the user sent come first. A held thing starts at the paw and ends where it touches.

**Button pictures** come from `data/episodes/common/pictures.js` (`button(...)`, see `riverButtons`; it needs `kit.start`, so load the check page first): 264 x 198, in `public/thumbs/set-<place>.jpg`, `public/thumbs/2d/` or the friend's own folder. Add a short note to `README.md`.

**Paper and paint** (Episode 13, `niram`). `thing(s,'paper',...)` with `prints:[{at,foot:'paw'|'chick',x,z,hue,turn,size,on:[...],mix:{start,sec,hue},pulse:[s]}]`: x and z from the middle of the paper, seconds of the scene; `on` are chick prints on top, `mix` turns both colours into a new one. `above:[{start,sec,x,z,r,r2}]` shows the paper straight from above. `paintbowl` has `hue` and `push:{start,sec,to}`. Movements: `press` (paw is down after .45 s; `low:true` into a bowl), `showpaw`, `shove` (walks and pushes with the nose). An actor's `paint` and `dab` (`[[second, hue]]`) colour the paw or feet and the nose.

**Camera a little from above**, so that things on the ground are seen: `U(x,y,r,z,h)` in `niram/make.mjs`; z is how far to the front the friends stand whom it shows.

**Evening** (Episode 12, `nakshatram`): weather `evening`, things `firefly` (`way`, `glows`, `leaf`) and `fireflies`. **Echo** (Episode 11, `dhwani`): thing `echo` in the place `rocks`.

**Water in a tub** (Episode 14, `pongumo`; `src/engine/float.ts` and `sets/float.ts`). Things `tub`, `pebble`, `mangoleaf`, `coconut`, `flatstone`, `mound`. The three that go into the water take `drop:{start}` and `into:{x,z}` (they fall in), or `wet:true` (in the water already; `phase` and `turned` keep the drifting the same after a cut). The coconut also takes `push:{start,sec,to}` (it rolls, over a mound too), `dips:[second]` (tapped) and `fizz:[[second,length]]` (small bubbles). `letgo` (Chikku) holds the leaf, and `dip` says when the hands open. A friend on a `flatstone` stands on top of it, and Kunju on the floating `coconut`. Friends can look at `tub` and `coconut`. **A paw on the floating coconut:** `tap` (taps it) and `stop` (holds it; also Chikku's hand) reach over the rim by themselves when a coconut floats less than 1.9 away; the arm is then drawn once more in front of the water (`rim` in pose.ts, `reachOut` in flatpen.ts). Minnu stands about 1.2 beside the coconut to hold it and .65 to tap it, Chikku about .8, with the coconut far back in the tub (z about 1.5).

**Banana leaf to sit on** (Episode 15, `train`; `src/engine/sets/seat.ts`). Thing `leafseat`, about 1.2 across at size 1, lies flat and never covers a friend; `turned`, `size`, `flip` as usual. `aside` by Chikku within .5 of its middle lifts the front corner on the side he looks to. The movement `ride` (all 2D friends) sits and rocks once a second, by the time of the film, so all who do it rock together. Clip fields: `glee: true` laughs while doing it, `hush: true` keeps the mouth shut (for `cheer`, `showpaw`). A `sit` or `ride` that begins exactly with the scene is seated from the first picture; .02 s later the friend stands up first.

- **Something flat on the ground** (paper, cloth): the cartoon garden (`garden`) lays its own patch of grass over the ground at `renderOrder` -1, the painted places do not. Try every new flat thing in all places on one sheet, not only in the place of the episode.

**Drawing with water** (Episode 18, `vellameen`; `src/engine/water.ts` and `sets/water.ts`; only in the places that are one painted picture). Things `drawstone`, `waterbowl` (`dips:[seconds]` throws up drops), `waterpic`, `treeshade`, `sunshine`. `waterpic` takes `shape` (`fish` or `chikku`), `flip`, `size` and `water:[[sec,length,'draw'|'dry',parts?]]`; parts of the fish: body, eye, mouth, scales, fins, fin (the one on its side), tail. What has no entry is there from the start of the scene. Movements: `draw` (Minnu and Mittu: **the near front paw follows the end of the line that is being drawn**), `press` with `low` beside a `waterbowl` (the paw goes into the water and the bowl stands partly in front of it), `showpaw` with `wet`, `peer`, and `swim` (Chikku shows with his hand how a fish swims away). A paw reaches about a third of a body length in front of the friend, so draw only the part that lies there (tail, scales, one fin); the rest is there already at the cut.

**Yawning** (Episode 19, `kottuva`; `src/engine/actions.ts`, `chikku.ts`). Movement `yawn`, sitting or standing, for all 2D friends. About 1.8 s for a small one, 2.3 to 2.6 s for a big one. Clip fields: `held` (wide open already at the start), `stuck` (still wide open at the end), `awake` (only opens the mouth, the eyes stay open). The mouth does not follow a voice meanwhile, so put the "haaa" on the open part. `shut` (Chikku): paws over his mouth; `held` goes on after a cut. An actor with `sits: true` sits already when the scene begins.

**The round bowl of water** (Episode 20, `valuthu`; `src/engine/sets/lens.ts`). Thing `roundbowl` shows everything behind it (smaller z) about twice as big, upright, bent at the edge; what stands beside it, in front of it or above the water keeps its size. It stands on a `flatstone` if one lies under it. A friend must be close behind it, about .1 to .2 in z. Clip fields: `grain` (`nibble` eats a grain of rice), `steady` (at rest: does not glance at others; `run`: no speed lines), `back` (`look`: round at his own tail; `stuck` and `held` carry it over a cut), `low` with `hide` (Chikku down on all fours).

**Touch-me-not and sunlight** (Episode 22, `thottavadi`; `src/engine/sets/mimosa.ts`). Thing `touchmenot`: six leaves, 0, 2, 4 on the left and 1, 3, 5 on the right (0/1 the middle ones, 2/3 the lowest); `leaves:[[second, long, 'fold' or 'open', which ones]]`, `flower`, `size`. Give every scene the same list minus its start (times may be negative), then nothing jumps at a cut. Folding about 1 s, opening 2.5 s. Thing `sunpatch` with `show:{start,sec}`: light wandering over the grass. `stand` with `wag:[[from,long]]` (Minnu, Mittu): the whole tail streams out and swings; `stand` with `gaze:[[second,side,down]]` turns eyes and head. `jump` with `back:true` jumps backwards and keeps facing. `tap` beside a touch-me-not shows the paw in front of the leaf. `face:'plant'` looks at it.

**The bean that grows** (Episode 23, `payar`; `src/engine/sets/bean.ts`). Thing `beanbed`: a patch of earth with `grow`, all in seconds of the scene: `lies` (bean in the grass until), `dig`, `drop`, `fill`, `pats`, `peep`, `rise`, `open` (the leaves), `fall` (the skin lands as a hat on Kunju, who keeps it with `hat` on the actor in later scenes), `water:[second, long, x, y]` (drops; x and y are the tip of the held leaf). Give every scene the same list minus its start. Chikku's movements with the field `bean`: `admire`, `dig`, `drop`, `pat`, `pull`, `pour`; `stand` with `hips`. Weather `rainsun`: rain, then sun. `face:'plant'` looks at it too. See `data/episodes/payar/make.mjs`.

**Statue and sneeze** (Episode 21, `statue`; `src/engine/actions.ts`, `evaluate.ts`, `flat.ts`). Movement `statue` for all 2D friends: nothing moves and nobody blinks; who speaks keeps the teeth together. Clip fields: `as` (which pose), `frozen` (stiff from the first picture, after a cut), `thaw` (comes free at the end), `wag:[[from,long]]` (only the tail swings), `gaze:[[second,side,up]]` (only the eyes move), `perch:{lands,leaves}` (the small butterfly sits on the nose, the eyes squint at it). Movement `sneeze`: head back, then a hop with all four paws. See `data/episodes/statue/make.mjs`.
