import type { Transaction, CategoryRule } from '../types';

const STORAGE_KEY = 'finance_report_data';

interface SavedData {
    transactions: Transaction[];
    rules: CategoryRule[];
    lastUpdated: string;
}

export const saveData = (transactions: Transaction[], rules: CategoryRule[]) => {
    try {
        const data: SavedData = {
            transactions,
            rules,
            lastUpdated: new Date().toISOString()
        };
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch (e) {
        console.error('Failed to save data', e);
    }
};

export const loadData = (): { transactions: Transaction[], rules: CategoryRule[] } | null => {
    const json = localStorage.getItem(STORAGE_KEY);
    if (!json) return null;

    try {
        const data: SavedData = JSON.parse(json);
        // Revive dates
        const transactions = data.transactions.map(tx => ({
            ...tx,
            date: new Date(tx.date),
            valutaDate: new Date(tx.valutaDate)
        }));
        return { transactions, rules: data.rules };
    } catch (e) {
        console.error('Failed to load data', e);
        return null;
    }
};

export const clearData = () => {
    localStorage.removeItem(STORAGE_KEY);
};
