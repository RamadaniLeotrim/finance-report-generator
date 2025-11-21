import type { Transaction, FinanceReport, MonthlyStats, CategoryStats, ChartDataPoint, CategoryRule } from '../types';

export const DEFAULT_CATEGORY_RULES: CategoryRule[] = [
    { id: '1', category: 'Lebensmittel', keywords: ['coop', 'migros', 'aldi', 'lidl', 'spar', 'denner', 'volg', 'viva fresh'] },
    { id: '2', category: 'Transport', keywords: ['sbb', 'uber', 'petrol', 'parking', 'tankstelle', 'auto', 'rheintal automobile'] },
    { id: '3', category: 'Wohnen', keywords: ['miete', 'rent', 'electricity', 'internet', 'swisscom', 'sunrise', 'salt'] },
    { id: '4', category: 'Essen & Trinken', keywords: ['restaurant', 'mcdonald', 'burger', 'pizza', 'cafe', 'bar'] },
    { id: '5', category: 'Shopping', keywords: ['amazon', 'zalando', 'clothes', 'media markt', 'digitec', 'galaxus'] },
    { id: '6', category: 'Versicherung', keywords: ['swica', 'axa', 'allianz', 'helvetia', 'css'] },
    { id: '7', category: 'Gesundheit', keywords: ['apotheke', 'doctor', 'hospital', 'arzt'] },
    { id: '8', category: 'Übertrag', keywords: ['gutschrift', 'uebertrag', 'einzahlung'] }
];

const categorizeTransaction = (tx: Transaction, rules: CategoryRule[]): string => {
    if (tx.amount > 0) return 'Einnahmen';

    const text = (tx.text + ' ' + (tx.details || '')).toLowerCase();

    for (const rule of rules) {
        if (rule.keywords.some(k => text.includes(k))) {
            return rule.category;
        }
    }

    return 'Sonstiges';
};

export const processTransactions = (transactions: Transaction[], rules: CategoryRule[] = DEFAULT_CATEGORY_RULES): FinanceReport => {
    let totalIncome = 0;
    let totalExpense = 0;
    const monthlyStatsMap = new Map<string, MonthlyStats>();
    const categoryStatsMap = new Map<string, number>();

    // Sort transactions by date (oldest first)
    const sortedTransactions = [...transactions].sort((a, b) => a.date.getTime() - b.date.getTime());

    sortedTransactions.forEach(tx => {
        // Categorize
        tx.category = categorizeTransaction(tx, rules);

        // Totals
        if (tx.amount > 0) {
            totalIncome += tx.amount;
        } else {
            totalExpense += Math.abs(tx.amount);
        }

        // Monthly Stats
        const monthKey = `${tx.date.getFullYear()}-${String(tx.date.getMonth() + 1).padStart(2, '0')}`;
        if (!monthlyStatsMap.has(monthKey)) {
            monthlyStatsMap.set(monthKey, {
                month: monthKey,
                income: 0,
                expense: 0,
                balance: 0
            });
        }
        const monthStats = monthlyStatsMap.get(monthKey)!;
        if (tx.amount > 0) {
            monthStats.income += tx.amount;
        } else {
            monthStats.expense += Math.abs(tx.amount);
        }
        monthStats.balance += tx.amount;

        // Category Stats (only for expenses)
        if (tx.amount < 0) {
            const category = tx.category || 'Sonstiges';
            const currentAmount = categoryStatsMap.get(category) || 0;
            categoryStatsMap.set(category, currentAmount + Math.abs(tx.amount));
        }
    });

    const monthlyStats = Array.from(monthlyStatsMap.values());

    const categoryStats: CategoryStats[] = Array.from(categoryStatsMap.entries()).map(([category, amount]) => ({
        category,
        amount,
        percentage: totalExpense > 0 ? (amount / totalExpense) * 100 : 0
    })).sort((a, b) => b.amount - a.amount);

    // Current balance is the balance of the last transaction (assuming sorted by date)
    // Or we can use the CSV 'Balance' column from the latest transaction.
    // The CSV seems to have 'Balance' column. Let's use the latest one.
    // Note: The CSV might be in reverse chronological order (newest first).
    // If we sorted by date (oldest first), the last one is the latest.
    const currentBalance = sortedTransactions.length > 0
        ? sortedTransactions[sortedTransactions.length - 1].balance
        : 0;

    return {
        transactions: sortedTransactions,
        totalIncome,
        totalExpense,
        currentBalance,
        monthlyStats,
        categoryStats
    };
};

export const getYearlyStats = (transactions: Transaction[], year: number): ChartDataPoint[] => {
    const months = Array.from({ length: 12 }, (_, i) => {
        const date = new Date(year, i, 1);
        return {
            label: date.toLocaleString('default', { month: 'short' }),
            income: 0,
            expense: 0,
            balance: 0,
            date
        };
    });

    transactions.forEach(tx => {
        if (tx.date.getFullYear() === year) {
            const monthIndex = tx.date.getMonth();
            if (tx.amount > 0) {
                months[monthIndex].income += tx.amount;
            } else {
                months[monthIndex].expense += Math.abs(tx.amount);
            }
            months[monthIndex].balance += tx.amount;
        }
    });

    return months;
};

export const getMonthlyStats = (transactions: Transaction[], year: number, month: number): ChartDataPoint[] => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const days = Array.from({ length: daysInMonth }, (_, i) => {
        const date = new Date(year, month, i + 1);
        return {
            label: `${i + 1}`,
            income: 0,
            expense: 0,
            balance: 0,
            date
        };
    });

    transactions.forEach(tx => {
        if (tx.date.getFullYear() === year && tx.date.getMonth() === month) {
            const dayIndex = tx.date.getDate() - 1;
            if (tx.amount > 0) {
                days[dayIndex].income += tx.amount;
            } else {
                days[dayIndex].expense += Math.abs(tx.amount);
            }
            days[dayIndex].balance += tx.amount;
        }
    });

    return days;
};

export const getDailyStats = (transactions: Transaction[], year: number, month: number, day: number): ChartDataPoint[] => {
    // For daily view, we show individual transactions? Or maybe hourly?
    // Bank transactions usually don't have time, just date.
    // So we can just list them, or maybe group by category?
    // The user asked for "diagrams", so maybe a bar chart of transactions?
    // Let's return individual transactions as data points.

    const dailyTxs = transactions.filter(tx =>
        tx.date.getFullYear() === year &&
        tx.date.getMonth() === month &&
        tx.date.getDate() === day
    );

    return dailyTxs.map(tx => ({
        label: tx.text.substring(0, 15) + (tx.text.length > 15 ? '...' : ''), // Shorten label
        income: tx.amount > 0 ? tx.amount : 0,
        expense: tx.amount < 0 ? Math.abs(tx.amount) : 0,
        balance: tx.amount, // Net flow of this transaction
        date: tx.date
    }));
};

export const getCategoryStats = (transactions: Transaction[]): CategoryStats[] => {
    const categoryStatsMap = new Map<string, number>();
    let totalExpense = 0;

    transactions.forEach(tx => {
        if (tx.amount < 0) {
            const category = tx.category || 'Sonstiges';
            const currentAmount = categoryStatsMap.get(category) || 0;
            categoryStatsMap.set(category, currentAmount + Math.abs(tx.amount));
            totalExpense += Math.abs(tx.amount);
        }
    });

    return Array.from(categoryStatsMap.entries()).map(([category, amount]) => ({
        category,
        amount,
        percentage: totalExpense > 0 ? (amount / totalExpense) * 100 : 0
    })).sort((a, b) => b.amount - a.amount);
};
