import { HOME, KINDS } from '../../shared/catalog.mjs';
import { buildScenes, readStory, type Script } from './script';
import { uid, type CharKey, type Kind, type Project, type SetKey } from './types';

/** The project a new user sees first: three short scenes with original lines. */
const HELLO: Script = {
  title: 'Kathu says hello', scenes: [
    { set: 'meadow', starts: [{ who: 'kittu', spot: 'right' }], steps: [
      { who: ['kathu'], action: 'run', to: 'center' }, { who: ['kathu'], action: 'wave', say: 'ഹായ്! ഞാൻ കാത്തു!', mood: 'happy', camera: { framing: 'medium' } },
      { who: ['kathu'], action: 'sing', say: 'ലാ ലാ ലാ... വരൂ, നമുക്ക് പാടാം!' }, { who: ['kittu'], action: 'laugh', face: 'kathu' }, { who: ['kathu', 'kittu'], action: 'dance', camera: { framing: 'group', move: 'orbit' } }] },
    { set: 'treehouse', starts: [{ who: 'kathu', spot: 'left' }, { who: 'appu', spot: 'right' }], steps: [
      { who: ['appu'], action: 'wave', face: 'kathu', say: 'കാത്തു, ഇങ്ങോട്ട് വരൂ!' }, { who: ['kathu'], action: 'walk', to: 'center' }, { who: ['kathu'], action: 'jump', to: 'step1', camera: { framing: 'full', move: 'follow' } }, { who: ['kathu'], action: 'jump', to: 'step2' }, { who: ['kathu'], action: 'cheer', mood: 'happy' }] },
    { set: 'room', starts: [{ who: 'kathu', spot: 'bowl' }, { who: 'kittu', spot: 'bowlback' }, { who: 'appu', spot: 'bowlright' }], steps: [
      { who: ['kathu', 'kittu'], action: 'eat', camera: { framing: 'group', angle: 'frontright' } }, { who: ['appu'], action: 'laugh', together: true }, { who: ['kathu'], action: 'talk', face: 'camera', say: 'പാൽ എനിക്ക് ഇഷ്ടമാണ്!', camera: { framing: 'close' } }, { who: ['kathu', 'kittu', 'appu'], action: 'dance', camera: { framing: 'wide' } }] },
  ],
};
export const FRIENDS_STORY = 'Kathu walks to the middle and sniffs. Kittu plays with Kathu. Minnu plays with a butterfly. Kittu pounces and rolls over. Kathu washes her face. Appu runs to the flowers. He waves "ഹായ് കൂട്ടുകാരേ!" Kittu runs to the middle. Kathu says "വരൂ, നമുക്ക് കളിക്കാം!" Everyone dances. They sing "ലാ ലാ ലാ!"';
export const MINNU_STORY = 'Minnu runs to the middle. She waves "ഹായ്! ഞാൻ മിന്നു!" She walks to the flowers and looks around. She jumps to the middle and sits. She sings "ലാ ലാ ലാ... വരൂ, നമുക്ക് പാടാം!" She dances and laughs. She cheers.';
export const MITTU_STORY = 'Mittu runs to the middle. She waves "ഹായ്! ഞാൻ മിട്ടു!" Minnu bounces to the right. Minnu says "ഹായ് മിട്ടു! വരൂ, നമുക്ക് കളിക്കാം!" Mittu barks "ബൗ ബൗ!" Mittu plays with Minnu. Mittu chases her tail. Minnu laughs. Mittu pulls the rope. They sing "ലാ ലാ ലാ!"';
export const KUNJU_STORY = 'Kunju runs to the middle. Kunju waves "ഹായ്! ഞാൻ കുഞ്ഞു!" Minnu walks to the right. Minnu says "ഹായ് കുഞ്ഞു! വരൂ, നമുക്ക് കളിക്കാം!" Mittu bounces to the left. Kunju flaps the wings. Kunju pecks the ground. Mittu laughs. Kunju plays with Minnu. Kunju chirps "ചിൽ ചിൽ!" Kunju jumps. They sing "ലാ ലാ ലാ!"';
export const CHIKKU_STORY = 'Chikku dashes to the middle. Chikku waves "ഹായ്! ഞാൻ ചിക്കു!" Minnu walks to the right. Minnu says "ഹായ് ചിക്കു! വരൂ, നമുക്ക് കളിക്കാം!" Mittu bounces to the left. Kunju hops to the flowers. Chikku nibbles the acorn. Kunju laughs. Chikku digs and hides the acorn. Chikku plays with Minnu. Chikku flicks the tail. Mittu says "ബൗ ബൗ!" They sing "ലാ ലാ ലാ!"';
export const MUMS_STORY = 'Malu and July wave "ഹായ് കൂട്ടുകാരേ!" Minnu runs to the middle. Malu says "മിന്നു, വരൂ മോളേ!" Malu hugs Minnu. Mittu bounces to the right. July laughs. July cheers. Mittu says "ബൗ ബൗ!" Malu plays with July. July pulls the rope. Malu tumbles. Minnu laughs. July says "നമുക്ക് പാടാം!" They sing "ലാ ലാ ലാ!"';
export function sampleProject(kind = HOME as Kind): Project {
  const script = kind === '2d' ? { ...readStory(MINNU_STORY, '2d').script, title: 'Minnu says hello' } : HELLO;
  return { version: 1, kind, id: uid(), name: script.title, fps: 24, width: 1280, height: 720, ...buildScenes(script), audio: [] };
}
export function emptyProject(kind = HOME as Kind, name = 'New animation'): Project {
  const char = KINDS[kind].lead as CharKey, id = char + '-' + uid();
  return { version: 1, kind, id: uid(), name, fps: 24, width: 1280, height: 720, audio: [], cues: [], scenes: [{ id: uid(), set: KINDS[kind].set as SetKey, duration: 6, fade: false, actors: [{ id, char, at: { x: 0, z: 0 }, face: 'camera', clips: [] }], shots: [{ id: uid(), start: 0, framing: 'full', target: 'all', angle: 'front', height: 'eye', move: 'still' }] }] };
}
