import Papa from 'papaparse';
import type { Transaction } from '../types';



export const parseCSV = (file: File): Promise<Transaction[]> => {
    return new Promise((resolve, reject) => {
        Papa.parse(file, {
            header: true,
            delimiter: ';',
            skipEmptyLines: true,
            complete: (results) => {
                const rawData = results.data as any[]; // Type assertion because rows vary
                const transactions: Transaction[] = [];
                let currentTransaction: Transaction | null = null;

                rawData.forEach((row, index) => {
                    // Check if it's a main transaction row (has IBAN)
                    if (row['IBAN'] && row['Booked At']) {
                        // If we have a previous transaction, push it
                        if (currentTransaction) {
                            transactions.push(currentTransaction);
                        }

                        const amount = parseFloat(row['Credit/Debit Amount']);
                        const balance = parseFloat(row['Balance']);

                        currentTransaction = {
                            id: `tx - ${index} `,
                            iban: row['IBAN'],
                            date: new Date(row['Booked At']),
                            text: row['Text'],
                            amount: isNaN(amount) ? 0 : amount,
                            balance: isNaN(balance) ? 0 : balance,
                            valutaDate: new Date(row['Valuta Date']),
                            details: ''
                        };
                    } else if (currentTransaction && !row['IBAN'] && row['Text']) {
                        // It's a detail row (starts with ;;)
                        // In PapaParse with header: true, empty columns might be empty strings
                        // The 'Text' column should contain the detail text
                        if (currentTransaction.details) {
                            currentTransaction.details += ' ' + row['Text'];
                        } else {
                            currentTransaction.details = row['Text'];
                        }
                    }
                });

                // Push the last transaction
                if (currentTransaction) {
                    transactions.push(currentTransaction);
                }

                resolve(transactions);
            },
            error: (error: Error) => {
                reject(error);
            }
        });
    });
};
