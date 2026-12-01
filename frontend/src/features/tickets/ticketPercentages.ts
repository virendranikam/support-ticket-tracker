/** Whole percentages that add up to 100, using the largest-remainder method. */
export function toWholePercentages(counts: readonly number[]): number[] {
  const total = counts.reduce((sum, count) => sum + count, 0)
  if (total === 0) {
    return counts.map(() => 0)
  }

  const exact = counts.map((count) => (count / total) * 100)
  const rounded = exact.map(Math.floor)
  const missing = 100 - rounded.reduce((sum, percentage) => sum + percentage, 0)

  const indexesByRemainder = exact
    .map((percentage, index) => ({ index, remainder: percentage % 1 }))
    .sort((a, b) => b.remainder - a.remainder)

  for (const { index } of indexesByRemainder.slice(0, missing)) {
    rounded[index] += 1
  }
  return rounded
}
