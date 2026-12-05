import { useState, type FormEvent } from 'react';
import { bankApi, formatAmount } from '../lib/api';
import type { Account } from '../types/bank';

interface OperationProps {
  onNotify: (type: 'success' | 'error', message: string) => void;
}

/* ---------------- 2. Deposit Money ---------------- */
export function DepositView({ onNotify }: OperationProps) {
  const [accountNumber, setAccountNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [previewAcc, setPreviewAcc] = useState<Account | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLookup = async () => {
    const num = Number(accountNumber);
    if (!num) return;
    try {
      const res = await bankApi.checkBalance(num);
      setPreviewAcc(res.account);
    } catch {
      setPreviewAcc(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await bankApi.depositMoney({
        accountNumber: Number(accountNumber),
        amount: Number(amount),
        note: note.trim() || undefined,
      });
      setPreviewAcc(res.account);
      onNotify(
        'success',
        `Deposited ${formatAmount(Number(amount))} to ${res.account.name}. New balance: ${formatAmount(res.account.balance)}.`
      );
      setAmount('');
      setNote('');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Deposit failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Deposit Money</h2>
      <p className="mt-1 text-sm text-slate-500">
        Credit funds to an active customer account and log the transaction in CSV storage.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="depositAcc" className="block text-sm font-medium text-slate-700">
              Account Number
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="depositAcc"
                type="number"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                onBlur={handleLookup}
                placeholder="1001001001"
                required
                className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
              />
              <button
                type="button"
                onClick={handleLookup}
                className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50"
              >
                Verify
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="depositAmt" className="block text-sm font-medium text-slate-700">
              Deposit Amount
            </label>
            <input
              id="depositAmt"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="2500.00"
              required
              className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
            />
          </div>
        </div>

        {previewAcc && (
          <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
            <span className="font-semibold text-slate-900">{previewAcc.name}</span>
            <span className="mx-2 text-slate-400">·</span>
            <span>{previewAcc.accountType}</span>
            <span className="mx-2 text-slate-400">·</span>
            <span>
              Available Balance:{' '}
              <strong className="font-mono-tabular text-[#0B1F3A]">
                {formatAmount(previewAcc.balance)}
              </strong>
            </span>
          </div>
        )}

        <div>
          <label htmlFor="depositNote" className="block text-sm font-medium text-slate-700">
            Reference Note (Optional)
          </label>
          <input
            id="depositNote"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Counter cash deposit"
            className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? 'Processing...' : 'Process Deposit'}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ---------------- 3. Withdraw Money ---------------- */
export function WithdrawView({ onNotify }: OperationProps) {
  const [accountNumber, setAccountNumber] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [previewAcc, setPreviewAcc] = useState<Account | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLookup = async () => {
    const num = Number(accountNumber);
    if (!num) return;
    try {
      const res = await bankApi.checkBalance(num);
      setPreviewAcc(res.account);
    } catch {
      setPreviewAcc(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await bankApi.withdrawMoney({
        accountNumber: Number(accountNumber),
        amount: Number(amount),
        note: note.trim() || undefined,
      });
      setPreviewAcc(res.account);
      onNotify(
        'success',
        `Withdrawn ${formatAmount(Number(amount))} from ${res.account.name}. Remaining balance: ${formatAmount(res.account.balance)}.`
      );
      setAmount('');
      setNote('');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Withdrawal failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Withdraw Money</h2>
      <p className="mt-1 text-sm text-slate-500">
        Validate available funds and debit an account safely without overdrafts.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="withdrawAcc" className="block text-sm font-medium text-slate-700">
              Account Number
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="withdrawAcc"
                type="number"
                value={accountNumber}
                onChange={(e) => setAccountNumber(e.target.value)}
                onBlur={handleLookup}
                placeholder="1001001001"
                required
                className="w-full rounded-md border border-slate-200 px-3 py-2 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
              />
              <button
                type="button"
                onClick={handleLookup}
                className="rounded-md border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 whitespace-nowrap hover:bg-slate-50"
              >
                Verify
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="withdrawAmt" className="block text-sm font-medium text-slate-700">
              Withdrawal Amount
            </label>
            <input
              id="withdrawAmt"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="1000.00"
              required
              className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
            />
          </div>
        </div>

        {previewAcc && (
          <div className="rounded-md border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
            <span className="font-semibold text-slate-900">{previewAcc.name}</span>
            <span className="mx-2 text-slate-400">·</span>
            <span>{previewAcc.accountType}</span>
            <span className="mx-2 text-slate-400">·</span>
            <span>
              Available Balance:{' '}
              <strong className="font-mono-tabular text-[#0B1F3A]">
                {formatAmount(previewAcc.balance)}
              </strong>
            </span>
          </div>
        )}

        <div>
          <label htmlFor="withdrawNote" className="block text-sm font-medium text-slate-700">
            Reference Note (Optional)
          </label>
          <input
            id="withdrawNote"
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="ATM / Branch cash withdrawal"
            className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
          />
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? 'Processing...' : 'Process Withdrawal'}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ---------------- 6. Money Transfer ---------------- */
export function TransferView({ onNotify }: OperationProps) {
  const [sender, setSender] = useState('');
  const [receiver, setReceiver] = useState('');
  const [amount, setAmount] = useState('');
  const [note, setNote] = useState('');
  const [senderAcc, setSenderAcc] = useState<Account | null>(null);
  const [receiverAcc, setReceiverAcc] = useState<Account | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const lookupAccount = async (accNo: string, setter: (acc: Account | null) => void) => {
    const num = Number(accNo);
    if (!num) {
      setter(null);
      return;
    }
    try {
      const res = await bankApi.checkBalance(num);
      setter(res.account);
    } catch {
      setter(null);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await bankApi.transferMoney({
        senderAccountNumber: Number(sender),
        receiverAccountNumber: Number(receiver),
        amount: Number(amount),
        note: note.trim() || undefined,
      });
      setSenderAcc(res.sender);
      setReceiverAcc(res.receiver);
      onNotify(
        'success',
        `Transferred ${formatAmount(Number(amount))} from ${res.sender.name} to ${res.receiver.name}.`
      );
      setAmount('');
      setNote('');
    } catch (err) {
      onNotify('error', err instanceof Error ? err.message : 'Transfer failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl rounded-lg border border-slate-200 bg-white p-6">
      <h2 className="font-display text-lg font-bold text-[#0B1F3A]">Money Transfer</h2>
      <p className="mt-1 text-sm text-slate-500">
        Transfer funds securely between two distinct verified accounts.
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-5">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="transferSender" className="block text-sm font-medium text-slate-700">
              Sender Account Number
            </label>
            <input
              id="transferSender"
              type="number"
              value={sender}
              onChange={(e) => setSender(e.target.value)}
              onBlur={() => lookupAccount(sender, setSenderAcc)}
              placeholder="1001001002"
              required
              className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
            />
            {senderAcc && (
              <div className="mt-1.5 text-xs text-slate-600">
                {senderAcc.name} · Bal:{' '}
                <span className="font-mono-tabular font-semibold">
                  {formatAmount(senderAcc.balance)}
                </span>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="transferReceiver" className="block text-sm font-medium text-slate-700">
              Receiver Account Number
            </label>
            <input
              id="transferReceiver"
              type="number"
              value={receiver}
              onChange={(e) => setReceiver(e.target.value)}
              onBlur={() => lookupAccount(receiver, setReceiverAcc)}
              placeholder="1001001003"
              required
              className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
            />
            {receiverAcc && (
              <div className="mt-1.5 text-xs text-slate-600">
                {receiverAcc.name} · {receiverAcc.accountType}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="transferAmount" className="block text-sm font-medium text-slate-700">
              Transfer Amount
            </label>
            <input
              id="transferAmount"
              type="number"
              min="0.01"
              step="0.01"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              placeholder="1500.00"
              required
              className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 font-mono-tabular text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
            />
          </div>

          <div>
            <label htmlFor="transferNote" className="block text-sm font-medium text-slate-700">
              Remarks (Optional)
            </label>
            <input
              id="transferNote"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="Invoice / family transfer"
              className="mt-1.5 w-full rounded-md border border-slate-200 px-3 py-2 text-sm focus-visible:outline-2 focus-visible:outline-blue-600"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={submitting}
            className="rounded-md bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-blue-700 disabled:opacity-60"
          >
            {submitting ? 'Transferring...' : 'Transfer Funds'}
          </button>
        </div>
      </form>
    </div>
  );
}
