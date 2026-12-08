import type { MoveSpec } from './pose';

/**
 * Chon-Ji (천지), 19 movements, 9th gup. Starts facing D in parallel ready stance (narani junbi sogi).
 * Verified against https://dotaekwondo.net/itf/patterns/3/chon-ji.html — have a certified instructor confirm.
 */
export const CHON_JI: (MoveSpec | null)[] = [
  null,
  ['L', 'B', 0, 'W', 'L', 'low', 'L'], ['R', 'B', 0, 'W', 'R', 'punch', 'R'],
  ['R', 'A', 'cw', 'W', 'R', 'low', 'R'], ['L', 'A', 0, 'W', 'L', 'punch', 'L'],
  ['L', 'D', 0, 'W', 'L', 'low', 'L'], ['R', 'D', 0, 'W', 'R', 'punch', 'R'],
  ['R', 'C', 'cw', 'W', 'R', 'low', 'R'], ['L', 'C', 0, 'W', 'L', 'punch', 'L'],
  ['L', 'A', 0, 'L', 'L', 'inner', 'L'], ['R', 'A', 0, 'W', 'R', 'punch', 'R'],
  ['R', 'B', 'cw', 'L', 'R', 'inner', 'R'], ['L', 'B', 0, 'W', 'L', 'punch', 'L'],
  ['L', 'C', 0, 'L', 'L', 'inner', 'L'], ['R', 'C', 0, 'W', 'R', 'punch', 'R'],
  ['R', 'D', 'cw', 'L', 'R', 'inner', 'R'], ['L', 'D', 0, 'W', 'L', 'punch', 'L'],
  ['R', 'D', 0, 'W', 'R', 'punch', 'R'],
  ['R', 'D', 'back', 'W', 'L', 'punch', 'L'], ['L', 'D', 'back', 'W', 'R', 'punch', 'R'],
  ['L', 'D', 0, 'P', null, 'ready', null],
];
