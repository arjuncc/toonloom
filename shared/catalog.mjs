// Every name a project may use. The editor, the story box and the server all
// read this one list, so a story can never ask for something that cannot be drawn.

export const CHARACTERS = {
  kathu: { kind: '3d', name: 'Kathu', ml: 'കാത്തു', about: 'orange and white kitten, the star', color: '#f08a24', words: ['kathu', 'kaathu', 'kaththu', 'കാത്തു', 'cat'] },
  kittu: { kind: '3d', name: 'Kittu', ml: 'കിട്ടു', about: 'small grey kitten', color: '#7f8bb0', words: ['kittu', 'കിട്ടു', 'grey kitten', 'gray kitten', 'kitten'] },
  appu: { kind: '3d', name: 'Appu', ml: 'അപ്പു', about: 'squirrel who walks upright', color: '#c08a4e', words: ['appu', 'അപ്പു', 'squirrel', 'അണ്ണാൻ'] },
  minnu: { kind: '2d', name: 'Minnu', ml: 'മിന്നു', about: 'flat 2D cartoon kitten, orange with stripes', color: '#e8743a', words: ['minnu', 'മിന്നു', '2d cat', 'cartoon cat', 'cat', 'kitten'] },
  mittu: { kind: '2d', name: 'Mittu', ml: 'മിട്ടു', about: 'flat 2D cartoon Shih Tzu puppy, cream with brown patches and a blue collar, friend of Minnu', color: '#c58a55', words: ['mittu', 'മിട്ടു', 'puppy', 'pup', 'dog', 'doggy', 'shih tzu', 'നായ്', 'നായക്കുട്ടി', 'പട്ടി'] },
  kunju: { kind: '2d', name: 'Kunju', ml: 'കുഞ്ഞു', about: 'flat 2D cartoon baby chick, tiny, soft and yellow, little friend of Minnu and Mittu', color: '#eab526', words: ['kunju', 'kunjhu', ' കുഞ്ഞു', 'chick', 'little bird', 'birdie', 'കോഴിക്കുഞ്ഞ', 'കോഴി'] },
  chikku: { kind: '2d', name: 'Chikku', ml: 'ചിക്കു', about: 'flat 2D cartoon striped squirrel with a huge fluffy tail and a green scarf, quick and playful friend of Minnu, Mittu and Kunju', color: '#6f9a45', words: ['chikku', 'chiku', 'chikkoo', 'ചിക്കു', 'squirrel', 'chipmunk', 'അണ്ണാൻ', 'അണ്ണാറക്കണ്ണ', 'അണ്ണാന'] },
  kathu2d: { kind: '2d', twin: 'kathu', name: 'Kathu', ml: 'കാത്തു', about: 'Kathu drawn flat, orange and white with green eyes', color: '#f4922c', words: ['kathu', 'kaathu', 'kaththu', 'കാത്തു'] },
  kittu2d: { kind: '2d', twin: 'kittu', name: 'Kittu', ml: 'കിട്ടു', about: 'Kittu drawn flat, small grey kitten with blue eyes', color: '#7f8bb0', words: ['kittu', 'കിട്ടു', 'grey kitten', 'gray kitten'] },
  appu2d: { kind: '2d', twin: 'appu', name: 'Appu', ml: 'അപ്പു', about: 'Appu drawn flat, squirrel who walks upright', color: '#ce8e52', words: ['appu', 'അപ്പു', 'squirrel', 'അണ്ണാൻ'] },
};

