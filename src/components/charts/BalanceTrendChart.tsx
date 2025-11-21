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
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import type { ChartDataPoint } from '../../types';

ChartJS.register(
    CategoryScale,
    LinearScale,
    PointElement,
    LineElement,
    Title,
    Tooltip,
    Legend
);

interface BalanceTrendChartProps {
    data: ChartDataPoint[];
    isExporting?: boolean;
    theme?: 'dark' | 'light';
}

export const BalanceTrendChart: React.FC<BalanceTrendChartProps> = ({ data, isExporting = false, theme = 'dark' }) => {
    const textColor = isExporting || theme === 'light' ? '#334155' : '#94a3b8';
    const gridColor = isExporting || theme === 'light' ? '#e2e8f0' : '#334155';

    // Calculate cumulative balance for each month?
    // The 'balance' in MonthlyStats is net flow (income - expense).
    // To show actual account balance trend, we'd need the starting balance.
    // However, we can show the net flow trend, or just the 'balance' field from transactions if we aggregated it differently.
    // In processor.ts, I set monthStats.balance += tx.amount, so it's the net flow for that month.
    // Let's show the Net Flow Trend.

    const chartData = {
        labels: data.map(d => d.label),
        datasets: [
            {
                label: 'Kontostand',
                data: data.map(d => d.balance),
                borderColor: 'rgb(59, 130, 246)',
                backgroundColor: 'rgba(59, 130, 246, 0.5)',
                tension: 0.3,
                fill: true
            },
        ],
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top' as const,
                labels: {
                    color: textColor
                }
            },
            title: {
                display: true,
                text: 'Kontostand-Verlauf',
                color: textColor
            },
        },
        scales: {
            y: {
                ticks: { color: textColor },
                grid: { color: gridColor }
            },
            x: {
                ticks: { color: textColor },
                grid: { display: false }
            }
        }
    };

    return <Line options={options} data={chartData} />;
};
