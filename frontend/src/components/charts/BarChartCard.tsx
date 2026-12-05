import React from 'react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { formatCurrency, formatNumber } from '@/utils/formatters';

interface BarChartCardProps {
  title: string;
  subtitle?: string;
  data: Array<{ label: string; value: number }>;
  isCurrency?: boolean;
  color?: string;
  height?: number;
}

export const BarChartCard: React.FC<BarChartCardProps> = ({
  title,
  subtitle,
  data,
  isCurrency = false,
  color = '#6366F1',
  height = 260,
}) => {
  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200 shadow-card">
      <div className="mb-4">
        <h4 className="text-sm font-semibold text-stone-900 tracking-tight">
          {title}
        </h4>
        {subtitle && (
          <p className="text-xs text-stone-500 mt-0.5">{subtitle}</p>
        )}
      </div>

      <div style={{ width: '100%', height }}>
        {data.length === 0 ? (
          <div className="h-full flex items-center justify-center text-xs text-stone-400">
            No data available
          </div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 10, right: 10, left: -20, bottom: 0 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#F0EFED"
              />
              <XAxis
                dataKey="label"
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: '#78716C' }}
                dy={6}
              />
              <YAxis
                tickLine={false}
                axisLine={false}
                tick={{ fontSize: 11, fill: '#78716C' }}
                tickFormatter={(val) =>
                  isCurrency ? `₹${val >= 1000 ? `${(val / 1000).toFixed(0)}k` : val}` : `${val}`
                }
              />
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0];
                    return (
                      <div className="bg-white p-2.5 rounded-xl border border-stone-200 shadow-dropdown text-xs">
                        <p className="font-semibold text-stone-900">{item.payload.label}</p>
                        <p className="text-indigo-600 font-bold mt-1">
                          {isCurrency
                            ? formatCurrency(item.value as number)
                            : formatNumber(item.value as number)}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Bar dataKey="value" fill={color} radius={[6, 6, 0, 0]} maxBarSize={38} />
            </BarChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
};
