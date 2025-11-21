import React from 'react';
import type { FinanceReport, ChartDataPoint, CategoryRule } from '../types';
import { getYearlyStats, getMonthlyStats, getDailyStats, getCategoryStats } from '../utils/processor';
import { KPICard } from './KPICard';
import { IncomeExpenseChart } from './charts/IncomeExpenseChart';
import { CategoryPieChart } from './charts/CategoryPieChart';
import { BalanceTrendChart } from './charts/BalanceTrendChart';
import { MembersList } from './MembersList';
import { PrintLayout } from './PrintLayout';
import { CategoryRulesManager } from './CategoryRulesManager';
import { createRoot } from 'react-dom/client';
import html2canvas from 'html2canvas';
import jsPDF from 'jspdf';

interface DashboardProps {
    report: FinanceReport;
    onReset: () => void;
    theme: 'dark' | 'light';
    onToggleTheme: () => void;
    rules: CategoryRule[];
    onUpdateRules: (rules: CategoryRule[]) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ report, onReset, theme, onToggleTheme, rules, onUpdateRules }) => {
    const dashboardRef = React.useRef<HTMLDivElement>(null);
    const [showRulesManager, setShowRulesManager] = React.useState(false);


    // View State
    const [viewMode, setViewMode] = React.useState<'yearly' | 'monthly' | 'daily'>('yearly');
    const [selectedYear, setSelectedYear] = React.useState<number>(new Date().getFullYear());
    const [selectedMonth, setSelectedMonth] = React.useState<number>(new Date().getMonth());
    const [selectedDay, setSelectedDay] = React.useState<number>(new Date().getDate());

    // Compute Chart Data based on View
    const chartData: ChartDataPoint[] = React.useMemo(() => {
        if (viewMode === 'yearly') {
            return getYearlyStats(report.transactions, selectedYear);
        } else if (viewMode === 'monthly') {
            return getMonthlyStats(report.transactions, selectedYear, selectedMonth);
        } else {
            return getDailyStats(report.transactions, selectedYear, selectedMonth, selectedDay);
        }
    }, [report.transactions, viewMode, selectedYear, selectedMonth, selectedDay]);

    // Compute Category Stats based on View (subset of transactions)
    const currentCategoryStats = React.useMemo(() => {
        let filteredTxs = report.transactions;
        if (viewMode === 'yearly') {
            filteredTxs = report.transactions.filter(tx => tx.date.getFullYear() === selectedYear);
        } else if (viewMode === 'monthly') {
            filteredTxs = report.transactions.filter(tx =>
                tx.date.getFullYear() === selectedYear &&
                tx.date.getMonth() === selectedMonth
            );
        } else {
            filteredTxs = report.transactions.filter(tx =>
                tx.date.getFullYear() === selectedYear &&
                tx.date.getMonth() === selectedMonth &&
                tx.date.getDate() === selectedDay
            );
        }
        return getCategoryStats(filteredTxs);
    }, [report.transactions, viewMode, selectedYear, selectedMonth, selectedDay]);

    // Available Years from data
    const availableYears = React.useMemo(() => {
        const years = new Set(report.transactions.map(tx => tx.date.getFullYear()));
        return Array.from(years).sort((a, b) => b - a);
    }, [report.transactions]);

    // Initialize selected year if not set correctly
    React.useEffect(() => {
        if (availableYears.length > 0 && !availableYears.includes(selectedYear)) {
            setSelectedYear(availableYears[0]);
        }
    }, [availableYears, selectedYear]);

    const handleExportPDF = async () => {
        document.body.classList.add('printing-pdf');

        // Create a hidden container for the print layout
        const printContainer = document.createElement('div');
        printContainer.style.position = 'absolute';
        printContainer.style.top = '-10000px';
        printContainer.style.left = '-10000px';
        document.body.appendChild(printContainer);

        // Render the PrintLayout into the container
        const root = createRoot(printContainer);
        root.render(
            <PrintLayout
                report={report}
                viewMode={viewMode}
                selectedYear={selectedYear}
                selectedMonth={selectedMonth}
                selectedDay={selectedDay}
            />
        );

        // Wait for render and charts to draw
        await new Promise(resolve => setTimeout(resolve, 1000));

        try {
            const pdf = new jsPDF('p', 'mm', 'a4');
            const pages = printContainer.querySelectorAll('.a4-page');

            for (let i = 0; i < pages.length; i++) {
                const page = pages[i] as HTMLElement;

                const canvas = await html2canvas(page, {
                    scale: 2,
                    useCORS: true,
                    logging: false,
                    backgroundColor: '#ffffff'
                });

                const imgData = canvas.toDataURL('image/png');
                const imgWidth = 210; // A4 width in mm
                const imgHeight = (canvas.height * imgWidth) / canvas.width;

                if (i > 0) {
                    pdf.addPage();
                }

                pdf.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
            }

            pdf.save('finance-report.pdf');
        } catch (error) {
            console.error('Error generating PDF:', error);
            alert('Failed to generate PDF. Please try again.');
        } finally {
            // Cleanup
            setTimeout(() => {
                root.unmount();
                document.body.removeChild(printContainer);
                document.body.classList.remove('printing-pdf');
            }, 100);
        }
    };

    return (
        <div className="container" ref={dashboardRef}>
            <div className="no-export" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--spacing-xl)' }}>
                <h1 style={{ fontSize: '2rem', margin: 0 }}>
                    Finanz<span style={{ color: 'var(--color-text-accent)' }}>bericht</span>
                </h1>
                <div style={{ display: 'flex', gap: 'var(--spacing-md)' }}>
                    <button
                        onClick={onToggleTheme}
                        className="btn"
                        style={{
                            backgroundColor: 'var(--color-bg-card)',
                            color: 'var(--color-text-primary)',
                            border: '1px solid var(--color-border)'
                        }}
                    >
                        {theme === 'dark' ? '☀️ Heller Modus' : '🌙 Dunkler Modus'}
                    </button>
                    <button
                        onClick={() => setShowRulesManager(true)}
                        className="btn"
                        style={{
                            backgroundColor: 'var(--color-bg-card)',
                            color: 'var(--color-text-primary)',
                            border: '1px solid var(--color-border)'
                        }}
                    >
                        🏷️ Kategorien
                    </button>
                    <button onClick={handleExportPDF} className="btn btn-primary">
                        PDF Exportieren
                    </button>
                    <button
                        onClick={onReset}
                        className="btn"
                        style={{
                            backgroundColor: 'var(--color-bg-card)',
                            color: 'var(--color-text-primary)',
                            border: '1px solid var(--color-border)'
                        }}
                    >
                        Neue Datei hochladen
                    </button>
                </div>
            </div>

            {/* KPI Cards */}
            <div className="print-block" style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: 'var(--spacing-lg)',
                marginBottom: 'var(--spacing-xl)'
            }}>
                <KPICard
                    title="Gesamteinnahmen"
                    value={report.totalIncome}
                    color="var(--color-success)"
                />
                <KPICard
                    title="Gesamtausgaben"
                    value={report.totalExpense}
                    color="var(--color-danger)"
                />
                <KPICard
                    title="Aktueller Kontostand"
                    value={report.currentBalance}
                    color="var(--color-info)"
                />
                <KPICard
                    title="Nettofluss"
                    value={report.totalIncome - report.totalExpense}
                    color={report.totalIncome - report.totalExpense >= 0 ? 'var(--color-success)' : 'var(--color-danger)'}
                />
            </div>

            {/* Charts Row 1 */}
            <div className="card print-block" style={{ marginBottom: 'var(--spacing-lg)' }}>
                <div className="no-export" style={{ display: 'flex', gap: '10px', marginBottom: '15px', flexWrap: 'wrap' }}>
                    <select
                        value={viewMode}
                        onChange={(e) => setViewMode(e.target.value as any)}
                        style={{ padding: '5px', borderRadius: '4px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-primary)', color: 'var(--color-text-primary)' }}
                    >
                        <option value="yearly">Jährlich</option>
                        <option value="monthly">Monatlich</option>
                        <option value="daily">Täglich</option>
                    </select>

                    <select
                        value={selectedYear}
                        onChange={(e) => setSelectedYear(Number(e.target.value))}
                        style={{ padding: '5px', borderRadius: '4px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-primary)', color: 'var(--color-text-primary)' }}
                    >
                        {availableYears.map(year => (
                            <option key={year} value={year}>{year}</option>
                        ))}
                    </select>

                    {(viewMode === 'monthly' || viewMode === 'daily') && (
                        <select
                            value={selectedMonth}
                            onChange={(e) => setSelectedMonth(Number(e.target.value))}
                            style={{ padding: '5px', borderRadius: '4px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-primary)', color: 'var(--color-text-primary)' }}
                        >
                            {Array.from({ length: 12 }, (_, i) => (
                                <option key={i} value={i}>{new Date(2000, i, 1).toLocaleString('default', { month: 'long' })}</option>
                            ))}
                        </select>
                    )}

                    {viewMode === 'daily' && (
                        <select
                            value={selectedDay}
                            onChange={(e) => setSelectedDay(Number(e.target.value))}
                            style={{ padding: '5px', borderRadius: '4px', border: '1px solid var(--color-border)', backgroundColor: 'var(--color-bg-primary)', color: 'var(--color-text-primary)' }}
                        >
                            {Array.from({ length: new Date(selectedYear, selectedMonth + 1, 0).getDate() }, (_, i) => (
                                <option key={i + 1} value={i + 1}>{i + 1}</option>
                            ))}
                        </select>
                    )}
                </div>

                <div style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
                    gap: 'var(--spacing-lg)',
                }}>
                    <div style={{ height: '300px' }}>
                        <IncomeExpenseChart data={chartData} theme={theme} />
                    </div>
                </div>
                <div className="card" style={{ flex: 1, minWidth: '300px' }}>
                    <div style={{ height: '300px' }}>
                        <BalanceTrendChart data={chartData} theme={theme} />
                    </div>
                </div>
            </div>

            {/* Charts Row 2 */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(400px, 1fr))',
                gap: 'var(--spacing-lg)',
                marginBottom: 'var(--spacing-xl)'
            }}>
                <div className="card print-block">
                    <div style={{ height: '300px', display: 'flex', justifyContent: 'center' }}>
                        <div style={{ width: '100%', maxWidth: '300px' }}>
                            <CategoryPieChart data={currentCategoryStats} theme={theme} />
                        </div>
                    </div>
                </div>

                {/* Recent Transactions List */}
                <div className="card no-export" style={{ overflow: 'hidden' }}>
                    <h3 style={{ marginBottom: 'var(--spacing-md)' }}>Letzte Transaktionen</h3>
                    <div style={{ overflowY: 'auto', maxHeight: '300px' }}>
                        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--font-size-sm)' }}>
                            <thead>
                                <tr style={{ borderBottom: '1px solid var(--color-border)', textAlign: 'left' }}>
                                    <th style={{ padding: 'var(--spacing-sm)' }}>Datum</th>
                                    <th style={{ padding: 'var(--spacing-sm)' }}>Beschreibung</th>
                                    <th style={{ padding: 'var(--spacing-sm)', textAlign: 'right' }}>Betrag</th>
                                </tr>
                            </thead>
                            <tbody>
                                {report.transactions.slice().reverse().slice(0, 10).map((tx) => (
                                    <tr key={tx.id} style={{ borderBottom: '1px solid var(--color-border)' }}>
                                        <td style={{ padding: 'var(--spacing-sm)', color: 'var(--color-text-secondary)' }}>
                                            {tx.date.toLocaleDateString()}
                                        </td>
                                        <td style={{ padding: 'var(--spacing-sm)' }}>
                                            <div style={{ fontWeight: 500 }}>{tx.text}</div>
                                            <div style={{ fontSize: '0.75rem', color: 'var(--color-text-secondary)' }}>{tx.category}</div>
                                        </td>
                                        <td style={{
                                            padding: 'var(--spacing-sm)',
                                            textAlign: 'right',
                                            color: tx.amount >= 0 ? 'var(--color-success)' : 'var(--color-text-primary)'
                                        }}>
                                            {tx.amount.toFixed(2)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {/* Members List Section */}
            <div style={{ marginBottom: 'var(--spacing-xl)' }}>
                <MembersList transactions={report.transactions} />
            </div>
            {showRulesManager && (
                <CategoryRulesManager
                    rules={rules}
                    onUpdateRules={onUpdateRules}
                    onClose={() => setShowRulesManager(false)}
                />
            )}
        </div>
    );
};
