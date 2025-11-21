import React from 'react';

interface KPICardProps {
    title: string;
    value: number;
    format?: 'currency' | 'number';
    trend?: number; // Percentage change
    color?: string;
}

export const KPICard: React.FC<KPICardProps> = ({
    title,
    value,
    format = 'currency',
    color = 'var(--color-text-primary)'
}) => {
    const formattedValue = format === 'currency'
        ? new Intl.NumberFormat('de-CH', { style: 'currency', currency: 'CHF' }).format(value)
        : value.toLocaleString();

    return (
        <div className="card">
            <h3 style={{
                fontSize: 'var(--font-size-sm)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color: 'var(--color-text-secondary)',
                marginBottom: 'var(--spacing-xs)'
            }}>
                {title}
            </h3>
            <div style={{
                fontSize: 'var(--font-size-2xl)',
                fontWeight: 'bold',
                color: color
            }}>
                {formattedValue}
            </div>
        </div>
    );
};
