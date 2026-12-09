/** Взрыв сердечек (canvas-confetti) в розово-сиреневой гамме. */
import confetti from 'canvas-confetti';
import { media, mq } from './gsap.js';

export const LOVE_COLORS = ['#EF5FA7', '#F7A8CB', '#9D5CE6', '#C9B0F4', '#FFFFFF', '#FCD3E5'];

let heartShape = null;
function heart() {
  if (heartShape) return heartShape;
  try {
    heartShape = confetti.shapeFromPath({
      path: 'M167 72c19,-38 37,-56 75,-56 42,0 76,33 76,75 0,76 -76,151 -151,227 -76,-76 -151,-151 -151,-227 0,-42 33,-75 75,-75 38,0 57,18 76,56z',
    });
  } catch {
    heartShape = 'circle';
  }
  return heartShape;
}

/** @param {number} x 0..1 @param {number} y 0..1 */
export function heartBurst(x = 0.5, y = 0.5, { count = 36, spread = 360, velocity = 18, scalar = 1.4 } = {}) {
  if (mq(media.reduce)) return;
  confetti({
    particleCount: count,
    spread,
    startVelocity: velocity,
    gravity: 0.55,
    decay: 0.92,
    ticks: 180,
    scalar,
    origin: { x, y },
    colors: LOVE_COLORS,
    shapes: [heart()],
    zIndex: 400,
    disableForReducedMotion: true,
  });
}

export function heartShapes() {
  return [heart(), 'circle'];
}
