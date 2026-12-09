export function calculateNextReview(
  quality: number, // 0-5
  currentInterval: number,
  currentEase: number,
  currentReps: number,
): { interval: number; ease: number; reps: number; nextDate: Date } {
  let ease = currentEase;
  let reps = currentReps;
  let interval = currentInterval;

  if (quality < 3) {
    reps = 0;
    interval = 1;
  } else {
    reps += 1;
    if (reps === 1) interval = 1;
    else if (reps === 2) interval = 6;
    else interval = Math.round(currentInterval * ease);
    ease = ease + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));
    if (ease < 1.3) ease = 1.3;
  }

  const nextDate = new Date();
  nextDate.setDate(nextDate.getDate() + interval);
  return { interval, ease, reps, nextDate };
}
