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
  malu: { kind: '2d', name: 'Malu', ml: 'മാളു', about: 'flat 2D cartoon grown-up cat, orange with stripes, lashes and a cream scarf with green leaves, warm and motherly friend of Minnu', color: '#d9782f', words: ['malu', 'maalu', 'മാളു', 'മാലു', 'mother cat', 'mama cat', 'അമ്മപ്പൂച്ച'] },
  july: { kind: '2d', name: 'July', ml: 'ജൂലി', about: 'flat 2D cartoon grown-up Shih Tzu, cream with brown patches, long ears, a red bow and a purple collar, warm and motherly friend of Mittu', color: '#8f6fc0', words: ['july', 'ജൂലൈ', 'ജൂലി', 'mother dog', 'mama dog', 'അമ്മപ്പട്ടി'] },
  kakkachan: { kind: '2d', name: 'Kakkachan', ml: 'കാക്കച്ചൻ', about: 'flat 2D cartoon grown-up crow, dark grey with black wings and a strong grey beak, the calm, wise and friendly elder of the friends', color: '#454c60', words: ['kakkachan', 'kaakkachan', 'കാക്കച്ച', 'crow', 'കാക്ക'] },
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
  mango: {
    kind: '2d', name: 'Mango garden', about: 'Kerala garden with a big mango tree on the left, one ripe mango on a branch, a well, a bench and coconut palms',
    bounds: { x: [-7, 7], z: [-1.3, 2.4] },
    spots: {
      center: { name: 'Middle', x: 2.1, z: 0.3 }, left: { name: 'Left', x: -1.6, z: 0.3 }, right: { name: 'Right', x: 3.6, z: 0.3 },
      front: { name: 'Near the camera', x: 0.6, z: 1.6 }, back: { name: 'By the fence', x: 2.4, z: -0.9 }, tree: { name: 'By the tree', x: 0.7, z: -0.2 },
      branch: { name: 'Up on the branch', x: 0.86, z: -1.3 }, flowers: { name: 'By the flowers', x: -1.6, z: 1.7 },
      offleft: { name: 'Off stage, left', x: -7, z: 0.2 }, offright: { name: 'Off stage, right', x: 7, z: 0.2 },
    },
  },
  path: {
    kind: '2d', name: 'Garden path', about: 'A sandy path through the Kerala garden that leads to the river: white fence, flowers, a little gate, coconut palms and big trees behind',
    bounds: { x: [-7.8, 7.8], z: [-0.9, 2.6] },
    spots: {
      center: { name: 'Middle', x: 0, z: 0.5 }, left: { name: 'Left', x: -2.6, z: 0.5 }, right: { name: 'Right', x: 2.6, z: 0.5 }, front: { name: 'Near the camera', x: 0, z: 1.7 }, back: { name: 'By the fence', x: 0, z: -0.8 },
      gate: { name: 'By the gate', x: 4.2, z: 0 }, offleft: { name: 'Off stage, left', x: -7.8, z: 0.5 }, offright: { name: 'Off stage, right', x: 7.8, z: 0.5 },
    },
  },
  oldtree: {
    kind: '2d', name: 'Old tree', about: 'A very old, broad tree with a hollow and thick roots on the right, a grassy clearing with flowers, a white fence and coconut palms',
    bounds: { x: [-7, 7], z: [-0.9, 2.6] },
    spots: {
      center: { name: 'Middle', x: 0, z: 0.4 }, left: { name: 'Left', x: -2.6, z: 0.4 }, right: { name: 'Right', x: 2.6, z: 0.4 }, front: { name: 'Near the camera', x: 0, z: 1.7 }, back: { name: 'By the fence', x: -1, z: -0.8 },
      tree: { name: 'By the tree', x: 3.2, z: 0.2 }, offleft: { name: 'Off stage, left', x: -7, z: 0.4 }, offright: { name: 'Off stage, right', x: 7, z: 0.6 },
    },
  },
  shore: {
    kind: '2d', name: 'Sandy river bank', about: 'A quiet, wide Kerala river with a small sandy bank in front, a moored wooden boat, lotus flowers, coconut palms, green hills and a house on the other side',
    bounds: { x: [-7, 7], z: [-0.9, 0.85] }, // further back is water
    spots: {
      center: { name: 'Middle', x: 0, z: 0 }, left: { name: 'Left', x: -2.4, z: 0.1 }, right: { name: 'Right', x: 2.1, z: 0.15 }, front: { name: 'Near the camera', x: 0, z: 0.8 }, back: { name: 'By the water', x: -0.6, z: -0.75 },
      offleft: { name: 'Off stage, left', x: -7, z: 0.1 }, offright: { name: 'Off stage, right', x: 7, z: 0.1 },
    },
  },
  underwater: {
    kind: '2d', name: 'Under the water', about: 'The sandy bottom of the river: sunlight from above, water plants, roots, stones and shells. The home of Grandpa Fish',
    bounds: { x: [-6, 5], z: [-1.5, 0.45] },
    spots: {
      center: { name: 'Middle', x: 0, z: 0 }, left: { name: 'Left', x: -1.6, z: 0 }, right: { name: 'Right', x: 1.6, z: 0 }, front: { name: 'Near the camera', x: 0, z: 0.4 }, back: { name: 'Further back', x: 0, z: -1.4 },
      offleft: { name: 'Off stage, left', x: -6, z: 0 }, offright: { name: 'Off stage, right', x: 5, z: 0 },
    },
  },
  rocks: {
    kind: '2d', name: 'Rocky hill', about: 'A small hill of big round rocks beside the garden: a sandy path, a white fence with a gate, banana plants and coconut palms. Whoever calls out here hears an echo',
    bounds: { x: [-4.6, 9.8], z: [-0.9, 2.6] },
    spots: {
      center: { name: 'Middle', x: 0, z: 0.4 }, left: { name: 'Left', x: -2.4, z: 0.4 }, right: { name: 'Right', x: 2.4, z: 0.4 }, front: { name: 'Near the camera', x: 0, z: 1.7 }, back: { name: 'By the fence', x: -1.5, z: -0.8 },
      rocks: { name: 'By the rocks', x: 4.2, z: 0.1 }, offleft: { name: 'Off stage, left', x: -4.6, z: 0.4 }, offright: { name: 'Off stage, right', x: 9.8, z: 0.6 },
    },
  },
  river: {
    kind: '2d', name: 'River', about: 'Kerala river with a wooden bridge on the left, lotus flowers, a grassy bank, a white fence and coconut palms; a colourful little boat floats in front of the bank',
    bounds: { x: [-5.76, 5], z: [-1.2, 4.28] }, // the far left is the bridge, which leads towards the camera
    spots: {
      center: { name: 'Middle', x: -0.2, z: 0.8 }, left: { name: 'Left', x: -1.7, z: 0.8 }, right: { name: 'Right', x: 1.5, z: 0.7 },
      front: { name: 'By the water', x: 0.2, z: 1.35 }, back: { name: 'By the fence', x: 0.4, z: -1.1 },
      bridge: { name: 'On the bridge', x: -4.4, z: 2.45 }, offleft: { name: 'Over the bridge', x: -5.76, z: 4.28 }, offright: { name: 'Off stage, right', x: 5, z: 0.4 },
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
  bounce: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july'], near: 'trot', name: 'Bounce along', group: 'Move', travels: true, speed: 1.35, dur: 1.8, words: ['bounces', 'bounce', 'skips', 'prances', 'തുള്ളിച്ചാടി', 'തുള്ളിത്തുള്ളി'] },
  slide: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july'], near: 'run', name: 'Run and skid', group: 'Move', travels: true, speed: 1.75, dur: 1.8, words: ['skids', 'skid', 'slides', 'slide', 'slips', 'വഴുതി', 'തെന്നി'] },
  belly: { kind: '2d', only: ['chikku'], near: 'slide', name: 'Slide on the tummy', group: 'Move', travels: true, speed: 1.75, dur: 1.8, words: ['slides on the tummy', 'slides on its tummy', 'slides on the belly', 'slides on its belly', 'tummy slide', 'belly slide', 'വയറ്റത്ത് തെന്നി', 'കമിഴ്ന്ന് തെന്നി'] },
  chase: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july'], near: 'run', name: 'Chase a butterfly', group: 'Move', travels: true, speed: 2.5, dur: 1.6, words: ['chases a butterfly', 'chases the butterfly', 'chase a butterfly', 'runs after the butterfly', 'runs after a butterfly', 'പൂമ്പാറ്റയുടെ പിന്നാലെ', 'പൂമ്പാറ്റയെ പിടിക്ക'] },
  hop: { kind: '2d', only: ['kunju', 'chikku', 'kakkachan'], near: 'jump', name: 'Tiny hops', group: 'Move', travels: true, speed: 0.95, dur: 1.6, words: ['hops', 'hop', 'hopping', 'ചാടിച്ചാടി', 'തത്തിത്തത്തി'] },
  shove: { kind: '2d', only: ['minnu', 'mittu'], near: 'walk', name: 'Push with the nose', group: 'Move', travels: true, speed: 1, dur: 1.6, words: ['pushes with the nose', 'pushes a bowl', 'pushes the bowl', 'nudges the bowl', 'മൂക്കു കൊണ്ട് തള്ളി'] },
  tiptoe: { kind: '2d', only: ['minnu', 'mittu'], near: 'walk', name: 'Tiptoe', group: 'Move', travels: true, speed: 0.62, dur: 2.6, words: ['tiptoes', 'tiptoe', 'tiptoeing', 'creeps', 'പമ്മി'] },
  fly: { kind: '2d', only: ['kakkachan'], near: 'jump', name: 'Fly', group: 'Move', travels: true, speed: 1.9, dur: 2, words: ['flies', 'fly', 'flies down', 'പറന്നു', 'പറന്ന്', 'പറക്കു'] },
  idle: { name: 'Rest', group: 'Pose', dur: 2, words: ['waits', 'wait', 'rests'] },
  stand: { name: 'Stand up', group: 'Pose', dur: 1, words: ['stands', 'gets up', 'wakes', 'wags', 'wagged', 'വാലാട്ടി', 'വാൽ ആട്ടി', 'എഴുന്നേ', 'നിന്നു'] },
  sit: { name: 'Sit', group: 'Pose', dur: 2, words: ['sit', 'sits', 'ഇരുന്ന', 'ഇരിക്ക'] },
  sleep: { name: 'Sleep', group: 'Pose', dur: 3, words: ['sleep', 'sleeps', 'lies', 'naps', 'ഉറങ്ങ', 'കിടന്ന', 'കിടക്ക'] },
  look: { name: 'Look around', group: 'Pose', dur: 2.5, words: ['looks', 'look', 'searches', 'peeks', 'watches', 'നോക്കി', 'നോക്കു'] },
  sniff: { kind: '2d', name: 'Sniff the ground', group: 'Pose', dur: 3.2, words: ['sniffs', 'sniff', 'smells', 'smell', 'explores', 'മണത്തു', 'മണക്ക', 'മണപ്പി'] },
  wash: { kind: '2d', name: 'Wash the face', group: 'Pose', dur: 4.2, words: ['washes', 'wash', 'cleans', 'grooms', 'കഴുകി', 'കഴുകു', 'വൃത്തിയാക്ക'] },
  peck: { kind: '2d', only: ['kunju', 'kakkachan'], near: 'sniff', name: 'Peck the ground', group: 'Pose', dur: 2.9, words: ['pecks', 'peck', 'pecking', 'picks up grain', 'grain', 'seeds', 'കൊത്തി', 'കൊത്തു', 'കൊത്തുന്ന', 'കൊത്തിപ്പെറുക്ക'] },
  scratch: { kind: '2d', only: ['kunju'], near: 'sniff', name: 'Scratch with a foot', group: 'Pose', dur: 3.4, words: ['scratches', 'scratch', 'digs', 'ചികഞ്ഞ', 'ചികയു', 'ചിക്കി'] },
  shake: { kind: '2d', only: ['kunju', 'mittu', 'kakkachan'], near: 'dance', name: 'Shake itself', group: 'Pose', dur: 1.7, words: ['shakes', 'shake', 'fluffs', 'ruffles', 'കുടഞ്ഞ', 'കുടയു'] },
  stretch: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july', 'kakkachan'], near: 'look', name: 'Stretch', group: 'Pose', dur: 2.8, words: ['stretches', 'stretch', 'മൂരിനിവർ'] },
  hide: { kind: '2d', name: 'Crouch and hide', group: 'Pose', dur: 3, words: ['hides behind', 'hide behind', 'crouches', 'crouch', 'പതുങ്ങിയിരു'] },
  rustle: { kind: '2d', name: 'Shake the bush', group: 'Pose', dur: 1.8, words: ['rustles', 'rustle', 'shakes the bush', 'the bush shakes', 'ഇല അനക്ക'] },
  sing: { name: 'Sing', group: 'Perform', dur: 4, words: ['sing', 'sings', 'പാടി', 'പാടു', 'പാട്ട്'] },
  talk: { name: 'Talk', group: 'Perform', dur: 2.5, words: ['says', 'say', 'talks', 'speaks', 'asks', 'tells', 'meows', 'chirps', 'chirp', 'cheeps', 'tweets', 'squeaks', 'squeak', 'chatters', 'ചിലച്ച', 'ചിലയ്ക്ക', 'ചിലക്ക', 'barks', 'bark', 'woofs', 'calls', 'കുരച്ചു', 'കുരയ്ക്ക', 'പറഞ്ഞു', 'പറയു', 'ചോദിച്ച', 'വിളിച്ച'] },
  play: { kind: '2d', name: 'Play together', group: 'Perform', dur: 5, words: ['plays', 'play', 'plays with', 'wrestle', 'wrestles', 'play fight', 'കളിക്ക', 'കളിച്ചു'] },
  dance: { name: 'Dance', group: 'Perform', dur: 4, words: ['dance', 'dances', 'plays', 'play', 'നൃത്തം', 'കളിക്ക', 'കളിച്ചു', 'തുള്ളി'] },
  wave: { name: 'Wave hello', group: 'Perform', dur: 2, words: ['wave', 'waves', 'greets', 'കൈവീശി', 'ഹായ്'] },
  eat: { name: 'Eat or drink', group: 'Perform', dur: 3, words: ['eat', 'eats', 'drink', 'drinks', 'licks', 'കുടിക്ക', 'കുടിച്ച', 'തിന്നു', 'കഴിക്ക'] },
  hug: { name: 'Nuzzle', group: 'Perform', dur: 2, words: ['hug', 'hugs', 'nuzzles', 'kisses', 'ഉമ്മ', 'കെട്ടിപ്പിടി'] },
  bat: { kind: '2d', name: 'Play with a butterfly', group: 'Perform', dur: 4, words: ['butterfly', 'catch a butterfly', 'plays with a butterfly', 'ചിത്രശലഭ', 'പൂമ്പാറ്റ'] },
  roll: { kind: '2d', name: 'Roll over', group: 'Perform', dur: 3, words: ['rolls', 'roll', 'tumbles', 'ഉരുണ്ട', 'ഉരുളു', 'മറിഞ്ഞ'] },
  tumble: { kind: '2d', only: ['kunju', 'chikku', 'malu', 'july'], near: 'roll', name: 'Tumble over', group: 'Perform', dur: 2.6, words: ['tumbles', 'tumble', 'somersault', 'head over heels', 'തലകുത്തി', 'കരണം'] },
  flap: { kind: '2d', only: ['kunju', 'kakkachan'], near: 'cheer', name: 'Flap the wings', group: 'Perform', dur: 2.2, words: ['flaps', 'flap', 'flutters', 'flutter', 'wings', 'ചിറകടിച്ച', 'ചിറകടിക്ക', 'ചിറക'] },
  nibble: { kind: '2d', only: ['chikku'], near: 'eat', name: 'Nibble an acorn', group: 'Perform', dur: 5, words: ['nibbles', 'nibble', 'nibbling', 'acorn', 'acorns', 'nut', 'nuts', 'eats an acorn', 'eats the acorn', 'eats a nut', 'eats the nut', 'fills the cheeks', 'cheeks', 'കൊറിച്ച', 'കൊറിക്ക', 'കരണ്ട', 'അണ്ടിപ്പരിപ്പ'] },
  bury: { kind: '2d', only: ['chikku'], near: 'sniff', name: 'Hide an acorn', group: 'Perform', dur: 6, words: ['digs', 'dig', 'digs a hole', 'buries', 'bury', 'hides the acorn', 'hides an acorn', 'hides the nut', 'hides a nut', 'കുഴിച്ച', 'കുഴിക്ക', 'കുഴിയെടു', 'ഒളിപ്പിച്ച', 'ഒളിച്ചുവ'] },
  flick: { kind: '2d', only: ['chikku'], near: 'stand', name: 'Flick the tail', group: 'Perform', dur: 2.5, words: ['flicks', 'flick', 'flicks the tail', 'swishes', 'വാലിളക്ക', 'വാൽ ഇളക്ക', 'വാൽ കുലുക്ക'] },
  climb: { kind: '2d', only: ['chikku'], near: 'jump', set: 'mango', name: 'Climb the tree', group: 'Move', travels: true, speed: 1.6, dur: 5, words: ['climbs', 'climb', 'climbing', 'കയറി', 'കയറു', 'കയറുന്ന'] },
  nudge: { kind: '2d', only: ['chikku'], near: 'point', set: 'mango', name: 'Push the mango down', group: 'Perform', dur: 3.4, words: ['pushes the mango', 'push the mango', 'drops the mango', 'mango falls', 'mango down', 'മാമ്പഴം വീ', 'picks the mango', 'മാമ്പഴം ഇട്ട', 'തള്ളി'] },
  share: { kind: '2d', near: 'talk', set: 'mango', name: 'Share the mango', group: 'Perform', dur: 2.6, words: ['shares', 'share', 'cuts the mango', 'പങ്കിട്ട', 'പങ്കുവ', 'ഷെയർ'] },
  point: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku', 'kakkachan'], near: 'look', name: 'Point', group: 'Perform', dur: 2.6, words: ['points', 'point', 'ചൂണ്ടി', 'കാണിച്ച'] },
  count: { kind: '2d', only: ['minnu', 'mittu', 'chikku'], near: 'shy', name: 'Cover the eyes and count', group: 'Perform', dur: 3.5, words: ['counts', 'count', 'counting', 'covers the eyes', 'closes the eyes', 'hide and seek', 'എണ്ണി', 'എണ്ണു', 'എണ്ണുന്ന', 'കണ്ണുപൊത്തി', 'കണ്ണ് പൊത്തി'] },
  tap: { kind: '2d', only: ['minnu', 'mittu', 'kakkachan'], near: 'point', name: 'Tap gently', group: 'Perform', dur: 1.6, words: ['taps', 'tap', 'തൊട്ടു', 'തട്ടി'] },
  draw: { kind: '2d', only: ['minnu', 'mittu'], near: 'tap', name: 'Draw with a wet paw', group: 'Perform', dur: 2.4, words: ['draws with water', 'draws a fish', 'draws with a wet paw', 'draws on the stone', 'വരയ്ക്കുന്നു', 'വരയ്ക്ക', 'വരച്ചു'] },
  peer: { kind: '2d', only: ['minnu', 'mittu'], near: 'sniff', name: 'Stare very closely', group: 'Pose', dur: 3, words: ['stares closely', 'watches very closely', 'looks very closely', 'brings his nose close', 'stares', 'സൂക്ഷിച്ചു നോക്ക', 'ഉറ്റുനോക്ക'] },
  swim: { kind: '2d', only: ['chikku'], near: 'point', name: 'Show a fish swimming', group: 'Perform', dur: 2.4, words: ['shows how a fish swims', 'swims off', 'swimming paw', 'നീന്തി'] },
  press: { kind: '2d', only: ['minnu', 'mittu'], near: 'tap', name: 'Press a paw print', group: 'Perform', dur: 1.3, words: ['presses a paw print', 'presses a print', 'makes a paw print', 'dips a paw', 'dips the paw'] },
  showpaw: { kind: '2d', only: ['minnu', 'mittu', 'chikku'], near: 'wave', name: 'Show a paw', group: 'Perform', dur: 1.8, words: ['shows a paw', 'shows the paw', 'lifts a paw', 'looks at the paw', 'looks at his own paw'] },
  pickup: { kind: '2d', only: ['minnu'], near: 'point', name: 'Pick up the pebble', group: 'Perform', dur: 3, words: ['picks up the pebble', 'pick up the pebble', 'picks up the stone', 'picks up a stone', 'takes the pebble', 'കല്ല് എടുത്ത', 'കല്ലെടുത്ത'] },
  bow: { kind: '2d', only: ['mittu'], near: 'pounce', name: 'Play bow', group: 'Perform', dur: 2.4, words: ['play bow', 'bows', 'bow'] },
  yarn: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july'], near: 'bat', name: 'Play with wool', group: 'Perform', dur: 4, words: ['yarn', 'wool', 'ball', 'plays with wool', 'plays with the wool', 'plays with yarn', 'plays with the yarn', 'plays with a ball', 'plays with the ball', 'പന്ത്', 'പന്തു', 'നൂലുണ്ട'] },
  peek: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july'], near: 'look', name: 'Peek-a-boo box', group: 'Perform', dur: 4.5, words: ['peek-a-boo', 'peekaboo', 'box', 'hides', 'hide', 'ഒളിച്ച', 'ഒളിക്ക', 'പെട്ടി'] },
  tug: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july'], near: 'dance', name: 'Pull a rope', group: 'Perform', dur: 3.5, words: ['rope', 'pulls', 'tug', 'tugs', 'കയർ', 'വലിച്ച', 'വലിക്ക'] },
  whisper: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july', 'kakkachan'], near: 'talk', name: 'Whisper a secret', group: 'Perform', dur: 2.8, words: ['whispers', 'whisper', 'secret', 'രഹസ്യ', 'അടക്കം പറഞ്ഞു', 'ചെവിയിൽ'] },
  pep: { kind: '2d', only: ['chikku', 'malu', 'july'], near: 'talk', name: 'Pep talk', group: 'Perform', dur: 3, words: ['pep talk', 'gives a pep talk', 'encourages', 'encourage', 'you can do it', 'we can do it', 'ധൈര്യം', 'പ്രോത്സാഹി'] },
  shrug: { kind: '2d', only: ['chikku'], near: 'talk', name: 'Shrug', group: 'Perform', dur: 2.2, words: ['shrugs', 'shrug', 'nobody there', 'does not know', 'അറിയില്ല', 'ആരുമില്ല'] },
  letgo: { kind: '2d', only: ['chikku'], near: 'point', name: 'Let a leaf fall', group: 'Play', dur: 3.2, words: ['lets the leaf fall', 'drops the leaf', 'drops a leaf', 'puts the leaf in the water', 'ഇല ഇട്ടു', 'ഇല ഇടു'] },
  aside: { kind: '2d', only: ['chikku'], near: 'point', name: 'Move a leaf aside', group: 'Play', dur: 3, words: ['moves the leaf aside', 'moves a leaf', 'moves one leaf', 'moves the leaf'] },
  perk: { kind: '2d', only: ['minnu', 'mittu', 'malu', 'july'], near: 'surprise', name: 'Ears up', group: 'Feel', dur: 1.5, words: ['ears go up', 'perks up', 'ears up', 'understands', 'ചെവി പൊക്കുന്നു'] },
  nose: { kind: '2d', only: ['minnu', 'mittu', 'malu', 'july'], near: 'look', name: 'Point with the nose', group: 'Move', dur: 2.5, words: ['points with his nose', 'points with her nose', 'nose point', 'മൂക്കുകൊണ്ട്'] },
  listen: { kind: '2d', only: ['minnu', 'mittu'], near: 'sit', name: 'Lay an ear on it and listen', group: 'Play', dur: 3, words: ['lays an ear', 'puts an ear', 'listens to the shell', 'listens to the pot', 'ചെവി വെച്ച', 'ചെവിയോർ'] },
  inpot: { kind: '2d', only: ['chikku'], near: 'hide', name: 'Hide in the clay pot', group: 'Play', dur: 4, words: ['creeps into the pot', 'hides in the pot', 'hops into the pot', 'കലത്തിൽ കയറി', 'കലത്തിൽ ഒളിച്ച'] },
  popout: { kind: '2d', only: ['chikku'], near: 'surprise', name: 'Look out of the clay pot', group: 'Play', dur: 3, words: ['looks out of the pot', 'pops out of the pot', 'കലത്തിൽ നിന്ന്'] },
  statue: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july'], near: 'stand', name: 'Stand like a statue', group: 'Perform', dur: 3, words: ['statue', 'stands like a statue', 'freezes', 'does not move', 'സ്റ്റാച്യു', 'അനങ്ങാതെ'] },
  sneeze: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july'], near: 'yawn', name: 'Sneeze', group: 'Feel', dur: 2.4, words: ['sneezes', 'sneeze', 'achoo', 'ഹാച്ഛീ', 'തുമ്മ'] },
  yawn: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july'], near: 'stretch', name: 'Yawn', group: 'Feel', dur: 2.4, words: ['yawns', 'yawn', 'yawning', 'opens his mouth wide', 'opens her mouth wide', 'കോട്ടുവാ'] },
  shut: { kind: '2d', only: ['chikku'], near: 'shy', name: 'Hold the mouth shut', group: 'Feel', dur: 2.6, words: ['holds his mouth shut', 'covers his mouth', 'paws over his mouth', 'വാ പൊത്തി'] },
  puffair: { kind: '2d', only: ['minnu', 'mittu', 'chikku', 'malu', 'july'], near: 'look', name: 'Blow air', group: 'Play', dur: 3, words: ['blows at', 'blows air', 'puffs', 'blows on the pinwheel', 'ഊതുന്നു'] },
  ride: { kind: '2d', name: 'Rock like a train', group: 'Perform', dur: 4, words: ['rocks from side to side', 'rock from side to side', 'rocks like a train', 'plays train', 'rides the train', 'ട്രെയിൻ', 'തീവണ്ടി'] },
  spin: { kind: '2d', only: ['mittu', 'kunju', 'chikku', 'malu', 'july'], near: 'dance', name: 'Chase the tail', group: 'Perform', dur: 3.2, words: ['chases her tail', 'chases his tail', 'chases its tail', 'chases the tail', 'chase the tail', 'spins', 'spin', 'twirls', 'വാലിന്റെ പിന്നാലെ', 'വാൽ പിടിക്ക', 'വട്ടം കറങ്ങ'] },
  wand: { kind: '2d', only: ['minnu'], near: 'look', name: 'Pick up the bubble wand', group: 'Perform', dur: 3, words: ['bubble wand', 'picks up the wand', 'takes the wand'] },
  blow: { kind: '2d', only: ['minnu'], near: 'look', name: 'Blow bubbles', group: 'Perform', dur: 5.5, words: ['blows bubbles', 'blow bubbles', 'blows a bubble', 'blows', 'bubbles', 'ഊതി', 'ഊതു', 'കുമിള', 'ബബിൾസ്'] },
  catch: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july'], near: 'bat', name: 'Try to catch a bubble', group: 'Perform', dur: 2.6, words: ['catches a bubble', 'catch a bubble', 'catches the bubble', 'catch the bubble', 'catch the bubbles', 'jumps at the bubble', 'reaches for the bubble'] },
  kick: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku'], near: 'yarn', name: 'Push the ball', group: 'Perform', dur: 1.4, words: ['kicks the ball', 'kicks', 'kick', 'pushes the ball', 'push the ball', 'rolls the ball', 'roll the ball', 'പന്ത് തട്ടി', 'പന്ത് ഉരുട്ടി'] },
  stop: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku'], near: 'yarn', name: 'Stop the ball', group: 'Perform', dur: 1.6, words: ['stops the ball', 'stop the ball', 'catches the ball', 'blocks the ball', 'പന്ത് പിടിച്ച', 'പന്ത് തടഞ്ഞ'] },
  umbrella: { kind: '2d', only: ['chikku'], near: 'trot', name: 'Leaf umbrella', group: 'Move', travels: true, speed: 1.7, dur: 3, words: ['leaf umbrella', 'holds a leaf', 'with a leaf', 'umbrella', 'കുട', 'ഇല പിടിച്ച'] },
  splash: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku'], near: 'bounce', name: 'Splash in the puddle', group: 'Perform', dur: 2.7, words: ['splashes', 'splash', 'jumps in the puddle', 'plays in the puddle', 'puddle', 'വെള്ളത്തിൽ കളി'] },
  longleaf: { kind: '2d', only: ['chikku'], near: 'point', set: 'river', name: 'Pick up the long leaf', group: 'Perform', dur: 3, words: ['picks up the leaf', 'picks up a leaf', 'picks up the long leaf', 'picks up a long leaf', 'long leaf', 'ഇല എടുത്ത'] },
  guide: { kind: '2d', only: ['chikku'], near: 'point', set: 'river', name: 'Push the boat with the leaf', group: 'Perform', dur: 4, words: ['pushes the boat', 'push the boat', 'guides the boat', 'nudges the boat', 'boat back', 'വള്ളം തള്ളി'] },
  clear: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku'], near: 'point', name: 'Clear a leaf away', group: 'Perform', dur: 2, words: ['clears the leaves', 'clear the leaves', 'removes the leaves', 'removes a leaf', 'takes a leaf away', 'moves the leaves', 'ഇല മാറ്റ'] },
  flower: { kind: '2d', only: ['minnu'], near: 'point', set: 'river', name: 'Put a flower in the boat', group: 'Perform', dur: 2.4, words: ['puts a flower', 'places a flower', 'flower in the boat', 'flower inside the boat', 'പൂവ് വെച്ച', 'പൂവ് വച്ച'] },
  drip: { kind: '2d', only: ['minnu'], near: 'surprise', name: 'A raindrop on the nose', group: 'Feel', dur: 2.2, words: ['raindrop', 'raindrop falls', 'drop on the nose', 'മഴത്തുള്ളി'] },
  cheer: { name: 'Cheer', group: 'Feel', dur: 2, words: ['cheers', 'cheer', 'celebrates', 'happy', 'സന്തോഷ'] },
  laugh: { name: 'Laugh', group: 'Feel', dur: 2, words: ['laugh', 'laughs', 'giggles', 'ചിരിച്ച', 'ചിരിക്ക'] },
  cry: { name: 'Cry', group: 'Feel', dur: 2.5, words: ['cry', 'cries', 'sad', 'കരഞ്ഞ', 'കരയു', 'സങ്കട'] },
  surprise: { name: 'Get a surprise', group: 'Feel', dur: 1.5, words: ['surprised', 'gasps', 'startled', 'ഞെട്ടി', 'അത്ഭുത'] },
  shy: { kind: '2d', only: ['minnu', 'mittu', 'kunju', 'chikku', 'malu', 'july', 'kakkachan'], near: 'talk', name: 'Feel shy', group: 'Feel', dur: 2.8, words: ['shy', 'shyly', 'bashful', 'embarrassed', 'നാണ', 'നാണിച്ച'] },
};
/** Things that can be put into the flat places. tall, wide: in cat-lengths. leafy: it shakes when a friend behind it does "Shake the bush". */
export const THINGS = {
  bush: { name: 'Big bush', leafy: true, wide: 2.3, tall: 1.62 },
  lowbush: { name: 'Low bush', leafy: true, wide: 1.75, tall: 0.78 },
  rock: { name: 'Rock', leafy: false, wide: 1.9, tall: 1.12 },
  pot: { name: 'Flower pot', leafy: true, wide: 0.85, tall: 0.92 },
  grass: { name: 'Tall grass', leafy: true, wide: 1.35, tall: 1.25 },
  lowbranch: { name: 'Small tree with a low branch', leafy: false, wide: 3.4, tall: 4.3 }, // Kakkachan can sit on the branch
  // toy: to play with, not to hide behind
  channel: { name: 'Water channel', leafy: false, toy: true, wide: 7, tall: 0.5 },
  leafheap: { name: 'Leaves in the channel', leafy: false, toy: true, wide: 1.6, tall: 0.6 },
  flowerbed: { name: 'Flower bed', leafy: false, toy: true, wide: 2.8, tall: 1.2 },
  drops: { name: 'Water drops', leafy: false, toy: true, wide: 4, tall: 0.2 },
  grandpafish: { name: 'Grandpa Fish', leafy: false, toy: true, sets: ['shore', 'underwater'], wide: 2.1, tall: 1.1 }, // sets: only in these places
  goldpebble: { name: 'Golden pebble', leafy: false, toy: true, wide: 0.27, tall: 0.2 },
  firefly: { name: 'Firefly', leafy: false, toy: true, wide: 0.5, tall: 0.5 },
  fireflies: { name: 'A few fireflies far away', leafy: false, toy: true, wide: 5, tall: 2 },
  echo: { name: 'Echo: sound that comes back', leafy: false, toy: true, wide: 1, tall: 1 },
  paper: { name: 'Large paper for prints', leafy: false, toy: true, wide: 3.6, tall: 1 },
  paintbowl: { name: 'Bowl of paint', leafy: false, toy: true, wide: 0.84, tall: 0.4 },
  tub: { name: 'Glass tub of water', leafy: false, toy: true, wide: 1.84, tall: 0.7 },
  pebble: { name: 'Grey pebble', leafy: false, toy: true, wide: 0.2, tall: 0.15 },
  mangoleaf: { name: 'Mango leaf', leafy: false, toy: true, wide: 0.54, tall: 0.2 },
  coconut: { name: 'Dry coconut', leafy: false, toy: true, wide: 0.5, tall: 0.5 },
  flatstone: { name: 'Flat stone to stand on', leafy: false, toy: true, wide: 1.1, tall: 0.5 },
  drawstone: { name: 'Wide flat stone to draw on', leafy: false, toy: true, wide: 3.4, tall: 0.6 },
  waterpic: { name: 'Picture drawn with water', leafy: false, toy: true, wide: 1.3, tall: 0.5 },
  waterbowl: { name: 'Coconut shell of water', leafy: false, toy: true, wide: 0.68, tall: 0.4 },
  touchmenot: { name: 'Touch-me-not (folds its leaves)', leafy: false, toy: true, wide: 1.1, tall: 1 },
  beanbed: { name: 'Bean that grows into a plant', leafy: false, toy: true, wide: 0.8, tall: 0.7 },
  sunpatch: { name: 'Sunlight wandering over the grass', leafy: false, toy: true, wide: 2, tall: 0.3 },
  roundbowl: { name: 'Round glass bowl that makes things look big', leafy: false, toy: true, wide: 1.2, tall: 0.96 },
  treeshade: { name: 'Shade of a tree', leafy: false, toy: true, wide: 2.1, tall: 0.6 },
  sunshine: { name: 'The sun in the sky', leafy: false, toy: true, sets: ['mango', 'path', 'oldtree'], wide: 1, tall: 1 },
  mound: { name: 'Small mound of earth', leafy: false, toy: true, wide: 1.12, tall: 0.6 },
  leafseat: { name: 'Banana leaf to sit on', leafy: false, toy: true, wide: 1.22, tall: 0.12 },
  shell: { name: 'Tiny shell', leafy: false, toy: true, wide: 0.4, tall: 0.32 },
  claypot: { name: 'Big clay pot on its side', leafy: false, toy: true, wide: 1.7, tall: 1.25 },
  pinwheel: { name: 'Pinwheel', leafy: false, toy: true, wide: 0.9, tall: 1.2 },
  breeze: { name: 'Breeze with flying leaves', leafy: false, toy: true, wide: 1.6, tall: 0.3 },
  ripples: { name: 'Stirred-up water', leafy: false, toy: true, sets: ['shore', 'underwater'], wide: 2, tall: 0.4 },
  paru: { name: 'Paru the butterfly', leafy: false, toy: true, wide: 1.2, tall: 1.1 },
  leafplant: { name: 'Leafy plant with a twig', leafy: false, toy: true, wide: 2.6, tall: 2.3 },
  caterpillar: { name: 'Caterpillar', leafy: false, toy: true, wide: 0.7, tall: 0.5 },
  chrysalis: { name: 'Chrysalis', leafy: false, toy: true, wide: 0.3, tall: 0.6 },
  newbutterfly: { name: 'New butterfly', leafy: false, toy: true, wide: 0.9, tall: 0.85 },
  lifecycle: { name: 'Picture: from egg to butterfly', leafy: false, toy: true, wide: 1, tall: 1 },
  sunbeams: { name: 'Sunbeams: how a shadow is made', leafy: false, toy: true, wide: 1, tall: 1 },
  shiny: { name: 'Shiny piece of metal', leafy: false, toy: true, wide: 0.7, tall: 0.3 },
  butterfly: { name: 'Butterfly of the rainbow film', leafy: false, toy: true, old: true, wide: 0.9, tall: 0.8 }, // old: no button any more, only kept for the cartoons that have it
  ball: { name: 'Red ball', leafy: false, toy: true, wide: 0.58, tall: 0.58 },
  bubblekit: { name: 'Bubble bottle', leafy: false, toy: true, wide: 0.46, tall: 0.62 },
  bubbles: { name: 'Floating bubbles', leafy: false, toy: true, wide: 3.4, tall: 2.6 },
  boat: { name: 'Little boat', leafy: false, toy: true, set: 'river', wide: 0.97, tall: 0.62 }, // set: only in this place
  longleaf: { name: 'Long leaf', leafy: false, toy: true, set: 'river', wide: 1.95, tall: 0.3 },
  puddle: { name: 'Puddle', leafy: false, toy: true, wide: 2.1, tall: 0.55 }, // it lies on the grass; tall is how deep it reaches, as seen
};
/** May this friend be given this action? */
export const canDo = (action, char, set) => { const a = ACTIONS[action]; return Boolean(a) && (!set || !a.set || a.set === set) && (!a.kind || a.kind === CHARACTERS[char]?.kind) && (!a.only || a.only.includes(char)); };
/** The action itself, or the nearest one this friend can do. */
export const nearest = (action, char, set) => { const a = ACTIONS[action]; return a && ((a.only && !a.only.includes(char)) || (set && a.set && a.set !== set)) ? nearest(a.near, char, set) : action; }; // set: some only work in one place, such as climbing the mango tree

/** The weather of a scene in the mango garden. */
export const SKIES = ['sun', 'evening', 'grey', 'brightening', 'dayspass']; // the other places
export const WEATHER = { sun: 'Sunny', clouding: 'Clouds come, it starts to rain', rain: 'Light rain', clearing: 'The rain slowly stops', rainbow: 'A rainbow comes out', grey: 'Grey clouds', brightening: 'The grey clouds go away', bow: 'Sunny, with the rainbow', newbow: 'A rainbow appears in the blue sky', dayspass: 'The days go by', evening: 'Evening, with stars', rainsun: 'Rain, sun, rain, sun: some days go by' };
export const MOODS = { happy: 'Happy', calm: 'Calm', sad: 'Sad', surprised: 'Surprised', puzzled: 'Puzzled', cheeky: 'Cheeky', sleepy: 'Sleepy' };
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
