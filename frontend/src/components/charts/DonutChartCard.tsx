import React from 'react';
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer } from 'recharts';
import { formatCurrency, formatNumber } from '@/utils/formatters';

const DEFAULT_COLORS = ['#4F46E5', '#10B981', '#F59E0B', '#3B82F6', '#EC4899', '#8B5CF6', '#64748B'];

interface DonutChartCardProps {
  title: string;
  subtitle?: string;
  data: Array<{ name: string; value: number }>;
  isCurrency?: boolean;
  height?: number;
}

export const DonutChartCard: React.FC<DonutChartCardProps> = ({
  title,
  subtitle,
  data,
  isCurrency = false,
  height = 260,
}) => {
  const total = data.reduce((acc, curr) => acc + curr.value, 0);

  return (
    <div className="bg-white rounded-2xl p-5 sm:p-6 border border-stone-200 shadow-card flex flex-col justify-between">
      <div className="mb-2">
        <h4 className="text-sm font-semibold text-stone-900 tracking-tight">
          {title}
        </h4>
        {subtitle && (
          <p className="text-xs text-stone-500 mt-0.5">{subtitle}</p>
        )}
      </div>

      <div style={{ width: '100%', height: height - 60 }} className="relative flex items-center justify-center">
        {data.length === 0 || total === 0 ? (
          <div className="text-xs text-stone-400">No data available</div>
        ) : (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Tooltip
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    const item = payload[0];
                    const percent = total > 0 ? ((item.value as number) / total) * 100 : 0;
                    return (
                      <div className="bg-white p-2.5 rounded-xl border border-stone-200 shadow-dropdown text-xs">
                        <p className="font-semibold text-stone-900">{item.name}</p>
                        <p className="text-indigo-600 font-bold mt-1">
                          {isCurrency
                            ? formatCurrency(item.value as number)
                            : formatNumber(item.value as number)}{' '}
                          <span className="text-stone-400 font-normal">
                            ({percent.toFixed(1)}%)
                          </span>
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={50}
                outerRadius={75}
                paddingAngle={3}
                dataKey="value"
              >
                {data.map((_, index) => (
                  <Cell
                    key={`cell-${index}`}
                    fill={DEFAULT_COLORS[index % DEFAULT_COLORS.length]}
                  />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Legend list */}
      <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 pt-3 border-t border-stone-100 text-[11px] text-stone-600">
        {data.slice(0, 5).map((item, idx) => (
          <div key={item.name} className="flex items-center gap-1.5">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: DEFAULT_COLORS[idx % DEFAULT_COLORS.length] }}
            />
            <span className="truncate max-w-[100px]">{item.name}</span>
          </div>
        ))}
      </div>
    </div>
  );
};
