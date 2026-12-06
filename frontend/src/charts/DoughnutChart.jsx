import React from 'react';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, Tooltip, Legend);

export default function DoughnutChart({
  labels = [],
  data = [],
  colors = [],
  title = '',
  height = 200,
  cutout = '70%',
  centerText = '',
  centerSubtext = '',
  showLegend = true,
}) {
  const defaultColors = [
    '#58a6ff',
    '#3fb950',
    '#f0883e',
    '#d29922',
    '#bc8cff',
    '#f85149',
    '#8b949e',
  ];

  const chartData = {
    labels,
    datasets: [
      {
        data,
        backgroundColor: colors.length > 0 ? colors : defaultColors.slice(0, data.length),
        borderColor: '#1c2128',
        borderWidth: 2,
        hoverOffset: 4,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: cutout,
    plugins: {
      legend: {
        display: showLegend,
        position: 'bottom',
        labels: {
          color: '#8b949e',
          font: { size: 11 },
          boxWidth: 10,
          padding: 12,
        },
      },
      tooltip: {
        backgroundColor: '#161b22',
        titleColor: '#c9d1d9',
        bodyColor: '#8b949e',
        borderColor: '#30363d',
        borderWidth: 1,
        padding: 8,
      },
    },
  };

  return (
    <div style={{ height: `${height}px`, width: '100%', position: 'relative' }}>
      <Doughnut data={chartData} options={options} />
      {centerText && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -65%)',
            textAlign: 'center',
            pointerEvents: 'none',
          }}
        >
          <div style={{ fontSize: '20px', fontWeight: 700, color: 'var(--text-primary)' }}>
            {centerText}
          </div>
          {centerSubtext && (
            <div style={{ fontSize: '11px', color: 'var(--text-secondary)' }}>
              {centerSubtext}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
