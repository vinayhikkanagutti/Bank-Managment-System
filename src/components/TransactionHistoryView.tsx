import { Download } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { bankApi, formatAmount } from '../lib/api';
import type { Transaction } from '../types/bank';

interface TransactionHistoryViewProps {
  onNotify: (type: 'success' | 'error', message: string) => void;
}

const TYPE_OPTIONS = [
  { value: 'ALL', label: 'All Types' },
  { value: 'DEPOSIT', label: 'Deposits' },
  { value: 'WITHDRAW', label: 'Withdrawals' },
  { value: 'TRANSFER', label: 'Transfers' },
];

export function TransactionHistoryView({ onNotify }: TransactionHistoryViewProps) {
  const [accountFilter, setAccountFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = useCallback(async () => {
    setLoading(true);
    try {
      const res = await bankApi.getTransactions(accountFilter, typeFilter);
      setTransactions(res.transactions);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load transactions.');
    } finally {
      setLoading(false);
    }
  }, [accountFilter, typeFilter, onNotify]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleExportCsv = () => {
    if (transactions.length === 0) {
      onNotify('error', 'No transactions available to export.');
      return;
    }
    const header = 'transactionId,accountNumber,targetAccountNumber,type,amount,balanceAfter,timestamp,note';
    const rows = transactions.map(
      (t) =>
        `${t.transactionId},${t.accountNumber},${t.targetAccountNumber},${t.type},${t.amount.toFixed(2)},${t.balanceAfter.toFixed(2)},"${t.timestamp}","${t.note.replace(/"/g, '""')}"`
    );
    const blob = new Blob([[header, ...rows].join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'transactions_export.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#0B1F3A]">
            Transaction History
          </h2>
          <p className="text-xs text-slate-500">
            Showing {transactions.length} matching records from C CSV storage
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="number"
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            placeholder="Filter by Account No"
            className="w-48 rounded-md border border-slate-200 px-3 py-1.5 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
          />

          <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
            {TYPE_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setTypeFilter(opt.value)}
                className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  typeFilter === opt.value
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            Export CSV
          </button>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
              <th className="px-5 py-3">Txn ID</th>
              <th className="px-5 py-3">Account No</th>
              <th className="px-5 py-3">Target Account</th>
              <th className="px-5 py-3">Type</th>
              <th className="px-5 py-3 text-right">Amount</th>
              <th className="px-5 py-3 text-right">Balance After</th>
              <th className="px-5 py-3">Timestamp</th>
              <th className="px-5 py-3">Note</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-5 py-8 text-center text-sm text-slate-500">
                  Loading transaction ledger...
                </td>
              </tr>
            ) : transactions.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-8 text-center text-sm text-slate-500">
                  No transactions match the selected criteria.
                </td>
              </tr>
            ) : (
              transactions.map((t) => (
                <tr key={t.transactionId} className="hover:bg-slate-50/80">
                  <td className="px-5 py-3 font-mono-tabular text-xs font-medium text-slate-700">
                    {t.transactionId}
                  </td>
                  <td className="px-5 py-3 font-mono-tabular text-xs text-slate-900">
                    {t.accountNumber}
                  </td>
                  <td className="px-5 py-3 font-mono-tabular text-xs text-slate-500">
                    {t.targetAccountNumber > 0 ? t.targetAccountNumber : '—'}
                  </td>
                  <td className="px-5 py-3 text-xs font-semibold">
                    <span
                      className={
                        t.type === 'DEPOSIT'
                          ? 'text-emerald-700'
                          : t.type === 'WITHDRAW'
                            ? 'text-red-700'
                            : 'text-blue-700'
                      }
                    >
                      {t.type}
                    </span>
                  </td>
                  <td className="px-5 py-3 text-right font-mono-tabular text-sm font-medium text-slate-900">
                    {formatAmount(t.amount)}
                  </td>
                  <td className="px-5 py-3 text-right font-mono-tabular text-sm text-slate-600">
                    {formatAmount(t.balanceAfter)}
                  </td>
                  <td className="px-5 py-3 font-mono-tabular text-xs text-slate-500 whitespace-nowrap">
                    {t.timestamp}
                  </td>
                  <td className="px-5 py-3 text-sm text-slate-700">{t.note}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
