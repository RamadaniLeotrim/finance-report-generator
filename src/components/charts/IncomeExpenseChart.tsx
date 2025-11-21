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
import type { ChartDataPoint } from '../../types';

ChartJS.register(
    CategoryScale,
    LinearScale,
    BarElement,
    Title,
    Tooltip,
    Legend
);

interface IncomeExpenseChartProps {
    data: ChartDataPoint[];
    isExporting?: boolean;
    theme?: 'dark' | 'light';
}

export const IncomeExpenseChart: React.FC<IncomeExpenseChartProps> = ({ data, isExporting = false, theme = 'dark' }) => {
    const textColor = isExporting || theme === 'light' ? '#334155' : '#94a3b8';
    const gridColor = isExporting || theme === 'light' ? '#e2e8f0' : '#334155';

    const chartData = {
        labels: data.map(d => d.label),
        datasets: [
            {
                label: 'Einnahmen',
                data: data.map(d => d.income),
                backgroundColor: 'rgba(34, 197, 94, 0.5)',
                borderColor: 'rgb(34, 197, 94)',
                borderWidth: 1,
            },
            {
                label: 'Ausgaben',
                data: data.map(d => d.expense),
                backgroundColor: 'rgba(239, 68, 68, 0.5)',
                borderColor: 'rgb(239, 68, 68)',
                borderWidth: 1,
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
                text: 'Einnahmen vs Ausgaben',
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

    return <Bar options={options} data={chartData} />;
};
