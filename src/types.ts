export interface Transaction {
  id: string;
  iban: string;
  date: Date;
  text: string;
  amount: number;
  balance: number;
  valutaDate: Date;
  details?: string;
  category?: string; // To be filled by processor
}

export interface MonthlyStats {
  month: string; // YYYY-MM
  income: number;
  expense: number;
  balance: number;
}

export interface CategoryStats {
  category: string;
  amount: number;
  percentage: number;
}

export interface ChartDataPoint {
  label: string;
  income: number;
  expense: number;
  balance: number;
  date?: Date;
}

export interface FinanceReport {
  transactions: Transaction[];
  totalIncome: number;
  totalExpense: number;
  currentBalance: number;
  monthlyStats: MonthlyStats[];
  categoryStats: CategoryStats[];
}

export interface CategoryRule {
  id: string;
  category: string;
  keywords: string[];
}
