import Papa from 'papaparse'

export interface ClaimCsvRow {
  'Employee Name': string
  'Employee Email': string
  Department: string
  Category: string
  'Amount (HKD)': string
  'Expense Date': string
  Description: string
  'Claim ID': string
  'Approval Date': string
  'Approver Name': string
  Status: string
}

/**
 * Neutralize CSV formula injection (CWE-1236). A cell beginning with `= + - @`
 * or a tab/CR is interpreted as a formula by Excel/Sheets, so an attacker-
 * supplied claim description or name like `=HYPERLINK(...)` would execute when
 * the finance team opens the export. Prefixing such cells with a single quote
 * forces the spreadsheet to treat the value as text. Safe values are unchanged.
 */
export function neutralizeCsvCell(value: string): string {
  return /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
}

export function generateClaimsCSV(rows: ClaimCsvRow[]): string {
  const safeRows = rows.map((row) =>
    Object.fromEntries(
      Object.entries(row).map(([key, value]) => [
        key,
        typeof value === 'string' ? neutralizeCsvCell(value) : value,
      ])
    )
  )
  return Papa.unparse(safeRows)
}

export function buildClaimCsvRow(claim: {
  id: string
  amount: number | string
  expense_date: string
  description: string | null
  status: string
  approved_at: string | null
  claimant: { name: string; email?: string; department?: { name: string } } | null
  categories: { name: string } | null
  approving_manager: { name: string } | null
}): ClaimCsvRow {
  const claimant = claim.claimant as { name: string; email?: string; department?: { name: string } } | null
  const category = claim.categories as { name: string } | null
  const manager = claim.approving_manager as { name: string } | null

  return {
    'Employee Name': claimant?.name ?? '',
    'Employee Email': claimant?.email ?? '',
    Department: claimant?.department?.name ?? '',
    Category: category?.name ?? '',
    'Amount (HKD)': Number(claim.amount).toFixed(2),
    'Expense Date': claim.expense_date,
    Description: claim.description ?? '',
    'Claim ID': claim.id,
    'Approval Date': claim.approved_at ? claim.approved_at.slice(0, 10) : '',
    'Approver Name': manager?.name ?? '',
    Status: claim.status,
  }
}
