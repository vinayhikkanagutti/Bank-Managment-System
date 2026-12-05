import { Menu, Plus, X } from 'lucide-react';
import { useCallback, useState } from 'react';
import {
  AllAccountsView,
  BalanceEnquiryView,
  CreateAccountView,
  DeleteAccountView,
  SearchAccountView,
  UpdateAccountView,
} from './components/AccountOperations';
import { DashboardView } from './components/DashboardView';
import { ProjectSourceView } from './components/ProjectSourceView';
import { Sidebar } from './components/Sidebar';
import { TransactionHistoryView } from './components/TransactionHistoryView';
import { DepositView, TransferView, WithdrawView } from './components/TransactionOperations';
import type { SectionId, ToastNotification } from './types/bank';

const SECTION_TITLES: Record<SectionId, string> = {
  dashboard: 'Dashboard',
  create: 'Create Account',
  deposit: 'Deposit Money',
  withdraw: 'Withdraw Money',
  balance: 'Balance Enquiry',
  search: 'Search Account',
  transfer: 'Money Transfer',
  accounts: 'All Accounts',
  update: 'Update Account',
  delete: 'Delete Account',
  history: 'Transaction History',
  source: 'C Source & Setup',
};

export default function App() {
  const [activeSection, setActiveSection] = useState<SectionId>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [prefillAccountNo, setPrefillAccountNo] = useState<number | null>(null);
  const [toasts, setToasts] = useState<ToastNotification[]>([]);

  const notify = useCallback((type: 'success' | 'error', message: string) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const handleNavigate = useCallback((section: SectionId) => {
    if (section !== 'update' && section !== 'delete') {
      setPrefillAccountNo(null);
    }
    setActiveSection(section);
  }, []);

  const handleEditFromTable = useCallback((accNo: number) => {
    setPrefillAccountNo(accNo);
    setActiveSection('update');
  }, []);

  const handleDeleteFromTable = useCallback((accNo: number) => {
    setPrefillAccountNo(accNo);
    setActiveSection('delete');
  }, []);

  return (
    <div className="flex min-h-screen bg-slate-50 text-slate-900">
      <Sidebar
        activeSection={activeSection}
        onSelect={handleNavigate}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Clean Top Bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-6 border-b border-slate-200 bg-white px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="rounded-md border border-slate-200 p-2 text-slate-700 hover:bg-slate-50 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <span className="hidden sm:inline">Bank Management</span>
              <span className="hidden sm:inline text-slate-300">/</span>
              <h1 className="font-display text-sm font-semibold text-[#0B1F3A] sm:text-base">
                {SECTION_TITLES[activeSection]}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleNavigate('create')}
              className="inline-flex items-center gap-1.5 rounded-md bg-blue-600 px-4 py-2 text-xs font-semibold text-white whitespace-nowrap transition-colors hover:bg-blue-700"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              New Account
            </button>
          </div>
        </header>

        {/* Main Workspace */}
        <main className="mx-auto w-full max-w-[1280px] flex-1 p-5 sm:p-7">
          {activeSection === 'dashboard' && (
            <DashboardView onNavigate={handleNavigate} onNotify={notify} />
          )}
          {activeSection === 'create' && <CreateAccountView onNotify={notify} />}
          {activeSection === 'deposit' && <DepositView onNotify={notify} />}
          {activeSection === 'withdraw' && <WithdrawView onNotify={notify} />}
          {activeSection === 'balance' && <BalanceEnquiryView onNotify={notify} />}
          {activeSection === 'search' && <SearchAccountView onNotify={notify} />}
          {activeSection === 'transfer' && <TransferView onNotify={notify} />}
          {activeSection === 'accounts' && (
            <AllAccountsView
              onNotify={notify}
              onEditAccount={handleEditFromTable}
              onDeleteAccount={handleDeleteFromTable}
            />
          )}
          {activeSection === 'update' && (
            <UpdateAccountView onNotify={notify} initialAccountNumber={prefillAccountNo} />
          )}
          {activeSection === 'delete' && (
            <DeleteAccountView onNotify={notify} initialAccountNumber={prefillAccountNo} />
          )}
          {activeSection === 'history' && <TransactionHistoryView onNotify={notify} />}
          {activeSection === 'source' && <ProjectSourceView onNotify={notify} />}
        </main>
      </div>

      {/* Interactive Toast Notifications */}
      <div
        className="fixed right-6 bottom-6 z-50 flex max-w-sm flex-col gap-2.5"
        aria-live="polite"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm shadow-lg ${
              toast.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                : 'border-red-200 bg-red-50 text-red-800'
            }`}
          >
            <span>{toast.message}</span>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((t) => t.id !== toast.id))}
              className="shrink-0 rounded p-0.5 opacity-70 hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
