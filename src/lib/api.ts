import type { Account, DashboardStats, ProjectFile, Transaction } from '../types/bank';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    headers: { 'Content-Type': 'application/json' },
    ...options,
  });

  const data = await res.json();
  if (!res.ok || !data.success) {
    throw new Error(data.error || 'Operation failed.');
  }
  return data as T;
}

export function formatAmount(value: number): string {
  return Number(value || 0).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export const bankApi = {
  getStats: () => requestJson<DashboardStats & { success: boolean }>('/api/stats'),

  getNextAccountNumber: () =>
    requestJson<{ success: boolean; accountNumber: number }>('/api/accounts/next-number'),

  getAccounts: (search = '', type = 'All') => {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    if (type && type !== 'All') params.set('type', type);
    const qs = params.toString();
    return requestJson<{ success: boolean; accounts: Account[]; count: number }>(
      `/api/accounts${qs ? `?${qs}` : ''}`
    );
  },

  createAccount: (payload: {
    accountNumber?: number;
    name: string;
    age: number;
    phone: string;
    address: string;
    accountType: 'Savings' | 'Current';
    initialDeposit: number;
  }) =>
    requestJson<{ success: boolean; message: string; account: Account }>('/api/accounts', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  searchAccount: (accountNumber: number) =>
    requestJson<{
      success: boolean;
      account: Account;
      recentTransactions: Transaction[];
    }>(`/api/accounts/${accountNumber}`),

  checkBalance: (accountNumber: number) =>
    requestJson<{
      success: boolean;
      accountNumber: number;
      name: string;
      accountType: 'Savings' | 'Current';
      balance: number;
      account: Account;
    }>(`/api/accounts/${accountNumber}/balance`),

  updateAccount: (
    accountNumber: number,
    payload: {
      name: string;
      age: number;
      phone: string;
      address: string;
      accountType: 'Savings' | 'Current';
    }
  ) =>
    requestJson<{ success: boolean; message: string; account: Account }>(
      `/api/accounts/${accountNumber}`,
      {
        method: 'PUT',
        body: JSON.stringify(payload),
      }
    ),

  deleteAccount: (accountNumber: number) =>
    requestJson<{
      success: boolean;
      message: string;
      deletedAccountNumber: number;
      deletedName: string;
    }>(`/api/accounts/${accountNumber}`, {
      method: 'DELETE',
    }),

  depositMoney: (payload: { accountNumber: number; amount: number; note?: string }) =>
    requestJson<{ success: boolean; message: string; account: Account }>('/api/deposit', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  withdrawMoney: (payload: { accountNumber: number; amount: number; note?: string }) =>
    requestJson<{ success: boolean; message: string; account: Account }>('/api/withdraw', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  transferMoney: (payload: {
    senderAccountNumber: number;
    receiverAccountNumber: number;
    amount: number;
    note?: string;
  }) =>
    requestJson<{
      success: boolean;
      message: string;
      sender: Account;
      receiver: Account;
    }>('/api/transfer', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  getTransactions: (accountNumber?: string, type = 'ALL') => {
    const params = new URLSearchParams();
    if (accountNumber && accountNumber.trim()) {
      params.set('accountNumber', accountNumber.trim());
    }
    if (type && type !== 'ALL') {
      params.set('type', type);
    }
    const qs = params.toString();
    return requestJson<{ success: boolean; transactions: Transaction[]; count: number }>(
      `/api/transactions${qs ? `?${qs}` : ''}`
    );
  },

  getProjectFiles: () =>
    requestJson<{ success: boolean; files: ProjectFile[] }>('/api/project-files'),
};
