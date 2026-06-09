'use client'

import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js'
import { Doughnut } from 'react-chartjs-2'
import type { ClaimRow } from '@/app/actions/claims'

ChartJS.register(ArcElement, Tooltip, Legend)

const COLORS = [
  'hsl(221, 83%, 53%)',
  'hsl(262, 83%, 58%)',
  'hsl(142, 71%, 45%)',
  'hsl(38, 92%, 50%)',
  'hsl(0, 84%, 60%)',
  'hsl(199, 89%, 48%)',
]

interface SpendingByCategoryProps {
  claims: ClaimRow[]
}

export function SpendingByCategory({ claims }: SpendingByCategoryProps) {
  const totals: Record<string, number> = {}
  for (const c of claims) {
    const name = (c.categories as { name: string } | null)?.name ?? 'Other'
    totals[name] = (totals[name] ?? 0) + Number(c.amount)
  }

  const entries = Object.entries(totals).sort((a, b) => b[1] - a[1])
  const labels = entries.map(([name]) => name)
  const data = entries.map(([, amt]) => amt)

  if (labels.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-8">No approved claims yet.</p>
  }

  return (
    <Doughnut
      data={{
        labels,
        datasets: [
          {
            data,
            backgroundColor: labels.map((_, i) => COLORS[i % COLORS.length]),
            borderWidth: 2,
          },
        ],
      }}
      options={{
        responsive: true,
        plugins: {
          legend: { position: 'bottom', labels: { boxWidth: 12 } },
          tooltip: {
            callbacks: {
              label: (ctx) => ` HKD ${Number(ctx.raw).toLocaleString('en-HK', { minimumFractionDigits: 2 })}`,
            },
          },
        },
      }}
    />
  )
}
