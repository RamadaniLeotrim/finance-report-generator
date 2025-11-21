import type { Transaction } from '../types';

export interface Member {
    name: string;
    isCompany: boolean;
    totalPaid: number;
    lastPaymentDate: Date;
    transactionCount: number;
    transactions: { date: Date; amount: number; text: string }[];
}

const COMPANY_KEYWORDS = [
    'gmbh', 'ag', 'sa', 'ltd', 'inc', 'firma', 'automobile', 'carrosserie',
    'garage', 'bau', 'immobilien', 'restaurant', 'cafe', 'bar', 'shop', 'store',
    'pneucenter'
];


const SPLIT_KEYWORDS = [
    'edhe', 'und', 'and', '&', ',', '+', ' et '
];

const isCompany = (name: string): boolean => {
    const lowerName = name.toLowerCase();
    return COMPANY_KEYWORDS.some(keyword => {
        // Escape special characters if any (though our keywords are simple)
        const escapedKeyword = keyword.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        // Match whole word only
        const regex = new RegExp(`\\b${escapedKeyword}\\b`, 'i');
        return regex.test(lowerName);
    });
};

const cleanName = (name: string): string => {
    let cleaned = name;
    // Remove amounts like "CHF 180.00"
    cleaned = cleaned.replace(/CHF\s*[\d']+(\.\d{2})?/gi, '');
    // Remove numbers (often used for months like "3 muj")
    cleaned = cleaned.replace(/\d+\s*(muj|muaj|monate|months?)/gi, '');

    return cleaned.trim();
};

export const extractMemberNames = (tx: Transaction): string[] => {
    if (tx.amount <= 0) return [];

    let names: string[] = [];
    const fullText = (tx.text + ' ' + (tx.details || '')).toLowerCase();

    // Check for "Bezahlt für" or "Bezahlt fuer" or "Bezahlt fur"
    const paidForMatch = fullText.match(/bezahlt\s+(f[uü]r|per)(.+)/i);

    if (paidForMatch) {
        let content = paidForMatch[2];

        // Handle "PER ... EDHE ..." pattern (Albanian: For ... And ...)
        // Sometimes it says "Bezahlt für: [Payer] PER [Beneficiaries]"
        const perIndex = content.indexOf(' per ');
        if (perIndex !== -1) {
            content = content.substring(perIndex + 5);
        }

        // Split by delimiters
        let parts = [content];
        SPLIT_KEYWORDS.forEach(delimiter => {
            const newParts: string[] = [];
            parts.forEach(part => {
                newParts.push(...part.split(delimiter));
            });
            parts = newParts;
        });

        names = parts.map(cleanName).filter(n => n.length > 2);
    } else {
        // Fallback to main text if it starts with Gutschrift
        if (tx.text.toLowerCase().startsWith('gutschrift')) {
            let name = tx.text.substring
                ? tx.text.substring(10).trim() // Remove "Gutschrift "
                : tx.text;

            // Remove address parts if they leaked into text (unlikely in main text but possible)
            names = [cleanName(name)];
        }
    }

    // Capitalize names
    return names.map(name => {
        return name.split(' ')
            .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
            .join(' ');
    });
};

export const processMembers = (transactions: Transaction[]): Member[] => {
    const membersMap = new Map<string, Member>();

    transactions.forEach(tx => {
        if (tx.amount <= 0) return;

        const names = extractMemberNames(tx);

        // If multiple names, split the amount?
        // Usually one payment covers multiple people, so we attribute the full amount to the "Group" or split it?
        // The user asked to "filter these out".
        // If one transaction is for multiple people (e.g. 180 CHF for 3 people), usually it's 60 each.
        // But simpler is to just list them.
        // Let's split the amount evenly for now to avoid double counting total income.

        const amountPerPerson = names.length > 0 ? tx.amount / names.length : tx.amount;

        names.forEach(name => {
            if (!membersMap.has(name)) {
                membersMap.set(name, {
                    name,
                    isCompany: isCompany(name),
                    totalPaid: 0,
                    lastPaymentDate: tx.date,
                    transactionCount: 0,
                    transactions: []
                });
            }

            const member = membersMap.get(name)!;
            member.totalPaid += amountPerPerson;
            member.transactionCount += 1;
            if (tx.date > member.lastPaymentDate) {
                member.lastPaymentDate = tx.date;
            }
            member.transactions.push({
                date: tx.date,
                amount: amountPerPerson,
                text: tx.text
            });
        });
    });

    // Sort members by total paid
    const members = Array.from(membersMap.values()).sort((a, b) => b.totalPaid - a.totalPaid);

    // Sort transactions for each member by date desc
    members.forEach(m => {
        m.transactions.sort((a, b) => b.date.getTime() - a.date.getTime());
    });

    return members;
};
