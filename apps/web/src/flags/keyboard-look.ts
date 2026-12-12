// ?flags=keyboard-look (task input-touch-and-drag-look, #381): W A S D move and the arrow keys look. `input-touch-and-drag-look.ts` reads the name when it builds the input bindings; this file registers it so the Flag Hub lists it as its own switch.
import type { FeatureFlag } from '../skeleton/flags.ts';
import { KEYBOARD_LOOK_FLAG } from './input-touch-and-drag-look.ts';

const flag: FeatureFlag = {
  name: KEYBOARD_LOOK_FLAG,
  task: 'input-touch-and-drag-look',
  turnsOn: 'Look with the arrow keys while W A S D move',
};

export default flag;
