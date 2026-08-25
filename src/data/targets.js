// Daily nutrition targets. These live here as fixed config rather than
// inside `profile`/`goals`, because the data model you gave me doesn't
// include calorie/macro fields — it only has weight, VO2, and race
// times. I kept that shape as instructed rather than extending it, so
// these numbers aren't editable from the Setup screen. Tell me if
// you'd rather they were and I'll add fields for them.
export const NUTRITION_TARGETS = {
  calories: 2200,
  protein: { min: 180, max: 200 },
  carbs: { min: 220, max: 260 },
  fat: { min: 60, max: 70 },
}
