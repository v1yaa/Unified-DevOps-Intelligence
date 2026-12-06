import React from 'react';
import {
  Chart as ChartJS,
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Radar } from 'react-chartjs-2';

ChartJS.register(
  RadialLinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

export default function RadarChart({
  labels = [],
  datasets = [],
  height = 300,
  showLegend = true,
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
      tooltip: {
        backgroundColor: '#161b22',
        titleColor: '#c9d1d9',
        bodyColor: '#8b949e',
        borderColor: '#30363d',
        borderWidth: 1,
        padding: 8,
      },
    },
    scales: {
      r: {
        angleLines: { color: 'rgba(48, 54, 61, 0.4)' },
        grid: { color: 'rgba(48, 54, 61, 0.4)' },
        pointLabels: {
          color: '#c9d1d9',
          font: { size: 11, weight: '500' },
        },
        ticks: {
          backdropColor: 'transparent',
          color: '#8b949e',
          font: { size: 9 },
        },
        suggestedMin: 0,
        suggestedMax: 10,
      },
    },
  };

  const chartData = {
    labels,
    datasets: datasets.map((ds, index) => {
      const colors = [
        { border: '#58a6ff', bg: 'rgba(88, 166, 255, 0.2)' },
        { border: '#3fb950', bg: 'rgba(63, 185, 80, 0.2)' },
        { border: '#f0883e', bg: 'rgba(240, 136, 62, 0.2)' },
        { border: '#bc8cff', bg: 'rgba(188, 140, 255, 0.2)' },
      ];
      const c = colors[index % colors.length];
      return {
        borderColor: c.border,
        backgroundColor: c.bg,
        borderWidth: 2,
        pointBackgroundColor: c.border,
        pointBorderColor: '#fff',
        pointHoverBackgroundColor: '#fff',
        pointHoverBorderColor: c.border,
        ...ds,
      };
    }),
  };

  return (
    <div style={{ height: `${height}px`, width: '100%', position: 'relative' }}>
      <Radar data={chartData} options={options} />
    </div>
  );
}
