'use client'

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Tooltip,
  Legend,
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import type { ClaimRow } from '@/app/actions/claims'

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const COLORS = [
  'hsl(221, 83%, 53%)',
  'hsl(262, 83%, 58%)',
  'hsl(142, 71%, 45%)',
  'hsl(38, 92%, 50%)',
  'hsl(0, 84%, 60%)',
  'hsl(199, 89%, 48%)',
]

interface SpendingByEmployeeProps {
  claims: ClaimRow[]
}

export function SpendingByEmployee({ claims }: SpendingByEmployeeProps) {
  const totals: Record<string, number> = {}
  for (const c of claims) {
    const name = (c.claimant as { name: string } | null)?.name ?? 'Unknown'
    totals[name] = (totals[name] ?? 0) + Number(c.amount)
  }

  const sorted = Object.entries(totals).sort((a, b) => b[1] - a[1])
  const labels = sorted.map(([name]) => name)
  const data = sorted.map(([, amt]) => amt)

  if (labels.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-8">No approved claims yet.</p>
  }

  return (
    <Bar
      data={{
        labels,
        datasets: [
          {
            label: 'Approved Spending (HKD)',
            data,
            backgroundColor: labels.map((_, i) => COLORS[i % COLORS.length]),
            borderRadius: 4,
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
