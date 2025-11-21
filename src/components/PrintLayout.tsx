import React, { useMemo } from 'react';
import type { FinanceReport } from '../types';
import { processMembers } from '../utils/memberParser';
import { getYearlyStats, getMonthlyStats, getDailyStats, getCategoryStats } from '../utils/processor';
import { MembersTable } from './MembersList';
import { IncomeExpenseChart } from './charts/IncomeExpenseChart';
import { BalanceTrendChart } from './charts/BalanceTrendChart';
import { CategoryPieChart } from './charts/CategoryPieChart';

interface PrintLayoutProps {
    report: FinanceReport;
    viewMode: 'yearly' | 'monthly' | 'daily';
    selectedYear: number;
    selectedMonth: number;
    selectedDay: number;
}

// A4 Dimensions in px (approx at 96 DPI)
// 210mm x 297mm
// 794px x 1123px
const PAGE_WIDTH = 794;
const PAGE_HEIGHT = 1123;
const MARGIN = 40; // px
const CONTENT_HEIGHT = PAGE_HEIGHT - (MARGIN * 2);

// Estimated Heights
const TABLE_HEADER_HEIGHT = 50;
const MEMBER_ROW_HEIGHT = 40;
const TRANSACTION_ROW_HEIGHT = 25;
const DETAILS_PADDING = 20;

