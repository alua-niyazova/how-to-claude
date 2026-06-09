import { describe, it, expect } from 'vitest'
import { buildClaimCsvRow, generateClaimsCSV } from '@/lib/utils/csv'

function makeClaim(overrides = {}) {
  return {
    id: 'claim-001',
    amount: 1234.5,
    expense_date: '2024-03-15',
    description: 'Business lunch',
    status: 'APPROVED',
    approved_at: '2024-03-20T14:30:00Z',
    claimant: { name: 'Alice Wong', email: 'alice@example.com', department: { name: 'Engineering' } },
    categories: { name: 'Meals' },
    approving_manager: { name: 'Bob Chen' },
    ...overrides,
  }
}

describe('buildClaimCsvRow', () => {
  it('maps all fields correctly from a full claim', () => {
    const row = buildClaimCsvRow(makeClaim())

    expect(row['Employee Name']).toBe('Alice Wong')
    expect(row['Employee Email']).toBe('alice@example.com')
    expect(row.Department).toBe('Engineering')
    expect(row.Category).toBe('Meals')
    expect(row['Amount (HKD)']).toBe('1234.50')
    expect(row['Expense Date']).toBe('2024-03-15')
    expect(row.Description).toBe('Business lunch')
    expect(row['Claim ID']).toBe('claim-001')
    expect(row['Approval Date']).toBe('2024-03-20')
    expect(row['Approver Name']).toBe('Bob Chen')
    expect(row.Status).toBe('APPROVED')
  })

  it('formats amount to 2 decimal places', () => {
    const row = buildClaimCsvRow(makeClaim({ amount: 100 }))
    expect(row['Amount (HKD)']).toBe('100.00')
  })

  it('handles null claimant', () => {
    const row = buildClaimCsvRow(makeClaim({ claimant: null }))
    expect(row['Employee Name']).toBe('')
    expect(row['Employee Email']).toBe('')
    expect(row.Department).toBe('')
  })

  it('handles null category', () => {
    const row = buildClaimCsvRow(makeClaim({ categories: null }))
    expect(row.Category).toBe('')
  })

  it('handles null approving_manager', () => {
    const row = buildClaimCsvRow(makeClaim({ approving_manager: null }))
    expect(row['Approver Name']).toBe('')
  })

  it('handles null approved_at', () => {
    const row = buildClaimCsvRow(makeClaim({ approved_at: null }))
    expect(row['Approval Date']).toBe('')
  })

  it('handles null description', () => {
    const row = buildClaimCsvRow(makeClaim({ description: null }))
    expect(row.Description).toBe('')
  })

  it('truncates approved_at to date only', () => {
    const row = buildClaimCsvRow(makeClaim({ approved_at: '2024-12-25T23:59:59Z' }))
    expect(row['Approval Date']).toBe('2024-12-25')
  })
})

describe('generateClaimsCSV', () => {
  it('generates header row for empty array', () => {
    const csv = generateClaimsCSV([])
    expect(csv).toBe('')
  })

  it('generates CSV with a single row', () => {
    const row = buildClaimCsvRow(makeClaim())
    const csv = generateClaimsCSV([row])

    expect(csv).toContain('Employee Name')
    expect(csv).toContain('Amount (HKD)')
    expect(csv).toContain('Alice Wong')
    expect(csv).toContain('1234.50')
  })

  it('properly escapes commas in fields', () => {
    const row = buildClaimCsvRow(makeClaim({ description: 'Food, drinks, and more' }))
    const csv = generateClaimsCSV([row])

    // papaparse wraps fields containing commas in quotes
    expect(csv).toContain('"Food, drinks, and more"')
  })

  it('neutralizes formula-injection payloads in user-controlled fields', () => {
    // A claim description / name that a spreadsheet would execute as a formula.
    const row = buildClaimCsvRow(
      makeClaim({
        description: '=HYPERLINK("http://evil.test","x")',
        claimant: { name: '+CMD|calc', email: '@evil', department: { name: '-2+3' } },
      })
    )
    const csv = generateClaimsCSV([row])

    // Each dangerous leading char must be prefixed with a single quote so
    // Excel/Sheets treat the cell as text, not a formula.
    expect(csv).toContain("'=HYPERLINK")
    expect(csv).toContain("'+CMD|calc")
    expect(csv).toContain("'@evil")
    expect(csv).toContain("'-2+3")
  })

  it('leaves safe values untouched', () => {
    const row = buildClaimCsvRow(makeClaim({ description: 'Business lunch' }))
    const csv = generateClaimsCSV([row])
    expect(csv).toContain('Business lunch')
    expect(csv).not.toContain("'Business lunch")
  })
})