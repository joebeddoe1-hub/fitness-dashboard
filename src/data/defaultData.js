// The shape of the app's entire state. Every screen ultimately reads
// from, and writes back through, this one shape.
//
// `null` means "not tracked" and is kept separate from `0` on purpose —
// a day you didn't weigh yourself is not a day you weighed nothing, and
// the calculations in calculations.js skip nulls rather than counting
// them as zero.
export function defaultData() {
  return {
    profile: {
      currentWeight: 103.9,
      currentVO2: 38.6,
      current5kPB: null,
      current10kPB: null,
      currentCyclingPerWeek: null,
    },
    goals: {
      weightGoal: 82,
      vo2Goal: 43,
      run5kGoal: null,
      run10kGoal: null,
      cyclingGoal: null,
    },
    dailyLogs: [],
    meals: [],
  }
}
