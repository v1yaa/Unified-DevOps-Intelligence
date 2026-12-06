import React from 'react';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar } from 'react-chartjs-2';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

export default function BarChart({
  labels = [],
  datasets = [],
  title = '',
  height = 250,
  horizontal = false,
  showLegend = true,
}) {
  const options = {
    indexAxis: horizontal ? 'y' : 'x',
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
      },
    },
    scales: {
      x: {
        grid: { color: 'rgba(48, 54, 61, 0.4)' },
        ticks: { color: '#8b949e', font: { size: 10 } },
      },
      y: {
        grid: { color: 'rgba(48, 54, 61, 0.4)' },
        ticks: { color: '#8b949e', font: { size: 10 } },
      },
    },
  };

  const chartData = {
    labels,
    datasets: datasets.map((ds) => ({
      borderRadius: 4,
      backgroundColor: '#58a6ff',
      ...ds,
    })),
  };

  return (
    <div style={{ height: `${height}px`, width: '100%', position: 'relative' }}>
      <Bar data={chartData} options={options} />
    </div>
  );
}
