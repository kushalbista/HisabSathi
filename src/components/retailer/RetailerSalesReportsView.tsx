import { useMemo, useState } from 'react';
import { Download, Plus, Receipt, TrendingUp, X } from 'lucide-react';
import type {
  Language,
  ParsedTransactionDraft,
  RecordedProductRecord,
  TransactionRecord,
  TransactionType,
} from '../../types/hisabsathi';

interface RetailerSalesViewProps {
  language: Language;
  transactions: TransactionRecord[];
  onRecordEntry: (draft: ParsedTransactionDraft, source: 'voice' | 'manual') => Promise<void>;
}

export function RetailerSalesView({
  language,
  transactions,
  onRecordEntry,
}: RetailerSalesViewProps) {
  const [filter, setFilter] = useState<'all' | 'sales' | 'expenses'>('all');
  const [showAddModal, setShowAddModal] = useState(false);
  const [entryType, setEntryType] = useState<TransactionType>('cash_sale');
  const [customerOrNote, setCustomerOrNote] = useState('');
  const [amount, setAmount] = useState('');
  const [itemsSummary, setItemsSummary] = useState('');
  const [saving, setSaving] = useState(false);

  const filteredTransactions = useMemo(() => {
    if (filter === 'sales') {
      return transactions.filter((t) => t.type === 'cash_sale' || t.type === 'credit_sale');
    }
    if (filter === 'expenses') {
      return transactions.filter((t) => t.type === 'expense' || t.type === 'purchase');
    }
    return transactions;
  }, [filter, transactions]);

  async function handleSaveEntry(e: React.FormEvent) {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!numAmount || numAmount <= 0) return;
    setSaving(true);
    try {
      await onRecordEntry(
        {
          customerName:
            customerOrNote.trim() ||
            (entryType === 'expense'
              ? 'Shop Expense'
              : entryType === 'purchase'
                ? 'Wholesale Supplier'
                : 'Walk-in Counter'),
          transactionType: entryType,
          amount: numAmount,
          receivedAmount: entryType === 'cash_sale' || entryType === 'repayment' ? numAmount : 0,
          itemsSummary: itemsSummary.trim() || 'Manual entry',
          productName: '',
          quantitySold: 0,
          unitLabel: '',
          assistantReply: '',
        },
        'manual'
      );
      setCustomerOrNote('');
      setAmount('');
      setItemsSummary('');
      setShowAddModal(false);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="flex flex-col min-h-full">
      <header className="bg-surface-container-lowest border-b border-outline-variant px-4 py-4 flex items-center justify-between gap-2 sticky top-0 z-20">
        <div>
          <h1 className="font-headline text-[18px] leading-6 font-semibold text-on-surface">
            {language === 'ne' ? 'बिक्री र खर्च' : 'Sales & Ledger'}
          </h1>
          <p className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
            {language === 'ne' ? 'दैनिक कारोबार सूची' : 'Daily sales, expenses & purchases'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center gap-1 min-h-[40px] px-3.5 py-1.5 rounded-[12px] bg-primary text-on-primary font-label text-[12px] leading-4 font-semibold hover:bg-on-primary-container transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{language === 'ne' ? 'नयाँ टिप्नुहोस्' : 'Add Entry'}</span>
        </button>
      </header>

      <main className="flex-1 px-4 py-4 flex flex-col gap-4 pb-24">
        {/* Segmented Filter */}
        <div className="grid grid-cols-3 gap-1 p-1 bg-surface-container rounded-[12px]">
          {(
            [
              { id: 'all', label: language === 'ne' ? 'सबै' : 'All' },
              { id: 'sales', label: language === 'ne' ? 'बिक्री' : 'Sales' },
              { id: 'expenses', label: language === 'ne' ? 'खर्च/खरिद' : 'Expenses' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`min-h-[38px] rounded-[10px] font-label text-[12px] font-semibold transition-colors cursor-pointer ${
                filter === tab.id
                  ? 'bg-surface-container-lowest text-on-surface shadow-sm'
                  : 'text-on-surface-variant hover:text-on-surface'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Entries List */}
        <section className="flex flex-col gap-2">
          {filteredTransactions.map((tx) => {
            const isIncome = tx.type === 'cash_sale' || tx.type === 'repayment';
            const isCredit = tx.type === 'credit_sale';
            return (
              <article
                key={tx.id}
                className="bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-title text-[15px] leading-[21px] font-semibold text-on-surface truncate">
                    {tx.customerName}
                  </p>
                  <p className="font-body text-[13px] leading-5 text-on-surface-variant truncate">
                    {tx.timeLabel} • {tx.itemsSummary}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <p
                    className={`font-title text-[15px] font-semibold tabular-nums ${
                      isIncome ? 'text-success' : isCredit ? 'text-warning' : 'text-on-surface'
                    }`}
                  >
                    {isIncome ? '+ ' : ''}रु. {tx.amount.toLocaleString()}
                  </p>
                  <span className="font-label text-[11px] font-semibold text-on-surface-variant">
                    {tx.type.replace('_', ' ')}
                  </span>
                </div>
              </article>
            );
          })}
        </section>
      </main>

      {showAddModal && (
        <div
          className="fixed inset-0 bg-on-surface/40 z-50 flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveEntry}
            className="bg-surface-container-lowest rounded-[24px] p-6 w-full max-w-[360px] flex flex-col gap-4 shadow-lg border border-outline-variant"
          >
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-[18px] font-semibold text-on-surface">
                Record Manual Entry
              </h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold text-on-surface">
                Entry Type
              </span>
              <select
                value={entryType}
                onChange={(e) => setEntryType(e.target.value as TransactionType)}
                className="w-full min-h-[44px] px-3.5 rounded-[12px] border border-outline-variant bg-surface-container-lowest text-[14px]"
              >
                <option value="cash_sale">Cash Sale</option>
                <option value="credit_sale">Credit Sale (Udharo)</option>
                <option value="expense">Shop Expense</option>
                <option value="purchase">Wholesale Purchase</option>
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold text-on-surface">
                Party / Title
              </span>
              <input
                type="text"
                value={customerOrNote}
                onChange={(e) => setCustomerOrNote(e.target.value)}
                placeholder="e.g., Walk-in Customer or Tea/Delivery"
                className="w-full min-h-[44px] px-3.5 rounded-[12px] border border-outline-variant bg-surface-container-lowest text-[14px]"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold text-on-surface">
                Amount (रु.)
              </span>
              <input
                type="number"
                required
                min={1}
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="500"
                className="w-full min-h-[44px] px-3.5 rounded-[12px] border border-outline-variant bg-surface-container-lowest text-[14px] tabular-nums"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold text-on-surface">
                Items / Notes
              </span>
              <input
                type="text"
                value={itemsSummary}
                onChange={(e) => setItemsSummary(e.target.value)}
                placeholder="e.g., Sugar 2kg, Tea pack"
                className="w-full min-h-[44px] px-3.5 rounded-[12px] border border-outline-variant bg-surface-container-lowest text-[14px]"
              />
            </label>
            <button
              type="submit"
              disabled={saving}
              className="w-full min-h-[44px] rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-on-primary-container cursor-pointer disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Entry'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

interface RetailerReportsViewProps {
  language: Language;
  metrics: {
    todaySalesTotal: number;
    totalCreditDue: number;
    todayExpensesTotal: number;
    todayPurchasesTotal: number;
  };
  products: RecordedProductRecord[];
  transactions: TransactionRecord[];
}

export function RetailerReportsView({
  language,
  metrics,
  products,
  transactions,
}: RetailerReportsViewProps) {
  const cashCollected = useMemo(
    () =>
      transactions
        .filter((t) => t.timeLabel.toLowerCase().startsWith('today'))
        .reduce((sum, t) => sum + t.receivedAmount, 0),
    [transactions]
  );

  function handleExportCsv() {
    const headers = ['Time', 'Party', 'Type', 'Amount (NPR)', 'Received (NPR)', 'Summary'];
    const rows = transactions.map((t) => [
      `"${t.timeLabel}"`,
      `"${t.customerName}"`,
      t.type,
      t.amount,
      t.receivedAmount,
      `"${t.itemsSummary}"`,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'hisabsathi-retailer-ledger.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-col min-h-full">
      <header className="bg-surface-container-lowest border-b border-outline-variant px-4 py-4 flex items-center justify-between gap-2 sticky top-0 z-20">
        <div>
          <h1 className="font-headline text-[18px] leading-6 font-semibold text-on-surface">
            {language === 'ne' ? 'दैनिक रिपोर्ट' : 'Store Reports'}
          </h1>
          <p className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
            {language === 'ne' ? 'नगद र उधारो सारांश' : 'Daily cashflow & sales summary'}
          </p>
        </div>
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-1.5 rounded-[12px] bg-primary text-on-primary font-label text-[12px] font-semibold hover:bg-on-primary-container transition-colors cursor-pointer"
        >
          <Download className="w-4 h-4" aria-hidden="true" />
          <span>Export CSV</span>
        </button>
      </header>

      <main className="flex-1 px-4 py-4 flex flex-col gap-4 pb-24">
        <div className="bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="font-label text-[13px] font-semibold text-on-surface-variant">
              Today&apos;s Recorded Sales
            </span>
            <span className="font-headline text-[18px] font-bold text-on-surface tabular-nums">
              रु. {metrics.todaySalesTotal.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-label text-[13px] font-semibold text-on-surface-variant">
              Cash Collected Today (Sales + Khata)
            </span>
            <span className="font-headline text-[18px] font-bold text-success tabular-nums">
              रु. {cashCollected.toLocaleString()}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="font-label text-[13px] font-semibold text-on-surface-variant">
              Expenses + Purchases
            </span>
            <span className="font-headline text-[18px] font-bold text-on-surface tabular-nums">
              रु. {(metrics.todayExpensesTotal + metrics.todayPurchasesTotal).toLocaleString()}
            </span>
          </div>
          <div className="pt-2 border-t border-outline-variant flex items-center justify-between">
            <span className="font-label text-[13px] font-semibold text-warning">
              Total Outstanding Customer Udharo
            </span>
            <span className="font-headline text-[18px] font-bold text-warning tabular-nums">
              रु. {metrics.totalCreditDue.toLocaleString()}
            </span>
          </div>
        </div>

        <section className="bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 flex flex-col gap-3">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" aria-hidden="true" />
            <h2 className="font-title text-[16px] font-semibold text-on-surface">
              Recorded Product Breakdown
            </h2>
          </div>
          <div className="flex flex-col gap-2.5">
            {products.map((p) => {
              const maxAmount = Math.max(...products.map((x) => x.totalAmount), 1);
              const pct = Math.round((p.totalAmount / maxAmount) * 100);
              return (
                <div key={p.id} className="flex flex-col gap-1">
                  <div className="flex justify-between text-[13px]">
                    <span className="font-medium text-on-surface truncate">{p.name}</span>
                    <span className="font-semibold text-on-surface tabular-nums shrink-0">
                      रु. {p.totalAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-surface-container rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="bg-primary-container/60 border border-outline-variant rounded-[16px] p-4 flex items-start gap-2.5">
          <Receipt className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
          <p className="font-body text-[13px] leading-5 text-on-surface-variant">
            All figures reflect recorded entries in your Kirana Khata. Individual customer names and
            phone numbers remain private to your store.
          </p>
        </section>
      </main>
    </div>
  );
}
