export type AccountType = 'Savings' | 'Current';

export type TransactionType = 'DEPOSIT' | 'WITHDRAW' | 'TRANSFER';

export interface Account {
  accountNumber: number;
  name: string;
  age: number;
  phone: string;
  address: string;
  accountType: AccountType;
  balance: number;
  createdAt: string;
}

export interface Transaction {
  transactionId: string;
  accountNumber: number;
  targetAccountNumber: number;
  type: TransactionType;
  amount: number;
  balanceAfter: number;
  timestamp: string;
  note: string;
}

export interface DashboardStats {
  totalAccounts: number;
  totalBalance: number;
  savingsCount: number;
  currentCount: number;
  totalTransactions: number;
  totalDeposits: number;
  totalWithdrawals: number;
  totalTransfers: number;
}

export interface ProjectFile {
  path: string;
  relativePath: string;
  content: string;
}

export type SectionId =
  | 'dashboard'
  | 'create'
  | 'deposit'
  | 'withdraw'
  | 'balance'
  | 'search'
  | 'transfer'
  | 'accounts'
  | 'update'
  | 'delete'
  | 'history'
  | 'source';

export interface ToastNotification {
  id: number;
  type: 'success' | 'error';
  message: string;
}