export const PrintLayout: React.FC<PrintLayoutProps> = ({ report, viewMode, selectedYear, selectedMonth, selectedDay }) => {

    // Filter transactions based on view mode
    const filteredTransactions = useMemo(() => {
        return report.transactions.filter(tx => {
            const txYear = tx.date.getFullYear();
            const txMonth = tx.date.getMonth();
            const txDay = tx.date.getDate();

            if (viewMode === 'yearly') {
                return txYear === selectedYear;
            } else if (viewMode === 'monthly') {
                return txYear === selectedYear && txMonth === selectedMonth;
            } else {
                return txYear === selectedYear && txMonth === selectedMonth && txDay === selectedDay;
            }
        });
    }, [report.transactions, viewMode, selectedYear, selectedMonth, selectedDay]);

    const members = useMemo(() => processMembers(filteredTransactions), [filteredTransactions]);

    // Calculate stats for the selected period
    const periodStats = useMemo(() => {
        let income = 0;
        let expense = 0;
        filteredTransactions.forEach(tx => {
            if (tx.amount > 0) income += tx.amount;
            else expense += Math.abs(tx.amount);
        });
        return {
            income,
            expense,
            netFlow: income - expense
        };
    }, [filteredTransactions]);

    // Prepare chart data based on view mode
    const chartData = useMemo(() => {
        if (viewMode === 'yearly') {
            return getYearlyStats(report.transactions, selectedYear);
        } else if (viewMode === 'monthly') {
            return getMonthlyStats(report.transactions, selectedYear, selectedMonth);
        } else {
            return getDailyStats(report.transactions, selectedYear, selectedMonth, selectedDay);
        }
    }, [report.transactions, viewMode, selectedYear, selectedMonth, selectedDay]);

    // Calculate category stats for the selected period
    const periodCategoryStats = useMemo(() => {
        return getCategoryStats(filteredTransactions);
    }, [filteredTransactions]);

    // Generate Title
    const reportTitle = useMemo(() => {
        if (viewMode === 'yearly') {
            return `Finanzbericht - ${selectedYear}`;
        } else if (viewMode === 'monthly') {
            const date = new Date(selectedYear, selectedMonth, 1);
            return `Finanzbericht - ${date.toLocaleString('default', { month: 'long', year: 'numeric' })}`;
        } else {
            const date = new Date(selectedYear, selectedMonth, selectedDay);
            return `Finanzbericht - ${date.toLocaleDateString()}`;
        }
    }, [viewMode, selectedYear, selectedMonth, selectedDay]);

    const periodString = useMemo(() => {
        if (viewMode === 'yearly') {
            return selectedYear.toString();
        } else if (viewMode === 'monthly') {
            const date = new Date(selectedYear, selectedMonth, 1);
            return `${date.toLocaleString('default', { month: 'long' })} ${selectedYear}`;
        } else {
            const date = new Date(selectedYear, selectedMonth, selectedDay);
            return date.toLocaleDateString();
        }
    }, [viewMode, selectedYear, selectedMonth, selectedDay]);

    // Create a set of all member names to expand them all
    const allMemberNames = useMemo(() => new Set(members.map(m => m.name)), [members]);

    // Chunk members into pages
    const pages = useMemo(() => {
        const chunks: any[][] = [];
        let currentChunk: any[] = [];

        // Page 1 is now exclusively for Dashboard Overview (KPIs + Charts)
        // So we start filling members from "Page 1" of the members section (which is Page 2 of the PDF)
        let currentHeight = 0;

        // Helper to estimate member height
        const getMemberHeight = (member: any) => {
            const baseHeight = MEMBER_ROW_HEIGHT;
            // Details are always expanded in print
            const detailsHeight = DETAILS_PADDING + (member.transactions.length * TRANSACTION_ROW_HEIGHT);
            return baseHeight + detailsHeight;
        };

        for (const member of members) {
            const memberHeight = getMemberHeight(member);

            // Check if member fits in current page
            // We need to account for table header if it's a new table (start of chunk)
            const isNewTable = currentChunk.length === 0;
            const tableHeader = isNewTable ? TABLE_HEADER_HEIGHT : 0;

            if (currentHeight + tableHeader + memberHeight > CONTENT_HEIGHT) {
                // Full, push current chunk and start new page
                if (currentChunk.length > 0) {
                    chunks.push(currentChunk);
                    currentChunk = [];
                }
                // New page starts empty
                currentHeight = 0;
            }

            currentChunk.push(member);
            currentHeight += memberHeight + (currentChunk.length === 1 ? TABLE_HEADER_HEIGHT : 0);
        }

        if (currentChunk.length > 0) {
            chunks.push(currentChunk);
        }

        return chunks;
    }, [members]);

    return (
        <div id="print-container" style={{ width: `${PAGE_WIDTH}px`, backgroundColor: 'white' }}>
            {/* Page 1: Dashboard Overview */}
            <div className="a4-page" style={{
                width: `${PAGE_WIDTH}px`,
                height: `${PAGE_HEIGHT}px`,
                padding: `${MARGIN}px`,
                boxSizing: 'border-box',
                position: 'relative',
                overflow: 'hidden',
                backgroundColor: 'white'
            }}>
                <div style={{ marginBottom: '20px' }}>
                    <div className="header" style={{ marginBottom: '20px', borderBottom: '2px solid #e2e8f0', paddingBottom: '10px' }}>
                        <h1 style={{ margin: 0, color: '#1e293b' }}>{reportTitle}</h1>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', color: '#64748b' }}>
                            <span>Erstellt am: {new Date().toLocaleDateString()}</span>
                            <span>Zeitraum: {periodString}</span>
                        </div>
                    </div>

                    {/* KPIs */}
                    <div className="kpis" style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '20px', marginBottom: '30px' }}>
                        <div style={{ padding: '15px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                            <div style={{ fontSize: '14px', color: '#64748b' }}>Einnahmen</div>
                            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#22c55e' }}>CHF {periodStats.income.toFixed(2)}</div>
                        </div>
                        <div style={{ padding: '15px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                            <div style={{ fontSize: '14px', color: '#64748b' }}>Ausgaben</div>
                            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#ef4444' }}>CHF {periodStats.expense.toFixed(2)}</div>
                        </div>
                        <div style={{ padding: '15px', backgroundColor: '#f8fafc', borderRadius: '8px', border: '1px solid #e2e8f0' }}>
                            <div style={{ fontSize: '14px', color: '#64748b' }}>Netto</div>
                            <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#3b82f6' }}>CHF {(periodStats.income - periodStats.expense).toFixed(2)}</div>
                        </div>
                    </div>

                    {/* Charts - Stacked for better visibility */}
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '15px', marginBottom: '20px' }}>
                        <div style={{ height: '220px', border: '1px solid #eee', borderRadius: '8px', width: '100%', boxSizing: 'border-box', padding: '10px 0' }}>
                            <IncomeExpenseChart data={chartData} isExporting={true} />
                        </div>
                        <div style={{ height: '220px', border: '1px solid #eee', borderRadius: '8px', width: '100%', boxSizing: 'border-box', padding: '10px 0' }}>
                            <BalanceTrendChart data={chartData} isExporting={true} />
                        </div>
                        <div style={{ height: '220px', border: '1px solid #eee', padding: '10px', borderRadius: '8px', display: 'flex', justifyContent: 'center' }}>
                            <div style={{ width: '50%' }}>
                                <CategoryPieChart data={periodCategoryStats} isExporting={true} />
                            </div>
                        </div>
                    </div>

                    {/* Footer Page 1 */}
                    <div style={{ position: 'absolute', bottom: '20px', right: '40px', fontSize: '12px', color: '#999' }}>
                        Seite 1 von {pages.length + 1}
                    </div>
                </div>
            </div>

            {/* Members Pages */}
            {pages.map((chunk, index) => (
                <div key={index} className="a4-page" style={{
                    width: `${PAGE_WIDTH}px`,
                    height: `${PAGE_HEIGHT}px`,
                    padding: `${MARGIN}px`,
                    boxSizing: 'border-box',
                    position: 'relative',
                    overflow: 'hidden',
                    backgroundColor: 'white',
                    pageBreakBefore: 'always'
                }}>
                    <h3 style={{ marginBottom: '10px', borderBottom: '1px solid #ccc', paddingBottom: '5px' }}>
                        Mitgliederzahlungen {index === 0 ? '' : '(Forts.)'}
                    </h3>
                    <MembersTable
                        members={chunk}
                        expandedMembers={allMemberNames}
                        toggleExpand={() => { }}
                    />

                    {/* Footer */}
                    <div style={{ position: 'absolute', bottom: '20px', right: '40px', fontSize: '12px', color: '#999' }}>
                        Seite {index + 2} von {pages.length + 1}
                    </div>
                </div>
            ))}
        </div>
    );
};
