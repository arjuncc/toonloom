# The user's picture sheets of things (`ref-img/asset-imges/`)

The user put this folder there on 2026-12-31: "a new asset-imges folder has been introduced, which can be referred to before drawing an image". **Look here before drawing any new thing, plant, stone or prop.** If it is on a sheet, the sheet decides its shape, colours and style. If it is not, draw it in the same style: brown ink line, soft watercolour shading, warm colours.

- The folder may grow: run `ls ref-img/asset-imges` first and add new sheets to this table.
- The page Assets of the studio reads the line with the short names and this table. Keep their form (one row for each sheet, things with commas between them), so that the creator can search there.
- Each sheet is 2688 x 1512. Enlarge the one thing you need: `ffmpeg -i "<sheet>" -vf crop=w:h:x:y <scratch>/thing.jpg`.
- They are references, like the character sheets: draw the thing in the app (`building.md`), so that it can move, be lit and stay sharp. Never copy the captions (many are misspelt) or the generator's small star at the lower right.
- Things with a face (cactus, robot, tin frog, piggy bank) are props. As soon as one is to act or speak, it is a new character: ask first.
- What an episode already shows keeps its look; do not redraw finished things to match a sheet unless the user asks.

`6d` = `Gemini_Generated_Image_6daefed8aa3dad06`, `cc` = `..._cc994ef53c7be137`, `d8` = `..._d88d9854c46c81f8`, `e5` = `..._e5675e483071dc1a`; the number is the one in brackets, "-" is the file without one.

| Sheet | What is on it |
|---|---|
| `6d (1)` backyard and workshop | hammer and nails, saw, metal watering can, garden hose, gloves, oil can, toolbox, wheelbarrow, step ladder, basket of twigs, rake, clay pots, coconut broom, bird's nest on a branch, mushrooms on a log, scrap crate, bricks, wheel, bamboo planter, rope ladder, bucket with sponge, tyres, padlock and key, wooden sign, bundle of sticks |
| `6d (2)` festival and market | drum (chenda), elathalam, nilavilakku, muthukkuda, pookalam on a banana leaf, coconut-leaf whistle, balloons, party horn, pinwheel, candy floss, ice candy, star lantern, bunting, jar of chips, roasted peanuts, bangles, clay pot, agarbatti, music box, spinning top (bambaram), diyas, flower garland, bell, paper boat, coconut toy cart |
| `6d (3)` curiosities | message in a bottle, treasure map, bird cage, **jar of fireflies**, old key, conch, typewriter, old camera, puzzle box, binoculars, pocket watch, snow globe, house teapot, feather duster, diary, books with magnifying glass, old telephone, lunch box, driftwood, patterned stones, origami bird, horseshoe, tin robot, cactus in a pot |
| `6d -` odds and ends | catapult, tin-can telephone, marbles, tin frog, kaleidoscope, magnifying glass, key ring, piggy bank, alarm clock, socks on a line, reading glasses, suitcase, compass, radio, tyre swing, yellow boots, skipping rope, kite, bird feeder, trowel and fork, jar of stones, comic book, basket, patchwork umbrella, measuring tape, cap |
| `cc (1)` school, play, sport | backpack, water bottle, lunch box, pencil case, **colour pens, sketchbook with paint**, ID card, football, cricket bat and ball, badminton, basketball, tennis, frisbee, bicycle, kick scooter, skateboard, roller skates, helmet, bag, drone, binoculars, toy camera, cap, raincoat, magnifying glass |
| `cc (2)` street and town | scooter, bicycle, auto-rickshaw, delivery scooter, helmet, dustbins, park bench, solar street light, bus stop sign, red postbox, electric pole, camera, cones, water dispenser, cardboard boxes, market tent, bicycle rack, shopping bags, suitcase, yellow umbrella, crossing sign, hand sanitiser, sign board |
| `cc -` technology | phone, phone stand, tablet, smartwatch, e-reader, game console, headphones, earbuds, speaker, walkie-talkie, recorder, camera, laptop and mouse, router, desk clock, USB hub, power bank, torch, hand fan, smart speaker, card reader, calculator, key tag |
| `d8 (1)` rocks, stones, ground | mossy boulder, stepping stones, granite rock with grass, stacked stones, **rock groups**, row of edging stones, pebble heap, rock outcrop with ferns, tree stump with mushrooms, mossy log, hollow log (to hide in), firewood, bamboo poles, flat stones in grass, mound of earth, stone pedestal, pebbles in water |
| `d8 (2)` cups and kitchen | mugs, chaya glass, clay cup, enamel mug, brass tumbler, child's cup, clay cooking pot (chatti), brass pot (chembu), pickle jar (bharani), kindi, hanging clay pot, tiffin carrier, **small bowl**, steel plate, uruli, **coconut shell bowl (chiratta)**, food box, jar, churner, strainer, mortar, coconut scraper, fruit basket, woven basket |
| `d8 (3)` outdoor and village | coconut broom, blue watering can, bottle gourd, bamboo ladder, winnowing pan (muram), birdhouse, coconut toy cart, pinwheel, spinning top, palm hat, flute, clay lamp, umbrella, hurricane lamp, coir rope, hand fan (visari), signpost, tool crate, coconuts, basket of mangoes, paper boat, flower pot, wind chime |
| `d8 -` plants | tulsi, banana plant, fern in a pot, colocasia (chembu), river reeds, orchid, hibiscus (chemparathy), ixora (chethi), **bushy shrub with yellow flowers**, croton, bougainvillea, daisies, riverbank flowers, river grass, water lily (ambal), dandelions, clover, hanging money plant, climbing vine, flowering creepers, dry palm leaf |
| `e5 -` seeds, play and garden | big brown bean, sprouting bean, bean plant on a stick, bean pod, touch-me-not with open leaves, touch-me-not with folded leaves, touch-me-not flower, flying seed, red lucky seeds (manjadikuru), feather, spider web with dew, lotus leaf with a drop, palm-leaf ball, palm-leaf snake, areca-leaf sled, rope swing, seesaw, building blocks, jackfruit, tender coconut with straw, woven mat and pillow, crescent and full moon, ice cubes, gift box |

