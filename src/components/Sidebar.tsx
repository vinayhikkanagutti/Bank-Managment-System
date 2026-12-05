import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Code2,
  CreditCard,
  History,
  Landmark,
  LayoutDashboard,
  PencilLine,
  Search,
  Trash2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type { SectionId } from '../types/bank';

interface SidebarProps {
  activeSection: SectionId;
  onSelect: (section: SectionId) => void;
  isOpen: boolean;
  onClose: () => void;
}

interface NavGroup {
  label: string;
  items: { id: SectionId; title: string; icon: typeof LayoutDashboard }[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: 'Overview',
    items: [{ id: 'dashboard', title: 'Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Account Management',
    items: [
      { id: 'create', title: 'Create Account', icon: UserPlus },
      { id: 'accounts', title: 'All Accounts', icon: Users },
      { id: 'search', title: 'Search Account', icon: Search },
      { id: 'balance', title: 'Balance Enquiry', icon: CreditCard },
      { id: 'update', title: 'Update Account', icon: PencilLine },
      { id: 'delete', title: 'Delete Account', icon: Trash2 },
    ],
  },
  {
    label: 'Transactions',
    items: [
      { id: 'deposit', title: 'Deposit Money', icon: ArrowDownLeft },
      { id: 'withdraw', title: 'Withdraw Money', icon: ArrowUpRight },
      { id: 'transfer', title: 'Money Transfer', icon: ArrowLeftRight },
      { id: 'history', title: 'Transaction History', icon: History },
    ],
  },
  {
    label: 'Case Study Codebase',
    items: [{ id: 'source', title: 'C Source & Setup', icon: Code2 }],
  },
];

export function Sidebar({ activeSection, onSelect, isOpen, onClose }: SidebarProps) {
  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-950/50 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-[264px] shrink-0 flex-col border-r border-[#163157] bg-[#0B1F3A] text-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-[#163157] px-6">
          <div className="flex items-center gap-2.5">
            <Landmark className="h-5 w-5 text-blue-400" aria-hidden="true" />
            <span className="font-display text-base font-bold tracking-tight whitespace-nowrap text-white">
              Apex Crest Bank
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-300 hover:bg-[#132D52] hover:text-white lg:hidden"
            aria-label="Close navigation menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4" aria-label="Banking Modules">
          {NAV_GROUPS.map((group) => (
            <div key={group.label} className="mb-5">
              <div className="px-3 pb-1.5 text-xs font-medium text-slate-400">
                {group.label}
              </div>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeSection === item.id;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => {
                          onSelect(item.id);
                          onClose();
                        }}
                        className={`flex w-full items-center gap-3 rounded-md px-3 py-2.5 text-left text-sm font-medium whitespace-nowrap transition-colors focus-visible:outline-2 focus-visible:outline-blue-400 ${
                          isActive
                            ? 'bg-blue-600 text-white'
                            : 'text-slate-300 hover:bg-[#132D52] hover:text-white'
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span className="truncate">{item.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>
      </aside>
    </>
  );
}
