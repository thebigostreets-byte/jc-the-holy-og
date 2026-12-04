import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {runInNewContext} from 'node:vm';

const source = readFileSync(new URL('../jc-map-game.js', import.meta.url), 'utf8');
const start = source.indexOf("  game.renderer.domElement.addEventListener('pointerdown', e => {");
const end = source.indexOf("  for(const type of ['pointerup','pointercancel'])addEventListener", start);
assert(start >= 0 && end > start, 'Find the live canvas gesture listeners');
const listeners = new Map();
const appliedGestures = [];
const closedPanel = {classList: {contains: () => false}};
runInNewContext(source.slice(start, end), {
  game: {renderer: {domElement: {
    addEventListener(type, listener) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(listener);
    },
    setPointerCapture() {},
  }}},
  window: {},
  playing: true,
  coarseDevice: true,
  conversation: {isOpen: false},
  settingsPanel: closedPanel,
  weaponWheel: closedPanel,
  wheel: closedPanel,
  teleportAim: false,
  touchGestureStart: null,
  performance: {now: () => 0},
  holdWheelGesture: {
    down: () => false,
    move: () => false,
    up: () => false,
    interrupted() {},
  },
  gestureCenter(points) {
    let x = 0;
    let y = 0;
    for (const point of points.values()) {
      x += point.x;
      y += point.y;
    }
    return {x: x / points.size, y: y / points.size};
  },
  applyScreenGesture(start, end) {
    appliedGestures.push({fingers: start.fingers, rise: start.y - end.clientY});
  },
});

function dispatch(type, pointerId, clientY) {
  const event = {pointerId, clientX: pointerId * 30, clientY, pointerType: 'touch', button: 0, preventDefault() {}};
  for (const listener of listeners.get(type)) listener(event);
}

dispatch('pointerdown', 1, 100);
dispatch('pointerdown', 2, 100);
dispatch('pointermove', 1, 20);
dispatch('pointermove', 2, 20);
dispatch('pointerup', 1, 20);
assert.equal(appliedGestures.length, 0);
dispatch('lostpointercapture', 1, 20);
dispatch('pointerup', 2, 20);
dispatch('lostpointercapture', 2, 20);
assert.deepEqual(appliedGestures, [{fingers: 2, rise: 80}]);

dispatch('pointerdown', 3, 100);
dispatch('pointerdown', 4, 100);
dispatch('pointercancel', 3, 20);
dispatch('lostpointercapture', 3, 20);
dispatch('pointerup', 4, 20);
assert.equal(appliedGestures.length, 1, 'An interrupted gesture must not cast');

console.log('PASS: two-finger swipes survive normal pointer release and cancel on interrupted touches');
