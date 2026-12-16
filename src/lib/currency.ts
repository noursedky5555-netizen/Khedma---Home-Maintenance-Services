const egpFormatter = new Intl.NumberFormat('en-EG', {
  style: 'currency',
  currency: 'EGP',
  maximumFractionDigits: 0,
})

export function formatEgp(amount: number | string): string {
  const value = Number(amount)
  if (!Number.isFinite(value)) throw new TypeError('Price must be a finite number')
  return egpFormatter.format(value)
}
