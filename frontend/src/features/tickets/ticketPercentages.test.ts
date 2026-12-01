import { describe, expect, it } from 'vitest'
import { toWholePercentages } from './ticketPercentages.ts'

describe('toWholePercentages', () => {
  it.each([
    [[3, 3, 2], [38, 37, 25]],
    [[1, 1, 1], [34, 33, 33]],
    [[1, 0, 0], [100, 0, 0]],
    [[0, 0, 0], [0, 0, 0]],
  ])('turns %j into %j', (counts, expected) => {
    expect(toWholePercentages(counts)).toEqual(expected)
  })
})
