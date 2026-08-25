// The shape of the app's entire state. Every screen ultimately reads
// from, and writes back through, this one shape.
//
// `null` means "not tracked" and is kept separate from `0` on purpose —
// a day you didn't weigh yourself is not a day you weighed nothing, and
// the calculations in calculations.js skip nulls rather than counting
// them as zero.
//
// These are neutral placeholders, not anyone's real numbers. This only
// matters the moment someone opens the app with empty localStorage —
// your own saved data lives in your browser already and is untouched by
// this — but it's exactly what a friend sees the first time they open a
// shared copy, and they shouldn't be greeted with someone else's weight
// and goal already filled in.
export function defaultData() {
  return {
    profile: {
      currentWeight: null,
      currentVO2: null,
      current5kPB: null,
      current10kPB: null,
      currentCyclingPerWeek: null,
    },
    goals: {
      weightGoal: null,
      vo2Goal: null,
      run5kGoal: null,
      run10kGoal: null,
      cyclingGoal: null,
      // Lets Setup hide a goal card entirely rather than just leaving its
      // target blank — someone who doesn't cycle shouldn't have to look
      // at an empty cycling goal every time they open Goals.
      enabled: { vo2: true, run5k: true, run10k: true, cycling: true },
      // User-defined goals beyond the built-in five. Each is a simple
      // current-vs-target number the person updates by hand on the
      // Goals screen — not a daily time series like weight, since a
      // custom metric has no dedicated dailyLogs field to log against.
      custom: [],
    },
    dailyLogs: [],
    meals: [],
  }
}
