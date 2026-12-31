// Copyright (c) 2026 Amar Pathak. All rights reserved. See art/LICENSE.md.
// His day. He goes by the clock on the device: wakes in the morning, calm by day, playful in the evening, and sleepier as the night darkens.
const line = (points, h) => {
  let i = 0;
  while (i < points.length - 2 && h > points[i + 1][0]) i++;
  const [a, b] = [points[i], points[i + 1]],
    k = Math.max(0, Math.min(1, (h - a[0]) / (b[0] - a[0])));
  return a[1] + (b[1] - a[1]) * k;
};
const SLEEPY = [
  [0, 1],
  [5, 1],
  [6.5, 0.3],
  [8, 0],
  [19, 0],
  [21, 0.35],
  [23, 0.8],
  [24, 1],
];
const PLAY = [
  [0, 0],
  [6, 0.2],
  [8, 0.8],
  [10, 0.45],
  [11, 0.3],
  [16, 0.3],
  [17.5, 1],
  [20, 1],
  [22, 0.25],
  [24, 0],
];

/** hour: 0 to 24, like 18.5 for half past six. sleepy and play go from 0 to 1. */
export const dayAt = (hour) => ({
  sleepy: line(SLEEPY, hour),
  play: line(PLAY, hour),
  morning: hour >= 5.5 && hour < 10,
});
/** When he howls today: once or twice, somewhere in the evening. It comes from the date and his looks, so every screen he visits agrees. */
export function howls(date, who) {
  let n = 2166136261;
  for (const c of `${date.getFullYear()}/${date.getMonth()}/${date.getDate()} ${who}`)
    n = Math.imul(n ^ c.codePointAt(0), 16777619) >>> 0;
  const at = (k) => 19 + 4 * (((n >>> k) & 1023) / 1024);
  return n >>> 31 ? [at(3), at(14)] : [at(3)];
}
export const hourOf = (date) => date.getHours() + date.getMinutes() / 60;
/** How long he stays on one screen at least, in milliseconds. Around a minute in the evening, several minutes by day. */
export const stayFor = (hour) => 1000 * (45 + 240 * (1 - dayAt(hour).play));
