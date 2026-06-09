'use client'

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import type { ClaimRow } from '@/app/actions/claims'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

interface SpendingOverTimeProps {
  claims: ClaimRow[]
}

export function SpendingOverTime({ claims }: SpendingOverTimeProps) {
  // Build last 6 months labels
  const months: string[] = []
  const now = new Date()
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1)
    months.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`)
  }

  const totals = months.map((month) =>
    claims
      .filter((c) => c.expense_date.startsWith(month))
      .reduce((sum, c) => sum + Number(c.amount), 0)
  )

  const labels = months.map((m) => {
    const [year, mon] = m.split('-')
    return new Date(Number(year), Number(mon) - 1).toLocaleString('en-HK', { month: 'short', year: '2-digit' })
  })

  return (
    <Line
      data={{
        labels,
        datasets: [
          {
            label: 'Approved Spending (HKD)',
            data: totals,
            borderColor: 'hsl(221, 83%, 53%)',
            backgroundColor: 'hsla(221, 83%, 53%, 0.1)',
            fill: true,
            tension: 0.3,
          },
        ],
      }}
      options={{
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          y: {
            beginAtZero: true,
            ticks: { callback: (v) => `$${Number(v).toLocaleString()}` },
          },
        },
      }}
    />
  )
}
