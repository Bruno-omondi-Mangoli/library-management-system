const MS_PER_DAY = 1000 * 60 * 60 * 24;

/**
 * Pure function: the same inputs always give the same output, with no
 * database or Nest dependency. Every started day late costs ratePerDay.
 */
export function calculateFine(
  dueDate: Date,
  returnDate: Date,
  ratePerDay: number = 10,
): number {
  const daysLate = Math.max(
    0,
    Math.ceil((returnDate.getTime() - dueDate.getTime()) / MS_PER_DAY),
  );
  return daysLate * ratePerDay;
}