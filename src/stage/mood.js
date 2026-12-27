// The light and the air of the valley scenes.
import { U, app, color, flat } from './core.js';

const paper = flat('#e9ebe3'),
  night = flat('#0b0f0e'),
  nightTop = flat('#050706');
/** Sets all values of the valley. day: 0 night, 1 paper. */
export function mood({ day = 0, line = 1, contour = 1, points = 0, fog = 0, veil = 0, reveal = 150, scan = 0, glow = 0 }) {
  U.uTime.value = app.time;
  U.uDay.value = day;
  U.uLine.value = line;
  U.uContour.value = contour;
  U.uPts.value = points;
  U.uFog.value = fog;
  U.uVeil.value = veil;
  U.uReveal.value = reveal;
  U.uGlow.value = glow;
  U.uSurvey.value = 0;
  U.uPaint.value = 1;
  U.uScan.value.forEach((s, i) => (s.w = i ? 0 : scan));
  U.uFoot.value.forEach((f) => (f.w = 0));
  U.uShade.value.forEach((f) => (f.w = 0));
  U.uBg.value.copy(night).lerp(paper, day);
  U.uTop.value.copy(nightTop).lerp(paper, day);
  app.light = day > 0.5;
}
export const NIGHT = '#0b0f0e',
  PAPER = '#e9ebe3';
export const blend = (a, b, t) => '#' + color(a).lerp(color(b), t).getHexString();
