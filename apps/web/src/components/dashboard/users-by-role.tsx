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

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend)

const PALETTE = [
  'hsl(262, 83%, 58%)',
  'hsl(221, 83%, 53%)',
  'hsl(142, 71%, 45%)',
  'hsl(38, 92%, 50%)',
  'hsl(0, 70%, 55%)',
  'hsl(184, 70%, 45%)',
]

interface UsersByRoleProps {
  data: { role: string; count: number }[]
}

export function UsersByRole({ data }: UsersByRoleProps) {
  if (data.length === 0) {
    return <p className="text-sm text-muted-foreground text-center py-8">No users yet.</p>
  }

  return (
    <div className="space-y-2">
      <p className="text-xs text-[#ADB5BD]">
        Users per role — users with multiple roles are counted in each.
      </p>
      <Bar
        data={{
          labels: data.map((d) => d.role),
          datasets: [
            {
              label: 'Users',
              data: data.map((d) => d.count),
              backgroundColor: data.map((_, i) => PALETTE[i % PALETTE.length]),
              borderRadius: 4,
            },
          ],
        }}
        options={{
          responsive: true,
          plugins: { legend: { display: false } },
          scales: {
            y: { beginAtZero: true, ticks: { stepSize: 1 } },
          },
        }}
      />
    </div>
  )
}