// x: left(-) to right(+), z: away from the audience(-) to near(+), in cat-lengths.
export const SETS = {
  meadow: {
    kind: '3d', name: 'Meadow', about: 'green field with a big tree, reeds, flowers and hills',
    bounds: { x: [-7, 7], z: [-3.6, 3.6] },
    spots: {
      center: { name: 'Middle', x: 0, z: 0 }, left: { name: 'Left', x: -2.6, z: 0.3 }, right: { name: 'Right', x: 2.6, z: 0.3 },
      front: { name: 'Near the camera', x: 0, z: 2 }, back: { name: 'Far back', x: 0.6, z: -2.6 },
      tree: { name: 'By the tree', x: -2.6, z: -1.5 }, branch: { name: 'On the tree branch', x: -2.62, z: -2.35 },
      flowers: { name: 'By the flowers', x: 2.3, z: 1.3 }, plant: { name: 'Under the tall plant', x: 3, z: -1 },
      offleft: { name: 'Off stage, left', x: -7, z: 0.2 }, offright: { name: 'Off stage, right', x: 7, z: 0.2 },
    },
  },
  treehouse: {
    kind: '3d', name: 'Treehouse', about: 'outside a giant tree with a door and round steps',
    bounds: { x: [-6, 6], z: [-2.2, 3.6] },
    spots: {
      center: { name: 'Middle', x: 0.4, z: 1.2 }, left: { name: 'Left', x: -2.6, z: 1.4 }, right: { name: 'Right', x: 2.9, z: 1.1 },
      front: { name: 'Near the camera', x: 0.3, z: 2.6 }, step1: { name: 'First step', x: -0.75, z: -0.15 },
      step2: { name: 'Second step', x: -0.1, z: -0.7 }, door: { name: 'In the doorway', x: -0.45, z: -1.35 },
      offleft: { name: 'Off stage, left', x: -6, z: 1.4 }, offright: { name: 'Off stage, right', x: 6, z: 1.2 },
    },
  },
  room: {
    kind: '3d', name: 'Inside the house', about: 'wooden room with a window and a bowl of milk',
    bounds: { x: [-2.9, 2.9], z: [-1.9, 2.2] },
    spots: {
      center: { name: 'Middle', x: 0, z: 1.1 }, left: { name: 'Left', x: -1.8, z: 0.3 }, right: { name: 'Right', x: 1.8, z: 0.3 },
      bowl: { name: 'Milk bowl', x: -0.95, z: 0.05 }, bowlright: { name: 'Milk bowl, other side', x: 0.95, z: 0.05 },
      bowlback: { name: 'Behind the milk bowl', x: 0, z: -0.95 }, window: { name: 'By the window', x: 1.35, z: -1.3 },
      can: { name: 'By the toy can', x: -2, z: -0.9 }, front: { name: 'Near the camera', x: 0, z: 1.9 },
    },
  },
  garden: {
    kind: '2d', name: 'Cartoon garden', about: 'flat 2D drawn garden with a tree, a bush, a white fence and flowers, home of the flat friends',
    bounds: { x: [-7, 7], z: [-3.4, 3.4] },
    spots: {
      center: { name: 'Middle', x: 0, z: 0 }, left: { name: 'Left', x: -2.6, z: 0.3 }, right: { name: 'Right', x: 2.6, z: 0.3 },
      front: { name: 'Near the camera', x: 0, z: 1.3 }, back: { name: 'By the fence', x: 0.2, z: -0.7 },
      tree: { name: 'By the tree', x: -2.9, z: -0.35 }, bush: { name: 'By the bush', x: 2.9, z: -0.35 }, flowers: { name: 'By the flowers', x: 2, z: 1 },
      offleft: { name: 'Off stage, left', x: -7, z: 0.2 }, offright: { name: 'Off stage, right', x: 7, z: 0.2 },
    },
  },
};

