import { RefreshCw, Search } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { bankApi, formatAmount } from '../lib/api';
import type { Account, AccountType, Transaction } from '../types/bank';

interface NotifyProps {
  onNotify: (type: 'success' | 'error', message: string) => void;
}

/* ---------------- 1. Account Creation ---------------- */
export function CreateAccountView({ onNotify }: NotifyProps) {
  const [accountNumber, setAccountNumber] = useState('');
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('Savings');
  const [initialDeposit, setInitialDeposit] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const loadNextNumber = useCallback(async () => {
    try {
      const res = await bankApi.getNextAccountNumber();
      setAccountNumber(String(res.accountNumber));
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Could not fetch account number.');
    }
  }, [onNotify]);

  useEffect(() => {
    loadNextNumber();
  }, [loadNextNumber]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await bankApi.createAccount({
        accountNumber: Number(accountNumber),
        name: name.trim(),
        age: Number(age),
        phone: phone.trim(),
        address: address.trim(),
        accountType,
        initialDeposit: Number(initialDeposit),
      });
      onNotify(
        'success',
        `Account ${res.account.accountNumber} created for ${res.account.name}.`
      );
      setName('');
      setAge('');
      setPhone('');
      setAddress('');
      setInitialDeposit('');
      await loadNextNumber();
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Account creation failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Create Customer Account</h2>
      <p className="mt-1 text-sm text-slate-500">
        Register a new customer profile with an automatically assigned unique account number.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="createAccNo" className="block text-sm font-medium text-slate-700">
            Account Number
          </label>
          <div className="mt-1.5 flex gap-2">
            <input
              id="createAccNo"
              type="text"
              readOnly
              value={accountNumber}
              required
              className="w-full rounded-md border border-slate-200 bg-slate-100 px-3 py-2 font-mono-tabular text-sm text-slate-700"
            />
            <button
              type="button"
              onClick={loadNextNumber}
              title="Generate next unique number"
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50"
            >
              <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
              Refresh
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="createType" className="block text-sm font-medium text-slate-700">
            Account Type
          </label>
          <select
            id="createType"
            value={accountType}
            onChange={(e) => setAccountType(e.target.value as AccountType)}
            className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
          >
            <option value="Savings">Savings</option>
            <option value="Current">Current</option>
          </select>
        </div>

        <div>
          <label htmlFor="createName" className="block text-sm font-medium text-slate-700">
            Customer Full Name
          </label>
          <input
            id="createName"
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="e.g., Siddharth Rao"
            required
            className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
          />
        </div>

        <div>
          <label htmlFor="createAge" className="block text-sm font-medium text-slate-700">
            Age (18 – 120)
          </label>
          <input
            id="createAge"
            type="number"
            min={18}
            max={120}
            value={age}
            onChange={(e) => setAge(e.target.value)}
            placeholder="27"
            required
            className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
          />
        </div>

        <div>
          <label htmlFor="createPhone" className="block text-sm font-medium text-slate-700">
            Phone Number
          </label>
          <input
            id="createPhone"
            type="text"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="9876543210"
            required
            className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
          />
        </div>

        <div>
          <label htmlFor="createInitDep" className="block text-sm font-medium text-slate-700">
            Initial Deposit
          </label>
          <input
            id="createInitDep"
            type="number"
            min={0}
            step="0.01"
            value={initialDeposit}
            onChange={(e) => setInitialDeposit(e.target.value)}
            placeholder="5000.00"
            required
            className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="createAddress" className="block text-sm font-medium text-slate-700">
            Residential Address
          </label>
          <input
            id="createAddress"
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="House No, Street, City, State"
            required
            className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
          />
        </div>

        <div className="flex justify-end pt-2 sm:col-span-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ---------------- 4. Balance Enquiry ---------------- */
export function BalanceEnquiryView({ onNotify }: NotifyProps) {
  const [accountNumber, setAccountNumber] = useState('');
  const [account, setAccount] = useState<Account | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await bankApi.checkBalance(Number(accountNumber));
      setAccount(res.account);
    } catch (err) {
      setAccount(null);
      onNotify('error', err instanceof Error ? err.message : 'Account not found.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Balance Enquiry</h2>
      <p className="mt-1 text-sm text-slate-500">
        Look up customer identity and real-time available balance by account number.
      </p>

      <form onSubmit={handleSubmit} className="mt-5 flex gap-3">
        <input
          type="number"
          value={accountNumber}
          onChange={(e) => setAccountNumber(e.target.value)}
          placeholder="Enter Account Number (e.g., 1001001001)"
          required
          className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
        />
        <button
          type="submit"
          disabled={loading}
          className="rounded-md bg-blue-600 px-5 py-2 text-sm font-semibold text-white whitespace-nowrap hover:bg-blue-700 disabled:opacity-60"
        >
          {loading ? 'Checking...' : 'Check Balance'}
        </button>
      </form>

      {account && (
        <div className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="text-xs text-slate-500">Account Number</div>
              <div className="mt-1 font-mono-tabular text-sm font-semibold text-slate-900">
                {account.accountNumber}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Customer Name</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">{account.name}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Account Type</div>
              <div className="mt-1 text-sm font-medium text-slate-800">{account.accountType}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Available Balance</div>
              <div className="mt-1 font-mono-tabular text-xl font-bold text-[#0B1F3A]">
                {formatAmount(account.balance)}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------------- 5. Search Account ---------------- */
export function SearchAccountView({ onNotify }: NotifyProps) {
  const [accountNumber, setAccountNumber] = useState('');
  const [account, setAccount] = useState<Account | null>(null);
  const [txns, setTxns] = useState<Transaction[]>([]);
  const [loading, setLoading] = useState(false);

  const handleSearch = async (e: FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await bankApi.searchAccount(Number(accountNumber));
      setAccount(res.account);
      setTxns(res.recentTransactions || []);
    } catch (err) {
      setAccount(null);
      setTxns([]);
      onNotify('error', err instanceof Error ? err.message : 'Account not found.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="max-w-3xl rounded-lg border border-slate-200 bg-white p-6">
        <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Search Customer Account</h2>
        <p className="mt-1 text-sm text-slate-500">
          Inspect full customer KYC record and recent transaction activity.
        </p>

        <form onSubmit={handleSearch} className="mt-5 flex gap-3">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="number"
              value={accountNumber}
              onChange={(e) => setAccountNumber(e.target.value)}
              placeholder="Enter Account Number (e.g., 1001001002)"
              required
              className="w-full rounded-md border border-slate-200 py-2 pr-3 pl-9 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="rounded-md bg-blue-600 px-5 py-2 text-sm font-semibold text-white whitespace-nowrap hover:bg-blue-700 disabled:opacity-60"
          >
            {loading ? 'Searching...' : 'Search Account'}
          </button>
        </form>

        {account && (
          <div className="mt-6 rounded-md border border-slate-200 bg-slate-50 p-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              <div>
                <div className="text-xs text-slate-500">Account Number</div>
                <div className="mt-1 font-mono-tabular text-sm font-semibold text-slate-900">
                  {account.accountNumber}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Customer Name</div>
                <div className="mt-1 text-sm font-semibold text-slate-900">{account.name}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Account Type</div>
                <div className="mt-1 text-sm font-medium text-slate-800">{account.accountType}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Age</div>
                <div className="mt-1 font-mono-tabular text-sm text-slate-900">{account.age}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Phone Number</div>
                <div className="mt-1 font-mono-tabular text-sm text-slate-900">{account.phone}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Balance</div>
                <div className="mt-1 font-mono-tabular text-base font-bold text-[#0B1F3A]">
                  {formatAmount(account.balance)}
                </div>
              </div>
              <div className="sm:col-span-2">
                <div className="text-xs text-slate-500">Address</div>
                <div className="mt-1 text-sm text-slate-900">{account.address}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Created On</div>
                <div className="mt-1 font-mono-tabular text-xs text-slate-700">
                  {account.createdAt}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {account && (
        <div className="rounded-lg border border-slate-200 bg-white">
          <div className="border-b border-slate-200 px-6 py-4">
            <h3 className="font-display text-sm font-bold text-[#0B1F3A]">
              Account Activity ({txns.length})
            </h3>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
                  <th className="px-5 py-3">Txn ID</th>
                  <th className="px-5 py-3">Type</th>
                  <th className="px-5 py-3 text-right">Amount</th>
                  <th className="px-5 py-3 text-right">Balance After</th>
                  <th className="px-5 py-3">Timestamp</th>
                  <th className="px-5 py-3">Note</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {txns.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-6 text-center text-sm text-slate-500">
                      No transactions found for this account.
                    </td>
                  </tr>
                ) : (
                  txns.map((t) => (
                    <tr key={t.transactionId} className="hover:bg-slate-50/80">
                      <td className="px-5 py-3 font-mono-tabular text-xs text-slate-700">
                        {t.transactionId}
                      </td>
                      <td className="px-5 py-3 text-xs font-semibold text-slate-900">{t.type}</td>
                      <td className="px-5 py-3 text-right font-mono-tabular text-sm font-medium text-slate-900">
                        {formatAmount(t.amount)}
                      </td>
                      <td className="px-5 py-3 text-right font-mono-tabular text-sm text-slate-600">
                        {formatAmount(t.balanceAfter)}
                      </td>
                      <td className="px-5 py-3 font-mono-tabular text-xs text-slate-500">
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
      )}
    </div>
  );
}

/* ---------------- 7. Display All Accounts ---------------- */
interface AllAccountsProps extends NotifyProps {
  onEditAccount: (accNo: number) => void;
  onDeleteAccount: (accNo: number) => void;
}

export function AllAccountsView({
  onNotify,
  onEditAccount,
  onDeleteAccount,
}: AllAccountsProps) {
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'All' | AccountType>('All');
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [loading, setLoading] = useState(true);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await bankApi.getAccounts(search, typeFilter);
      setAccounts(res.accounts);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Failed to load accounts.');
    } finally {
      setLoading(false);
    }
  }, [search, typeFilter, onNotify]);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  return (
    <div className="rounded-lg border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 px-6 py-4">
        <div>
          <h2 className="font-display text-base font-bold text-[#0B1F3A]">
            All Registered Accounts
          </h2>
          <p className="text-xs text-slate-500">
            {accounts.length} active customer records stored in accounts.csv
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search name, account no, phone..."
            className="w-60 rounded-md border border-slate-200 px-3 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
          />

          <div className="flex items-center gap-1 rounded-md bg-slate-100 p-1">
            {(['All', 'Savings', 'Current'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTypeFilter(t)}
                className={`rounded px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                  typeFilter === t
                    ? 'bg-white text-[#0B1F3A] shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-500">
              <th className="px-5 py-3">Account No</th>
              <th className="px-5 py-3">Customer Name</th>
              <th className="px-5 py-3 text-right">Age</th>
              <th className="px-5 py-3">Phone</th>
              <th className="px-5 py-3">Type</th>
              <th className="px-5 py-3 text-right">Balance</th>
              <th className="px-5 py-3">Created At</th>
              <th className="px-5 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {loading ? (
              <tr>
                <td colSpan={8} className="px-5 py-8 text-center text-sm text-slate-500">
                  Loading customer accounts...
                </td>
              </tr>
            ) : accounts.length === 0 ? (
              <tr>
                <td colSpan={8} className="px-5 py-8 text-center text-sm text-slate-500">
                  No accounts match your filter.
                </td>
              </tr>
            ) : (
              accounts.map((acc) => (
                <tr key={acc.accountNumber} className="hover:bg-slate-50/80">
                  <td className="px-5 py-3 font-mono-tabular text-xs font-medium text-slate-900">
                    {acc.accountNumber}
                  </td>
                  <td className="px-5 py-3 font-medium text-slate-900">{acc.name}</td>
                  <td className="px-5 py-3 text-right font-mono-tabular text-slate-600">
                    {acc.age}
                  </td>
                  <td className="px-5 py-3 font-mono-tabular text-xs text-slate-700">
                    {acc.phone}
                  </td>
                  <td className="px-5 py-3 text-xs font-medium text-slate-700">
                    {acc.accountType}
                  </td>
                  <td className="px-5 py-3 text-right font-mono-tabular font-semibold text-[#0B1F3A]">
                    {formatAmount(acc.balance)}
                  </td>
                  <td className="px-5 py-3 font-mono-tabular text-xs text-slate-500 whitespace-nowrap">
                    {acc.createdAt}
                  </td>
                  <td className="px-5 py-3">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onEditAccount(acc.accountNumber)}
                        className="rounded border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteAccount(acc.accountNumber)}
                        className="rounded border border-red-200 bg-red-50 px-2.5 py-1 text-xs font-medium text-red-700 whitespace-nowrap hover:bg-red-100"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------------- 8. Update Account ---------------- */
interface PrefillProps extends NotifyProps {
  initialAccountNumber?: number | null;
}

export function UpdateAccountView({ onNotify, initialAccountNumber }: PrefillProps) {
  const [lookupNo, setLookupNo] = useState(
    initialAccountNumber ? String(initialAccountNumber) : ''
  );
  const [loadedAccNo, setLoadedAccNo] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [age, setAge] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [accountType, setAccountType] = useState<AccountType>('Savings');
  const [submitting, setSubmitting] = useState(false);

  const loadAccount = useCallback(
    async (accNo: number) => {
      try {
        const res = await bankApi.searchAccount(accNo);
        const acc = res.account;
        setLoadedAccNo(acc.accountNumber);
        setName(acc.name);
        setAge(String(acc.age));
        setPhone(acc.phone);
        setAddress(acc.address);
        setAccountType(acc.accountType);
      } catch (err) {
        setLoadedAccNo(null);
        onNotify('error', err instanceof Error ? err.message : 'Account not found.');
      }
    },
    [onNotify]
  );

  useEffect(() => {
    if (initialAccountNumber) {
      setLookupNo(String(initialAccountNumber));
      loadAccount(initialAccountNumber);
    }
  }, [initialAccountNumber, loadAccount]);

  const handleLookupSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!lookupNo) return;
    await loadAccount(Number(lookupNo));
  };

  const handleUpdateSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!loadedAccNo) return;
    setSubmitting(true);
    try {
      const res = await bankApi.updateAccount(loadedAccNo, {
        name: name.trim(),
        age: Number(age),
        phone: phone.trim(),
        address: address.trim(),
        accountType,
      });
      onNotify('success', `${res.message} (${res.account.name})`);
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Update failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Update Customer Account</h2>
      <p className="mt-1 text-sm text-slate-500">
        Load an existing account by number to modify customer profile details.
      </p>

      <form onSubmit={handleLookupSubmit} className="mt-5 flex gap-3">
        <input
          type="number"
          value={lookupNo}
          onChange={(e) => setLookupNo(e.target.value)}
          placeholder="Enter Account Number"
          required
          className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
        />
        <button
          type="submit"
          className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50"
        >
          Load Account
        </button>
      </form>

      {loadedAccNo && (
        <form
          onSubmit={handleUpdateSubmit}
          className="mt-6 grid grid-cols-1 gap-5 border-t border-slate-200 pt-6 sm:grid-cols-2"
        >
          <div>
            <label htmlFor="updName" className="block text-sm font-medium text-slate-700">
              Customer Name
            </label>
            <input
              id="updName"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
            />
          </div>

          <div>
            <label htmlFor="updAge" className="block text-sm font-medium text-slate-700">
              Age
            </label>
            <input
              id="updAge"
              type="number"
              min={18}
              max={120}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              required
              className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
            />
          </div>

          <div>
            <label htmlFor="updPhone" className="block text-sm font-medium text-slate-700">
              Phone Number
            </label>
            <input
              id="updPhone"
              type="text"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
              className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
            />
          </div>

          <div>
            <label htmlFor="updType" className="block text-sm font-medium text-slate-700">
              Account Type
            </label>
            <select
              id="updType"
              value={accountType}
              onChange={(e) => setAccountType(e.target.value as AccountType)}
              className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
            >
              <option value="Savings">Savings</option>
              <option value="Current">Current</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="updAddress" className="block text-sm font-medium text-slate-700">
              Address
            </label>
            <input
              id="updAddress"
              type="text"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
              className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
            />
          </div>

          <div className="flex justify-end pt-2 sm:col-span-2">
            <button
              type="submit"
              disabled={submitting}
              className="rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? 'Saving Changes...' : 'Save Changes'}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

/* ---------------- 9. Delete Account ---------------- */
export function DeleteAccountView({ onNotify, initialAccountNumber }: PrefillProps) {
  const [lookupNo, setLookupNo] = useState(
    initialAccountNumber ? String(initialAccountNumber) : ''
  );
  const [verifiedAcc, setVerifiedAcc] = useState<Account | null>(null);
  const [deleting, setDeleting] = useState(false);

  const verifyAccount = useCallback(
    async (accNo: number) => {
      try {
        const res = await bankApi.searchAccount(accNo);
        setVerifiedAcc(res.account);
      } catch (err) {
        setVerifiedAcc(null);
        onNotify('error', err instanceof Error ? err.message : 'Account not found.');
      }
    },
    [onNotify]
  );

  useEffect(() => {
    if (initialAccountNumber) {
      setLookupNo(String(initialAccountNumber));
      verifyAccount(initialAccountNumber);
    }
  }, [initialAccountNumber, verifyAccount]);

  const handleVerifySubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!lookupNo) return;
    await verifyAccount(Number(lookupNo));
  };

  const handleConfirmDelete = async () => {
    if (!verifiedAcc) return;
    setDeleting(true);
    try {
      const res = await bankApi.deleteAccount(verifiedAcc.accountNumber);
      onNotify(
        'success',
        `Account ${res.deletedAccountNumber} (${res.deletedName}) has been deleted.`
      );
      setVerifiedAcc(null);
      setLookupNo('');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Deletion failed.');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Delete Account</h2>
      <p className="mt-1 text-sm text-slate-500">
        Verify customer details before permanently removing an account from CSV storage.
      </p>

      <form onSubmit={handleVerifySubmit} className="mt-5 flex gap-3">
        <input
          type="number"
          value={lookupNo}
          onChange={(e) => setLookupNo(e.target.value)}
          placeholder="Enter Account Number to Verify"
          required
          className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
        />
        <button
          type="submit"
          className="rounded-md border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50"
        >
          Verify Account
        </button>
      </form>

      {verifiedAcc && (
        <div className="mt-6 rounded-md border border-red-200 bg-red-50/50 p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="text-xs text-slate-500">Account Number</div>
              <div className="mt-1 font-mono-tabular text-sm font-semibold text-slate-900">
                {verifiedAcc.accountNumber}
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Customer Name</div>
              <div className="mt-1 text-sm font-semibold text-slate-900">{verifiedAcc.name}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Account Type</div>
              <div className="mt-1 text-sm text-slate-800">{verifiedAcc.accountType}</div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Closing Balance</div>
              <div className="mt-1 font-mono-tabular text-base font-bold text-slate-900">
                {formatAmount(verifiedAcc.balance)}
              </div>
            </div>
          </div>

          <div className="mt-5 flex justify-end">
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="rounded-md bg-red-700 px-5 py-2 text-sm font-semibold text-white whitespace-nowrap hover:bg-red-800 disabled:opacity-60"
            >
              {deleting ? 'Deleting...' : 'Confirm Account Deletion'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
