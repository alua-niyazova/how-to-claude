'use client'

import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import type { ActiveUserEntry } from '@/app/actions/observability'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler)

interface ActiveUsersChartProps {
  activeUsers: ActiveUserEntry[]
}

export function ActiveUsersChart({ activeUsers }: ActiveUsersChartProps) {
  const labels = activeUsers.map((e) => {
    const d = new Date(e.date)
    return d.toLocaleDateString('en-HK', { month: 'short', day: 'numeric' })
  })

  const data = activeUsers.map((e) => e.unique_users)

  return (
    <div className="rounded-[14px] bg-card-soft p-5 shadow-soft">
      <div className="mb-1 text-[13px] font-bold text-text-1">Daily Active Users (7d)</div>
      <div className="mb-4 text-[12px] text-text-3">Unique users per day</div>

      {activeUsers.length === 0 ? (
        <div className="py-6 text-center text-[13px] text-text-3">No activity data available.</div>
      ) : (
        <Line
          data={{
            labels,
            datasets: [
              {
                label: 'Active Users',
                data,
                borderColor: 'hsl(280, 60%, 45%)',
                backgroundColor: 'hsla(280, 60%, 45%, 0.1)',
                fill: true,
                tension: 0.3,
                pointRadius: 4,
                pointBackgroundColor: 'hsl(280, 60%, 45%)',
              },
            ],
          }}
          options={{
            responsive: true,
            plugins: { legend: { display: false } },
            scales: {
              y: {
                beginAtZero: true,
                ticks: { stepSize: 1 },
              },
            },
          }}
        />
      )}
    </div>
  )
}
