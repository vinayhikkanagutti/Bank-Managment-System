import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight, Search, UserPlus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { bankApi, formatAmount } from '../lib/api';
import type { DashboardStats, SectionId, Transaction } from '../types/bank';

interface DashboardViewProps {
  onNavigate: (section: SectionId) => void;
  onNotify: (type: 'success' | 'error', message: string) => void;
}

export function DashboardView({ onNavigate, onNotify }: DashboardViewProps) {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentTxns, setRecentTxns] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      try {
        const [statsRes, txnRes] = await Promise.all([
          bankApi.getStats(),
          bankApi.getTransactions(),
        ]);
        if (!active) return;
        setStats(statsRes);
        setRecentTxns(txnRes.transactions.slice(0, 6));
      } catch (err) {
        if (!active) return;
        onNotify('error', err instanceof Error ? err.message : 'Failed to load dashboard.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [onNotify]);

  return (
    <div className="space-y-6">
      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Registered Accounts</div>
          <div className="mt-2 font-mono-tabular text-2xl font-semibold text-[#0B1F3A]">
            {loading ? '—' : stats?.totalAccounts ?? 0}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {stats ? `${stats.savingsCount} Savings · ${stats.currentCount} Current` : 'Loading breakdown'}
          </div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total Bank Liquidity</div>
          <div className="mt-2 font-mono-tabular text-2xl font-semibold text-[#0B1F3A]">
            {loading ? '—' : formatAmount(stats?.totalBalance ?? 0)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">Combined customer balance</div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Total Deposits</div>
          <div className="mt-2 font-mono-tabular text-2xl font-semibold text-emerald-700">
            {loading ? '—' : formatAmount(stats?.totalDeposits ?? 0)}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">Cumulative credit inflow</div>
        </div>

        <div className="rounded-lg border border-slate-200 bg-white p-5">
          <div className="text-xs font-medium text-slate-500">Transactions Logged</div>
          <div className="mt-2 font-mono-tabular text-2xl font-semibold text-[#0B1F3A]">
            {loading ? '—' : stats?.totalTransactions ?? 0}
          </div>
          <div className="mt-1.5 text-xs text-slate-500">
            {stats
              ? `Withdrawals ${formatAmount(stats.totalWithdrawals)} · Transfers ${formatAmount(stats.totalTransfers)}`
              : 'Persisted in CSV ledger'}
          </div>
        </div>
      </div>

      {/* Quick Banking Operations Bar */}
      <div className="rounded-lg border border-slate-200 bg-white p-5">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-sm font-semibold text-[#0B1F3A]">
            Quick Banking Actions
          </h2>
          <span className="text-xs text-slate-500">Select an operation module</span>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate('create')}
            className="inline-flex items-center gap-2 rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white whitespace-nowrap transition-colors hover:bg-blue-700"
          >
            <UserPlus className="h-4 w-4" aria-hidden="true" />
            Create Account
          </button>
          <button
            type="button"
            onClick={() => onNavigate('deposit')}
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-50"
          >
            <ArrowDownLeft className="h-4 w-4 text-emerald-700" aria-hidden="true" />
            Deposit Money
          </button>
          <button
            type="button"
            onClick={() => onNavigate('withdraw')}
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-50"
          >
            <ArrowUpRight className="h-4 w-4 text-red-700" aria-hidden="true" />
            Withdraw Money
          </button>
          <button
            type="button"
            onClick={() => onNavigate('transfer')}
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-50"
          >
            <ArrowLeftRight className="h-4 w-4 text-blue-700" aria-hidden="true" />
            Money Transfer
          </button>
          <button
            type="button"
            onClick={() => onNavigate('search')}
            className="inline-flex items-center gap-2 rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 whitespace-nowrap transition-colors hover:bg-slate-50"
          >
            <Search className="h-4 w-4 text-slate-600" aria-hidden="true" />
            Search Account
          </button>
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <h2 className="font-display text-base font-bold text-[#0B1F3A]">
            Recent Ledger Activity
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('history')}
            className="rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50"
          >
            View All Transactions
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                <th className="px-5 py-3">Transaction ID</th>
                <th className="px-5 py-3">Account No</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-right">Balance After</th>
                <th className="px-5 py-3">Timestamp</th>
                <th className="px-5 py-3">Remarks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {loading ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-sm text-slate-500">
                    Loading recent transactions...
                  </td>
                </tr>
              ) : recentTxns.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-5 py-8 text-center text-sm text-slate-500">
                    No transactions recorded yet.
                  </td>
                </tr>
              ) : (
                recentTxns.map((txn) => (
                  <tr key={txn.transactionId} className="hover:bg-slate-50/80">
                    <td className="px-5 py-3 font-mono-tabular text-xs font-medium text-slate-700">
                      {txn.transactionId}
                    </td>
                    <td className="px-5 py-3 font-mono-tabular text-xs text-slate-900">
                      {txn.accountNumber}
                    </td>
                    <td className="px-5 py-3 text-xs font-semibold">
                      <span
                        className={
                          txn.type === 'DEPOSIT'
                            ? 'text-emerald-700'
                            : txn.type === 'WITHDRAW'
                              ? 'text-red-700'
                              : 'text-blue-700'
                        }
                      >
                        {txn.type}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-right font-mono-tabular text-sm font-medium text-slate-900">
                      {formatAmount(txn.amount)}
                    </td>
                    <td className="px-5 py-3 text-right font-mono-tabular text-sm text-slate-600">
                      {formatAmount(txn.balanceAfter)}
                    </td>
                    <td className="px-5 py-3 font-mono-tabular text-xs text-slate-500 whitespace-nowrap">
                      {txn.timestamp}
                    </td>
                    <td className="px-5 py-3 text-sm text-slate-700">{txn.note}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
