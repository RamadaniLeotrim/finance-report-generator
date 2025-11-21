import React from 'react';
import {
    Chart as ChartJS,
    ArcElement,
    Tooltip,
    Legend,
} from 'chart.js';
import { Pie } from 'react-chartjs-2';
import type { CategoryStats } from '../../types';

ChartJS.register(ArcElement, Tooltip, Legend);

interface CategoryPieChartProps {
    data: CategoryStats[];
    isExporting?: boolean;
    theme?: 'dark' | 'light';
}

export const CategoryPieChart: React.FC<CategoryPieChartProps> = ({ data, isExporting = false, theme = 'dark' }) => {
    const textColor = isExporting || theme === 'light' ? '#334155' : '#94a3b8';
    const titleColor = isExporting || theme === 'light' ? '#0f172a' : '#f8fafc';
    // Top 8 categories + Others
    const topCategories = data.slice(0, 8);
    const otherCategories = data.slice(8);
    const otherAmount = otherCategories.reduce((sum, cat) => sum + cat.amount, 0);

    const displayData = [...topCategories];
    if (otherAmount > 0) {
        displayData.push({ category: 'Others', amount: otherAmount, percentage: 0 });
    }

    const chartData = {
        labels: displayData.map(d => d.category),
        datasets: [
            {
                data: displayData.map(d => d.amount),
                backgroundColor: [
                    'rgba(255, 99, 132, 0.7)',
                    'rgba(54, 162, 235, 0.7)',
                    'rgba(255, 206, 86, 0.7)',
                    'rgba(75, 192, 192, 0.7)',
                    'rgba(153, 102, 255, 0.7)',
                    'rgba(255, 159, 64, 0.7)',
                    'rgba(199, 199, 199, 0.7)',
                    'rgba(83, 102, 255, 0.7)',
                    'rgba(40, 159, 64, 0.7)',
                ],
                borderColor: [
                    'rgba(255, 99, 132, 1)',
                    'rgba(54, 162, 235, 1)',
                    'rgba(255, 206, 86, 1)',
                    'rgba(75, 192, 192, 1)',
                    'rgba(153, 102, 255, 1)',
                    'rgba(255, 159, 64, 1)',
                    'rgba(199, 199, 199, 1)',
                    'rgba(83, 102, 255, 1)',
                    'rgba(40, 159, 64, 1)',
                ],
                borderWidth: 1,
            },
        ],
    };

    const options = {
        responsive: true,
        plugins: {
            legend: {
                position: 'right' as const,
                labels: {
                    color: textColor
                }
            },
            title: {
                display: true,
                text: 'Ausgaben nach Kategorie',
                color: titleColor
            },
        },
    };

    return <Pie options={options} data={chartData} />;
};
