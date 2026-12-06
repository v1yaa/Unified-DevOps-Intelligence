import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from 'chart.js';
import { Line } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

export default function LineChart({
  labels = [],
  datasets = [],
  title = '',
  height = 250,
  showLegend = true,
  yMin,
  yMax,
}) {
  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: showLegend,
        position: 'top',
        labels: {
          color: '#8b949e',
          font: { size: 11 },
          boxWidth: 12,
        },
      },
      title: {
        display: Boolean(title),
        text: title,
        color: '#c9d1d9',
        font: { size: 13, weight: '600' },
      },
      tooltip: {
        backgroundColor: '#161b22',
        titleColor: '#c9d1d9',
        bodyColor: '#8b949e',
        borderColor: '#30363d',
        borderWidth: 1,
        padding: 10,
        boxPadding: 4,
      },
    },
    scales: {
      x: {
        grid: { color: 'rgba(48, 54, 61, 0.4)' },
        ticks: { color: '#8b949e', font: { size: 10 } },
      },
      y: {
        min: yMin,
        max: yMax,
        grid: { color: 'rgba(48, 54, 61, 0.4)' },
        ticks: { color: '#8b949e', font: { size: 10 } },
      },
    },
  };

  const chartData = {
    labels,
    datasets: datasets.map((ds) => ({
      tension: 0.35,
      borderWidth: 2,
      pointRadius: 2,
      pointHoverRadius: 5,
      fill: true,
      backgroundColor: 'rgba(88, 166, 255, 0.1)',
      borderColor: '#58a6ff',
      ...ds,
    })),
  };

  return (
    <div style={{ height: `${height}px`, width: '100%', position: 'relative' }}>
      <Line data={chartData} options={options} />
    </div>
  );
}
