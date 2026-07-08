// src/components/charts/BarChart.tsx
// Horizontal bar chart for category breakdown - REFACTORED with vibrant mode

import { useTheme } from '../../context/ThemeContext';
import { categoryColors, statusColors, borderColors } from '../../constants/colors';
import { getVibrantColor } from '../../utils/d3-helpers';
import {
  BarChart as RechartsBar,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts';

interface BarChartData {
  category: string;
  value: number;
  color?: string;
}

interface BarChartProps {
  data: BarChartData[];
  height?: number;
  horizontal?: boolean;
  onClick?: (category: string) => void;
}

const BarChart = ({ data, height = 300, horizontal = true, onClick }: BarChartProps) => {
  const { isDark, isVibrantMode } = useTheme();

  // Default color palette from constants
  const defaultColors = [
    categoryColors.technical,
    categoryColors.coaching,
    categoryColors.strategic,
    categoryColors.delivery,
    categoryColors.leadership,
    categoryColors.technical // Repeat if needed
  ];

  const CustomTooltip = ({ active, payload }: any) => {
    if (!active || !payload || !payload[0]) return null;

    return (
      <div 
        className={`p-3 rounded-lg border shadow-lg`}
        style={{
          backgroundColor: isDark ? '#1e293b' : '#ffffff',
          borderColor: isDark ? '#475569' : '#cbd5e1'
        }}
      >
        <p className={`font-semibold ${
          isDark ? 'text-slate-100' : 'text-slate-900'
        }`}>
          {payload[0].payload.category}
        </p>
        <p className={`text-sm mt-1 ${
          isDark ? 'text-slate-300' : 'text-slate-700'
        }`}>
          Count: <span className="font-bold">{payload[0].value}</span>
        </p>
      </div>
    );
  };

  const handleClick = (data: any) => {
    if (onClick && data?.category) {
      onClick(data.category);
    }
  };

  if (horizontal) {
    return (
      <ResponsiveContainer width="100%" height={height}>
        <RechartsBar 
          data={data} 
          layout="vertical"
          margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
        >
          <CartesianGrid 
            strokeDasharray="3 3" 
            stroke={isDark ? '#334155' : '#e2e8f0'}
            horizontal={true}
            vertical={false}
          />
          <XAxis 
            type="number"
            stroke={isDark ? '#64748b' : '#94a3b8'}
            tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }}
          />
          <YAxis 
            type="category"
            dataKey="category"
            stroke={isDark ? '#64748b' : '#94a3b8'}
            tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }}
            width={100}
          />
          <Tooltip 
            content={<CustomTooltip />} 
            cursor={{ fill: isDark ? '#1e293b80' : '#f1f5f980' }} 
          />
          <Bar 
            dataKey="value" 
            radius={[0, 8, 8, 0]}
            animationBegin={0}
            animationDuration={800}
            animationEasing="ease-out"
            onClick={handleClick}
            cursor={onClick ? 'pointer' : 'default'}
          >
            {data.map((entry, index) => {
              const baseColor = entry.color || defaultColors[index % defaultColors.length];
              const vibrantColor = getVibrantColor(baseColor, isVibrantMode);
              
              return (
                <Cell 
                  key={`cell-${index}`}
                  fill={vibrantColor}
                />
              );
            })}
          </Bar>
        </RechartsBar>
      </ResponsiveContainer>
    );
  }

  // Vertical bar chart
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsBar 
        data={data}
        margin={{ top: 5, right: 30, left: 20, bottom: 5 }}
      >
        <CartesianGrid 
          strokeDasharray="3 3" 
          stroke={isDark ? '#334155' : '#e2e8f0'}
        />
        <XAxis 
          dataKey="category"
          stroke={isDark ? '#64748b' : '#94a3b8'}
          tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }}
        />
        <YAxis 
          stroke={isDark ? '#64748b' : '#94a3b8'}
          tick={{ fill: isDark ? '#94a3b8' : '#64748b', fontSize: 12 }}
        />
        <Tooltip 
          content={<CustomTooltip />} 
          cursor={{ fill: isDark ? '#1e293b80' : '#f1f5f980' }} 
        />
        <Bar 
          dataKey="value"
          radius={[8, 8, 0, 0]}
          animationBegin={0}
          animationDuration={800}
          animationEasing="ease-out"
          onClick={handleClick}
          cursor={onClick ? 'pointer' : 'default'}
        >
          {data.map((entry, index) => {
            const baseColor = entry.color || defaultColors[index % defaultColors.length];
            const vibrantColor = getVibrantColor(baseColor, isVibrantMode);
            
            return (
              <Cell 
                key={`cell-${index}`}
                fill={vibrantColor}
              />
            );
          })}
        </Bar>
      </RechartsBar>
    </ResponsiveContainer>
  );
};

export default BarChart;