// speed: cat-lengths per second for actions that travel. only: the friends who can do it; the others do what is under near.
export const ACTIONS = {
  walk: { name: 'Walk', group: 'Move', travels: true, speed: 0.95, dur: 2, words: ['walk', 'walks', 'goes', 'go', 'comes', 'come', 'enters', 'നടക്ക', 'നടന്ന', 'വരുന്ന', 'വന്നു', 'പോകു', 'പോയി'] },
  run: { name: 'Run', group: 'Move', travels: true, speed: 2.7, dur: 1.2, words: ['run', 'runs', 'races', 'chases', 'hurries', 'ഓടി', 'ഓടു'] },
  trot: { kind: '2d', name: 'Trot', group: 'Move', travels: true, speed: 1.6, dur: 1.6, words: ['trots', 'trot', 'trotting', 'dashes', 'dash', 'scurries', 'scampers', 'ധൃതിയിൽ'] },
  jump: { name: 'Jump', group: 'Move', travels: true, speed: 1.9, dur: 0.95, words: ['jump', 'jumps', 'hops', 'leaps', 'climbs', 'ചാടി', 'ചാടു', 'കയറി', 'കയറു'] },
  pounce: { kind: '2d', name: 'Pounce', group: 'Move', travels: true, speed: 1.5, dur: 2.1, words: ['pounces', 'pounce', 'springs', 'sneaks', 'catches', 'പതുങ്ങി', 'പിടിക്കാൻ'] },
  bounce: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku'], near: 'trot', name: 'Bounce along', group: 'Move', travels: true, speed: 1.35, dur: 1.8, words: ['bounces', 'bounce', 'skips', 'prances', 'തുള്ളിച്ചാടി', 'തുള്ളിത്തുള്ളി'] },
  slide: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku'], near: 'run', name: 'Run and skid', group: 'Move', travels: true, speed: 1.75, dur: 1.8, words: ['skids', 'skid', 'slides', 'slide', 'slips', 'വഴുതി', 'തെന്നി'] },
  belly: { kind: '2d', only: ['chikku'], near: 'slide', name: 'Slide on the tummy', group: 'Move', travels: true, speed: 1.75, dur: 1.8, words: ['slides on the tummy', 'slides on its tummy', 'slides on the belly', 'slides on its belly', 'tummy slide', 'belly slide', 'വയറ്റത്ത് തെന്നി', 'കമിഴ്ന്ന് തെന്നി'] },
  chase: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku'], near: 'run', name: 'Chase a butterfly', group: 'Move', travels: true, speed: 2.5, dur: 1.6, words: ['chases a butterfly', 'chases the butterfly', 'chase a butterfly', 'runs after the butterfly', 'runs after a butterfly', 'പൂമ്പാറ്റയുടെ പിന്നാലെ', 'പൂമ്പാറ്റയെ പിടിക്ക'] },
  hop: { kind: '2d', only: ['kunju', 'chikku'], near: 'jump', name: 'Tiny hops', group: 'Move', travels: true, speed: 0.95, dur: 1.6, words: ['hops', 'hop', 'hopping', 'ചാടിച്ചാടി', 'തത്തിത്തത്തി'] },
  idle: { name: 'Rest', group: 'Pose', dur: 2, words: ['waits', 'wait', 'rests'] },
  stand: { name: 'Stand up', group: 'Pose', dur: 1, words: ['stands', 'gets up', 'wakes', 'wags', 'wagged', 'വാലാട്ടി', 'വാൽ ആട്ടി', 'എഴുന്നേ', 'നിന്നു'] },
  sit: { name: 'Sit', group: 'Pose', dur: 2, words: ['sit', 'sits', 'ഇരുന്ന', 'ഇരിക്ക'] },
  sleep: { name: 'Sleep', group: 'Pose', dur: 3, words: ['sleep', 'sleeps', 'lies', 'naps', 'ഉറങ്ങ', 'കിടന്ന', 'കിടക്ക'] },
  look: { name: 'Look around', group: 'Pose', dur: 2.5, words: ['looks', 'look', 'searches', 'peeks', 'watches', 'നോക്കി', 'നോക്കു'] },
  sniff: { kind: '2d', name: 'Sniff the ground', group: 'Pose', dur: 3.2, words: ['sniffs', 'sniff', 'smells', 'smell', 'explores', 'മണത്തു', 'മണക്ക', 'മണപ്പി'] },
  wash: { kind: '2d', name: 'Wash the face', group: 'Pose', dur: 4.2, words: ['washes', 'wash', 'cleans', 'grooms', 'കഴുകി', 'കഴുകു', 'വൃത്തിയാക്ക'] },
  peck: { kind: '2d', only: ['kunju'], near: 'sniff', name: 'Peck the ground', group: 'Pose', dur: 2.9, words: ['pecks', 'peck', 'pecking', 'picks up grain', 'grain', 'seeds', 'കൊത്തി', 'കൊത്തു', 'കൊത്തുന്ന', 'കൊത്തിപ്പെറുക്ക'] },
  scratch: { kind: '2d', only: ['kunju'], near: 'sniff', name: 'Scratch with a foot', group: 'Pose', dur: 3.4, words: ['scratches', 'scratch', 'digs', 'ചികഞ്ഞ', 'ചികയു', 'ചിക്കി'] },
  shake: { kind: '2d', only: ['kunju'], near: 'dance', name: 'Shake the feathers', group: 'Pose', dur: 1.7, words: ['shakes', 'shake', 'fluffs', 'ruffles', 'കുടഞ്ഞ', 'കുടയു'] },
  stretch: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku'], near: 'look', name: 'Stretch', group: 'Pose', dur: 2.8, words: ['stretches', 'stretch', 'yawns', 'മൂരിനിവർ', 'കോട്ടുവാ'] },
  sing: { name: 'Sing', group: 'Perform', dur: 4, words: ['sing', 'sings', 'പാടി', 'പാടു', 'പാട്ട്'] },
  talk: { name: 'Talk', group: 'Perform', dur: 2.5, words: ['says', 'say', 'talks', 'speaks', 'asks', 'tells', 'meows', 'chirps', 'chirp', 'cheeps', 'tweets', 'squeaks', 'squeak', 'chatters', 'ചിലച്ച', 'ചിലയ്ക്ക', 'ചിലക്ക', 'barks', 'bark', 'woofs', 'calls', 'കുരച്ചു', 'കുരയ്ക്ക', 'പറഞ്ഞു', 'പറയു', 'ചോദിച്ച', 'വിളിച്ച'] },
  play: { kind: '2d', name: 'Play together', group: 'Perform', dur: 5, words: ['plays', 'play', 'plays with', 'wrestle', 'wrestles', 'play fight', 'കളിക്ക', 'കളിച്ചു'] },
  dance: { name: 'Dance', group: 'Perform', dur: 4, words: ['dance', 'dances', 'plays', 'play', 'നൃത്തം', 'കളിക്ക', 'കളിച്ചു', 'തുള്ളി'] },
  wave: { name: 'Wave hello', group: 'Perform', dur: 2, words: ['wave', 'waves', 'greets', 'കൈവീശി', 'ഹായ്'] },
  eat: { name: 'Eat or drink', group: 'Perform', dur: 3, words: ['eat', 'eats', 'drink', 'drinks', 'licks', 'കുടിക്ക', 'കുടിച്ച', 'തിന്നു', 'കഴിക്ക'] },
  hug: { name: 'Nuzzle', group: 'Perform', dur: 2, words: ['hug', 'hugs', 'nuzzles', 'kisses', 'ഉമ്മ', 'കെട്ടിപ്പിടി'] },
  bat: { kind: '2d', name: 'Play with a butterfly', group: 'Perform', dur: 4, words: ['butterfly', 'catch a butterfly', 'plays with a butterfly', 'ചിത്രശലഭ', 'പൂമ്പാറ്റ'] },
  roll: { kind: '2d', name: 'Roll over', group: 'Perform', dur: 3, words: ['rolls', 'roll', 'tumbles', 'ഉരുണ്ട', 'ഉരുളു', 'മറിഞ്ഞ'] },
  tumble: { kind: '2d', only: ['kunju', 'chikku'], near: 'roll', name: 'Tumble over', group: 'Perform', dur: 2.6, words: ['tumbles', 'tumble', 'somersault', 'head over heels', 'തലകുത്തി', 'കരണം'] },
  flap: { kind: '2d', only: ['kunju'], near: 'cheer', name: 'Flap the wings', group: 'Perform', dur: 2.2, words: ['flaps', 'flap', 'flutters', 'flutter', 'wings', 'ചിറകടിച്ച', 'ചിറകടിക്ക', 'ചിറക'] },
  nibble: { kind: '2d', only: ['chikku'], near: 'eat', name: 'Nibble an acorn', group: 'Perform', dur: 5, words: ['nibbles', 'nibble', 'nibbling', 'acorn', 'acorns', 'nut', 'nuts', 'eats an acorn', 'eats the acorn', 'eats a nut', 'eats the nut', 'fills the cheeks', 'cheeks', 'കൊറിച്ച', 'കൊറിക്ക', 'കരണ്ട', 'അണ്ടിപ്പരിപ്പ'] },
  bury: { kind: '2d', only: ['chikku'], near: 'sniff', name: 'Hide an acorn', group: 'Perform', dur: 6, words: ['digs', 'dig', 'digs a hole', 'buries', 'bury', 'hides the acorn', 'hides an acorn', 'hides the nut', 'hides a nut', 'കുഴിച്ച', 'കുഴിക്ക', 'കുഴിയെടു', 'ഒളിപ്പിച്ച', 'ഒളിച്ചുവ'] },
  flick: { kind: '2d', only: ['chikku'], near: 'stand', name: 'Flick the tail', group: 'Perform', dur: 2.5, words: ['flicks', 'flick', 'flicks the tail', 'swishes', 'വാലിളക്ക', 'വാൽ ഇളക്ക', 'വാൽ കുലുക്ക'] },
  yarn: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku'], near: 'bat', name: 'Play with wool', group: 'Perform', dur: 4, words: ['yarn', 'wool', 'ball', 'plays with wool', 'plays with the wool', 'plays with yarn', 'plays with the yarn', 'plays with a ball', 'plays with the ball', 'പന്ത്', 'പന്തു', 'നൂലുണ്ട'] },
  peek: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku'], near: 'look', name: 'Peek-a-boo box', group: 'Perform', dur: 4.5, words: ['peek-a-boo', 'peekaboo', 'box', 'hides', 'hide', 'ഒളിച്ച', 'ഒളിക്ക', 'പെട്ടി'] },
  tug: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku'], near: 'dance', name: 'Pull a rope', group: 'Perform', dur: 3.5, words: ['rope', 'pulls', 'tug', 'tugs', 'കയർ', 'വലിച്ച', 'വലിക്ക'] },
  whisper: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku'], near: 'talk', name: 'Whisper a secret', group: 'Perform', dur: 2.8, words: ['whispers', 'whisper', 'secret', 'രഹസ്യ', 'അടക്കം പറഞ്ഞു', 'ചെവിയിൽ'] },
  pep: { kind: '2d', only: ['chikku'], near: 'talk', name: 'Pep talk', group: 'Perform', dur: 3, words: ['pep talk', 'gives a pep talk', 'encourages', 'encourage', 'you can do it', 'we can do it', 'ധൈര്യം', 'പ്രോത്സാഹി'] },
  spin: { kind: '2d', only: ['mittu', 'kunju', 'chikku'], near: 'dance', name: 'Chase the tail', group: 'Perform', dur: 3.2, words: ['chases her tail', 'chases his tail', 'chases its tail', 'chases the tail', 'chase the tail', 'spins', 'spin', 'twirls', 'വാലിന്റെ പിന്നാലെ', 'വാൽ പിടിക്ക', 'വട്ടം കറങ്ങ'] },
  cheer: { name: 'Cheer', group: 'Feel', dur: 2, words: ['cheers', 'celebrates', 'happy', 'സന്തോഷ'] },
  laugh: { name: 'Laugh', group: 'Feel', dur: 2, words: ['laugh', 'laughs', 'giggles', 'ചിരിച്ച', 'ചിരിക്ക'] },
  cry: { name: 'Cry', group: 'Feel', dur: 2.5, words: ['cry', 'cries', 'sad', 'കരഞ്ഞ', 'കരയു', 'സങ്കട'] },
  surprise: { name: 'Get a surprise', group: 'Feel', dur: 1.5, words: ['surprised', 'gasps', 'startled', 'ഞെട്ടി', 'അത്ഭുത'] },
  shy: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku'], near: 'talk', name: 'Feel shy', group: 'Feel', dur: 2.8, words: ['shy', 'shyly', 'bashful', 'embarrassed', 'നാണ', 'നാണിച്ച'] },
};
/** May this friend be given this action? */
export const canDo = (action, char) => { const a = ACTIONS[action]; return Boolean(a) && (!a.kind || a.kind === CHARACTERS[char]?.kind) && (!a.only || a.only.includes(char)); };
/** The action itself, or the nearest one this friend can do. */
export const nearest = (action, char) => (ACTIONS[action]?.only && !ACTIONS[action].only.includes(char) ? ACTIONS[action].near : action);

