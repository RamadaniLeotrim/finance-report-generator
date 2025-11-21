import { useState, useEffect } from 'react';
import { FileUpload } from './components/FileUpload';
import { Dashboard } from './components/Dashboard';
import { parseCSV } from './utils/parser';
import { processTransactions, DEFAULT_CATEGORY_RULES } from './utils/processor';
import { loadData, saveData, clearData } from './utils/storage';
import type { FinanceReport, Transaction, CategoryRule } from './types';

function App() {
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [rules, setRules] = useState<CategoryRule[]>(DEFAULT_CATEGORY_RULES);
  const [report, setReport] = useState<FinanceReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');

  // Load saved data on mount
  useEffect(() => {
    const saved = loadData();
    if (saved) {
      setTransactions(saved.transactions);
      setRules(saved.rules);
    }
  }, []);

  // Process transactions whenever they or rules change
  useEffect(() => {
    if (transactions.length > 0) {
      const processedReport = processTransactions(transactions, rules);
      setReport(processedReport);
    } else {
      setReport(null);
    }
  }, [transactions, rules]);

  // Save data whenever it changes
  useEffect(() => {
    if (transactions.length > 0) {
      saveData(transactions, rules);
    }
  }, [transactions, rules]);

  const toggleTheme = () => {
    setTheme(prev => {
      const newTheme = prev === 'dark' ? 'light' : 'dark';
      if (newTheme === 'light') {
        document.body.classList.add('light-mode');
      } else {
        document.body.classList.remove('light-mode');
      }
      return newTheme;
    });
  };

  const handleFileUpload = async (file: File) => {
    setLoading(true);
    setError(null);
    try {
      const parsedTransactions = await parseCSV(file);
      if (parsedTransactions.length === 0) {
        throw new Error('No transactions found in the file.');
      }
      setTransactions(parsedTransactions);
    } catch (err) {
      console.error(err);
      setError(err instanceof Error ? err.message : 'Failed to parse CSV file');
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    setTransactions([]);
    setReport(null);
    setError(null);
    clearData();
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {!report ? (
        <div className="container" style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center' }}>
          <div style={{ maxWidth: '600px', width: '100%' }}>
            <h1 style={{ textAlign: 'center', marginBottom: 'var(--spacing-xl)', fontSize: '3rem' }}>
              Finance <span style={{ color: 'var(--color-text-accent)' }}>Report</span>
            </h1>
            <FileUpload onFileUpload={handleFileUpload} />

            {loading && (
              <div style={{ marginTop: 'var(--spacing-lg)', textAlign: 'center', color: 'var(--color-text-secondary)' }}>
                Processing file...
              </div>
            )}

            {error && (
              <div style={{
                marginTop: 'var(--spacing-lg)',
                padding: 'var(--spacing-md)',
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid var(--color-danger)',
                borderRadius: 'var(--radius-md)',
                color: 'var(--color-danger)',
                textAlign: 'center'
              }}>
                {error}
              </div>
            )}
          </div>
        </div>
      ) : (
        <Dashboard
          report={report}
          onReset={handleReset}
          theme={theme}
          onToggleTheme={toggleTheme}
          rules={rules}
          onUpdateRules={setRules}
        />
      )}
    </div>
  );
}

export default App;