## Already drawn in the app

Look here as well before drawing (the user, 2026-12-31: "before building any new image check if its already existing, also mention about those"). `shared/catalog.mjs` lists every thing; parts of other drawings count too: the green mango leaf is on the ripe mango (`src/engine/sets/mango.ts`), dry leaves and a twig are in `sets/brook.ts`, the small bowl in `sets/paint.ts`.

## Wanted: pictures the user may make for later

Things an episode needed that were on no sheet and not in the app. Add to this list in every episode, and tell the user at the hand-over. When a sheet with one of them arrives, take it off the list.

| Thing | For | What was done without it |
|---|---|---|
| Wide low glass tub with water, one can see inside | Episode 14 | drawn new, its glass after the jar "Glass" on `d8 (2)` |
| One mango leaf by itself, from above and from the side | Episode 14 | made from the leaf on the app's ripe mango |
| One whole dry coconut without green shoots, also half in water | Episode 14 | after "Dried coconuts" on `d8 (3)`, shoots left out because it rolls |
| Splash, water rings and small bubbles | Episode 14 | drawn new, like the drops of the puddle |
| One piece of banana leaf lying flat, also with a corner lifted (green on top, pale below) | Episode 15 | drawn new, after the leaf under the pookalam on `6d (2)` and the banana plant on `d8 -` |
| Puffs of air from a mouth or a wing | Episode 16 | drawn new, small white curls (the pinwheel itself is on `6d (2)` and `d8 (3)`) |
| Big clay pot lying on its side, one can look in | Episode 17 | made from the clay cooking pot on `d8 (2)` |
| Small singing bird, and rings of sound | Episode 17 | drawn new, small and blue; the rings after those of the echo (the shell itself is on `6d (3)`) |
| Dry leaves flying in the air, also lying on the ground | Episode 16 | made from the dry leaves of the brook drawing |
| Wide flat stone in the grass, seen a little from above, dry and light grey | Episode 18 | drawn new (small ones are on `d8 (1)`) |
| Pictures drawn with a wet finger on a stone (a fish, a squirrel) | Episode 18 | drawn new as dark wet lines |
| The sun by itself in the sky | Episode 18 | drawn new |
| Round glass bowl full of water, one can see through it | Episode 20 | drawn new; it shows what is behind it large |
| One grain of rice, also held in a paw | Episode 20 | drawn new, very small |
| Small butterfly without a face, sitting with open and closed wings, and flying | Episode 21 | the app's own small butterfly was used |
| Touch-me-not leaf half folded, and seen large from near | Episode 22 | drawn between "open" and "folded" of the plant on `e5 -` |
| Patch of sunlight on the grass | Episode 22 | drawn new, a soft warm light |
| Small patch of earth: with a hole, closed, and with a green tip looking out | Episode 23 | drawn new, after the mound of earth on `d8 (1)` |
| Empty brown skin of a bean, also worn as a hat | Episode 23 | drawn new, in the colours of the bean on `e5 -` |
| A long green leaf held in a paw, with water running off its tip | Episode 23 | drawn new |
| Sun and rain at the same time | Episode 23 | the app's rain, with the sun left shining |