export const MOODS = { happy: 'Happy', calm: 'Calm', sad: 'Sad', surprised: 'Surprised', cheeky: 'Cheeky', sleepy: 'Sleepy' };
export const FRAMINGS = { wide: 'Whole set', group: 'Everyone', full: 'Whole body', medium: 'Half body', close: 'Close-up' };
export const ANGLES = { front: { name: 'Front', deg: 0 }, frontleft: { name: 'Front left', deg: -38 }, frontright: { name: 'Front right', deg: 38 }, left: { name: 'Left side', deg: -72 }, right: { name: 'Right side', deg: 72 } };
export const HEIGHTS = { low: 'Low', eye: 'Eye level', high: 'High' };
export const MOVES = { still: 'Still', follow: 'Follow', push: 'Push in', pull: 'Pull out', orbit: 'Circle around' };

/** The two screens of the app. Each has its own characters and places. */
/** The 3D screen is switched off for now. Set this to true to bring it back; nothing else needs to change. */
export const SHOW_3D = /** @type {boolean} */ (false);
/** Kathu, Kittu and Appu are switched off on the 2D screen for now: no buttons, no stories, and not in the picture, but still kept in saved cartoons. Set this to true to bring them back; nothing else needs to change. */
export const SHOW_OLD_FRIENDS = /** @type {boolean} */ (false);
const AWAY = new Set(SHOW_OLD_FRIENDS ? [] : ['kathu2d', 'kittu2d', 'appu2d']);
/** Is this friend switched on? */
export const isOn = char => !AWAY.has(char);
/** The screens that can be used, and the one a new user starts on. */
export const SCREENS = SHOW_3D ? ['2d', '3d'] : ['2d'], HOME = SHOW_3D ? '3d' : '2d';
export const KINDS = { '2d': { name: '2D', about: 'Minnu and friends', lead: 'minnu', set: 'garden' }, '3d': { name: '3D', about: 'Kathu and friends', lead: 'kathu', set: 'meadow' } };
/** Which screen a project belongs to. Projects from before there were two screens do not say, so look at who is in them. */
export function kindOf(p) {
  if (KINDS[p.kind]) return p.kind;
  const actors = p.scenes.flatMap(s => s.actors);
  return (actors.length ? actors.every(a => CHARACTERS[a.char]?.kind === '2d') : SETS[p.scenes[0]?.set]?.kind === '2d') ? '2d' : '3d';
}
/** The same friend on the other screen, or as drawn on this one. */
export const onScreen = (k, kind) => (CHARACTERS[k]?.kind === kind ? k : Object.keys(CHARACTERS).find(q => CHARACTERS[q].kind === kind && (CHARACTERS[q].twin === k || CHARACTERS[k]?.twin === q)));
