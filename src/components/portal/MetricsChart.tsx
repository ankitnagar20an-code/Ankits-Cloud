'use client'

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from 'recharts'
import type { MetricsPoint } from '@/lib/validations/client'

interface MetricsChartProps {
  data: MetricsPoint[]
}

const COLORS = {
  leads: '#FCA311',
  qualified: '#FDB94D',
  pipeline: '#9B9790',
  closed: '#FFFFFF',
}

export function MetricsChart({ data }: MetricsChartProps) {
  return (
    <div>
      <h2 className="text-sm font-semibold text-white mb-6">Pipeline Activity (weekly)</h2>
      <ResponsiveContainer width="100%" height={320}>
        <LineChart data={data} margin={{ top: 5, right: 20, left: -10, bottom: 5 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#292827" />
          <XAxis
            dataKey="date"
            tick={{ fill: '#9B9790', fontSize: 11 }}
            axisLine={{ stroke: '#292827' }}
            tickLine={false}
          />
          <YAxis
            tick={{ fill: '#9B9790', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#292827',
              border: 'none',
              borderRadius: '4px',
              color: '#FFFFFF',
              fontSize: '12px',
            }}
            labelStyle={{ color: '#FCA311', fontWeight: 600, marginBottom: 4 }}
          />
          <Legend
            wrapperStyle={{ fontSize: 12, paddingTop: 16 }}
            formatter={(value) => <span style={{ color: '#9B9790' }}>{value}</span>}
          />
          <Line type="monotone" dataKey="leads" stroke={COLORS.leads} strokeWidth={2} dot={{ r: 4, fill: COLORS.leads }} name="Leads" />
          <Line type="monotone" dataKey="qualified" stroke={COLORS.qualified} strokeWidth={2} dot={{ r: 4, fill: COLORS.qualified }} name="Qualified" />
          <Line type="monotone" dataKey="pipeline" stroke={COLORS.pipeline} strokeWidth={2} dot={{ r: 4, fill: COLORS.pipeline }} name="In Pipeline" />
          <Line type="monotone" dataKey="closed" stroke={COLORS.closed} strokeWidth={2} dot={{ r: 4, fill: COLORS.closed }} name="Closed" />
        </LineChart>
      </ResponsiveContainer>
    </div>
  )
}
