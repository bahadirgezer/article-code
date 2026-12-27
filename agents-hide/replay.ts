// How it works, and where it breaks: https://bgezer.com/writing/agents-hide/

/** A town in the window: how far it is, and half its width as an angle, from where I sit. */
export interface Town { km: number; half: number }
/** Whether a town may be named when the heading could be `off` degrees wrong. */
export type Rule = (t: Town, off: number) => boolean;

/** The three rules, in the order the reviews left them. */
export const RULES: Record<'spacing' | 'width' | 'radius', Rule> = {
  // Near enough that the error stays under half the way to the next town, with towns 10.9 km apart.
  spacing: (t, off) => t.km < 10.9 / (2 * Math.sin((off * Math.PI) / 180)),
  // Wider than the error.
  width: (t, off) => 2 * t.half > off,
  // So wide that the whole error fits between its middle and its edge.
  radius: (t, off) => t.half > off,
};

/** The chance that a normally spread error stays under `limit` times its usual size (Abramowitz and Stegun, 7.1.26). */
export function within(limit: number): number {
  const x = limit / Math.SQRT2, k = 1 / (1 + 0.3275911 * x);
  return 1 - k * (0.254829592 + k * (-0.284496736 + k * (1.421413741 + k * (-1.453152027 + k * 1.061405429)))) * Math.exp(-x * x);
}

/** The chance that the name is on its town. With the doubt drawn round it, it is enough that the patch is. */
export const right = (t: Town, off: number, drawn = false) => within((t.half + (drawn ? off : 0)) / off);

/** Chow's rule. A wrong name costs 1 and an empty place costs `silence`: name it when that is the smaller risk. */
export const worth = (silence: number, drawn = false): Rule => (t, off) => 1 - right(t, off, drawn) < silence;

/** One second of a flight: the towns in the picture, how wrong the app takes its heading to be, and how wrong it was. */
export interface Second { towns: Town[]; claimed: number; real: number }

/** Both ways to fail, over a recorded flight: the share of names whose town isn't where the name says it is, and the share of
 * seconds without any name. A bare name says that its town is under the dot; with the doubt `drawn`, that it is in the patch. */
export function replay(flight: Second[], rule: Rule, drawn = false): { wrong: number; empty: number } {
  let named = 0, wrong = 0, empty = 0;
  for (const { towns, claimed, real } of flight) {
    const shown = towns.filter((t) => rule(t, claimed));
    named += shown.length;
    wrong += shown.filter((t) => real > t.half + (drawn ? claimed : 0)).length;
    if (!shown.length) empty++;
  }
  return { wrong: named ? wrong / named : 0, empty: empty / flight.length };
}
