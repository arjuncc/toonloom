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

**A thing.** `types.ts` (ThingKey), `catalog.mjs` (THINGS; `set` if it belongs to one place), its drawing and place in `sets/toys.ts`, `sets/things.ts` (Toy), help text in `ui/Inspector.tsx`, and `needs` in `store.ts` when a movement needs it. Things are a function of time only: no memory between pictures, or the saved video differs from the preview.

**A movement.** `types.ts` (ActionKey), `catalog.mjs` (ACTIONS with words for the story box), the pose in `actions.ts` (Minnu), `puppy.ts`, `chick.ts` or `chikku.ts`. Joints bend like a real animal's. A held thing starts at the paw and ends where it touches.

**Button pictures** come from `data/episodes/common/pictures.js` (`button(...)`, see `riverButtons`; it needs `kit.start`, so load the check page first): 264 x 198, in `public/thumbs/set-<place>.jpg`, `public/thumbs/2d/` or the friend's own folder. Add a short note to `README.md`.
