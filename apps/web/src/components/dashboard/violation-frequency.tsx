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

interface ViolationFrequencyProps {
  data: { rule_name: string; count: number }[]
}

export function ViolationFrequency({ data }: ViolationFrequencyProps) {
  if (data.length === 0) {
    return (
      <p className="text-sm text-muted-foreground text-center py-8">
        No policy violations recorded.
      </p>
    )
  }

  return (
    <Bar
      data={{
        labels: data.map((d) => d.rule_name),
        datasets: [
          {
            label: 'Violations',
            data: data.map((d) => d.count),
            backgroundColor: 'hsl(0, 84%, 60%)',
            borderRadius: 4,
          },
        ],
      }}
      options={{
        indexAxis: 'y',
        responsive: true,
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, ticks: { stepSize: 1 } },
        },
      }}
    />
  )
}
