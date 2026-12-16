import { describe, expect, it } from 'vitest'
import { formatEgp } from '../../src/lib/currency'

describe('formatEgp', () => {
  it('formats numeric and decimal-string prices as EGP', () => {
    expect(formatEgp(1200)).toContain('EGP')
    expect(formatEgp('1200.50')).toContain('1,201')
  })

  it('rejects invalid prices', () => {
    expect(() => formatEgp('not-a-price')).toThrow('Price must be a finite number')
  })
})
