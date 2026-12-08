/**
 * Rhythm of an ITF pattern, measured from a reference performance of Chon-Ji (front camera, 30 fps):
 * 2D pose estimation (MediaPipe Pose, heavy model) for joint speeds and hip height, audio peaks for the moment of impact.
 * Each curve covers one movement, from the previous impact (u = 0) to this impact (u = 1), 41 samples, median of moves 2-19.
 * The data only describes timing, not the choreography, so it is reused for every movement.
 */
/** Share of the step (feet, hips) completed: a hold of ~0.7 s, then the step. */
export const LEG_CURVE = [0.0, 0.001, 0.007, 0.008, 0.013, 0.017, 0.021, 0.024, 0.029, 0.029, 0.029, 0.029, 0.031, 0.037, 0.042, 0.048, 0.058, 0.071, 0.09, 0.118, 0.147, 0.173, 0.198, 0.225, 0.276, 0.336, 0.404, 0.451, 0.501, 0.551, 0.599, 0.649, 0.702, 0.77, 0.818, 0.857, 0.899, 0.941, 0.965, 0.987, 1.0];
/** Share of the hand path completed: slow chamber, then the snap in the last ~0.25 s. */
export const ARM_CURVE = [0.0, 0.0, 0.004, 0.006, 0.007, 0.007, 0.007, 0.007, 0.007, 0.007, 0.007, 0.007, 0.012, 0.018, 0.025, 0.041, 0.065, 0.085, 0.107, 0.139, 0.165, 0.189, 0.216, 0.235, 0.268, 0.304, 0.348, 0.389, 0.421, 0.452, 0.477, 0.506, 0.539, 0.575, 0.633, 0.73, 0.829, 0.919, 0.972, 0.991, 1.0];
/** Sine wave: hip height offset, in body heights (down, up, down). */
export const WAVE_CURVE = [0.0, 0.0, -0.001, -0.002, -0.002, -0.003, -0.002, -0.002, -0.001, -0.0, 0.002, 0.003, 0.007, 0.009, 0.01, 0.008, 0.003, -0.001, -0.011, -0.007, -0.015, -0.015, -0.012, -0.003, 0.016, 0.035, 0.052, 0.078, 0.091, 0.102, 0.113, 0.115, 0.115, 0.111, 0.093, 0.068, 0.02, 0.0, 0.0, 0.0, 0.0];
/** Seconds from impact to impact for moves 1..19 of the reference performance, and their mean. */
export const MOVE_SECONDS = [1.44, 1.64, 1.99, 1.79, 1.87, 1.78, 1.84, 1.8, 1.99, 1.76, 1.88, 1.78, 1.89, 1.83, 1.87, 1.91, 1.64, 1.92, 1.82];
export const MEAN_MOVE_SECONDS = 1.83;

export function sample(curve: number[], u: number) {
  const x = Math.max(0, Math.min(1, u)) * (curve.length - 1), i = Math.min(curve.length - 2, Math.floor(x));
  return curve[i] + (curve[i + 1] - curve[i]) * (x - i);
}
