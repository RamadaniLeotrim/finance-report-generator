import fs from 'fs';
import path from 'path';
import Papa from 'papaparse';
import { processTransactions } from '../src/utils/processor';
import { Transaction } from '../src/types';

// Mock the browser File object for PapaParse
// PapaParse in Node works with strings or streams.
// My parser.ts uses Papa.parse(file, ...) which expects a File object in browser.
// I need to adapt the parser logic for Node or just copy the logic here for verification.

const csvPath = path.resolve(process.cwd(), 'Konto_CH4680808001791816450_20251115170327.csv');
const csvContent = fs.readFileSync(csvPath, 'utf-8');

console.log('Reading CSV from:', csvPath);

Papa.parse(csvContent, {
    header: true,
    delimiter: ';',
    skipEmptyLines: true,
    complete: (results) => {
        const rawData = results.data as any[];
        const transactions: Transaction[] = [];
        let currentTransaction: Transaction | null = null;

        rawData.forEach((row, index) => {
            if (row['IBAN'] && row['Booked At']) {
                if (currentTransaction) {
                    transactions.push(currentTransaction);
                }

                const amount = parseFloat(row['Credit/Debit Amount']);
                const balance = parseFloat(row['Balance']);

                currentTransaction = {
                    id: `tx-${index}`,
                    iban: row['IBAN'],
                    date: new Date(row['Booked At']),
                    text: row['Text'],
                    amount: isNaN(amount) ? 0 : amount,
                    balance: isNaN(balance) ? 0 : balance,
                    valutaDate: new Date(row['Valuta Date']),
                    details: ''
                };
            } else if (currentTransaction && !row['IBAN'] && row['Text']) {
                if (currentTransaction.details) {
                    currentTransaction.details += ' ' + row['Text'];
                } else {
                    currentTransaction.details = row['Text'];
                }
            }
        });

        if (currentTransaction) {
            transactions.push(currentTransaction);
        }

        console.log(`Parsed ${transactions.length} transactions.`);

        const report = processTransactions(transactions);

        console.log('--- Report Summary ---');
        console.log(`Total Income: ${report.totalIncome.toFixed(2)}`);
        console.log(`Total Expense: ${report.totalExpense.toFixed(2)}`);
        console.log(`Current Balance: ${report.currentBalance.toFixed(2)}`);
        console.log(`Net Flow: ${(report.totalIncome - report.totalExpense).toFixed(2)}`);

        console.log('\n--- Category Breakdown ---');
        report.categoryStats.forEach(cat => {
            console.log(`${cat.category}: ${cat.amount.toFixed(2)} (${cat.percentage.toFixed(1)}%)`);
        });

        console.log('\n--- Monthly Stats ---');
        report.monthlyStats.forEach(m => {
            console.log(`${m.month}: +${m.income.toFixed(2)} / -${m.expense.toFixed(2)} (Net: ${m.balance.toFixed(2)})`);
        });
    }
});
