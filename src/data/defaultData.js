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
    },
    goals: {
      // Weight is the only goal type with real, dedicated support — a
      // daily log, a weekly average, a trend, a pace projection. Every
      // other goal (VO2, a 5km time, cycling, or anything else) is a
      // user-defined entry in `custom` instead of its own hardcoded
      // field: no goal gets to be "built in" just because it shipped
      // with the app, so nobody's stuck with a goal card for something
      // they don't care about.
      weightGoal: null,
      // Each is a simple current-vs-target number the person updates by
      // hand on the Goals screen — not a daily time series like weight,
      // since a custom metric has no dedicated dailyLogs field to log
      // against. May start from a preset (see goalPresets.js) or be
      // typed from scratch.
      custom: [],
    },
    dailyLogs: [],
    meals: [],
  }
}
