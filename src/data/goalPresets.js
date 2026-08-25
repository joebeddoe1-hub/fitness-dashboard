// Starting points for the "add a goal" form — not a separate goal type
// from custom goals, just pre-filled values for common fitness metrics
// so you don't have to remember the right unit or direction for a VO2
// Max goal. Picking one still creates a normal entry in goals.custom;
// nothing about it is special or hardcoded after that.
export const GOAL_PRESETS = [
  { label: 'VO2 Max', unit: '', direction: 'up' },
  { label: '5km time', unit: 'min', direction: 'down' },
  { label: '10km time', unit: 'min', direction: 'down' },
  { label: 'Cycling', unit: 'mi/week', direction: 'up' },
]
