import { useMemo, useState } from 'react';
import { Plus, Search, SearchX, UserPlus, X } from 'lucide-react';
import type { CustomerRecord, Language, TransactionRecord } from '../../types/hisabsathi';

interface CustomerKhataViewProps {
  language: Language;
  customers: CustomerRecord[];
  transactions: TransactionRecord[];
  totalCreditDue: number;
  activeCreditCount: number;
  onRecordRepayment: (customerId: string, amountPaid: number) => Promise<void>;
  onAddCustomer: (name: string, phone: string, initialDue: number) => Promise<void>;
}

export function CustomerKhataView({
  language,
  customers,
  transactions,
  totalCreditDue,
  activeCreditCount,
  onRecordRepayment,
  onAddCustomer,
}: CustomerKhataViewProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedCustomerIds, setExpandedCustomerIds] = useState<Record<string, boolean>>({});
  const [repayModalCustomer, setRepayModalCustomer] = useState<CustomerRecord | null>(null);
  const [repayAmount, setRepayAmount] = useState<string>('500');
  const [savingRepay, setSavingRepay] = useState(false);

  const [showAddCustomer, setShowAddCustomer] = useState(false);
  const [newCustomerName, setNewCustomerName] = useState('');
  const [newCustomerPhone, setNewCustomerPhone] = useState('');
  const [newCustomerDue, setNewCustomerDue] = useState('0');
  const [savingCustomer, setSavingCustomer] = useState(false);

  const filteredCustomers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const sorted = [...customers].sort((a, b) => b.creditDue - a.creditDue);
    if (!q) return sorted;
    return sorted.filter(
      (c) => c.name.toLowerCase().includes(q) || c.phone.toLowerCase().includes(q)
    );
  }, [customers, searchQuery]);

  function toggleHistory(id: string) {
    setExpandedCustomerIds((prev) => ({ ...prev, [id]: !prev[id] }));
  }

  function openRepaymentModal(customer: CustomerRecord) {
    setRepayModalCustomer(customer);
    setRepayAmount(String(Math.min(500, customer.creditDue || 500)));
  }

  async function handleSaveRepayment() {
    if (!repayModalCustomer) return;
    const numericAmount = Number(repayAmount);
    if (!numericAmount || numericAmount <= 0) return;
    setSavingRepay(true);
    try {
      await onRecordRepayment(repayModalCustomer.id, numericAmount);
      setRepayModalCustomer(null);
    } finally {
      setSavingRepay(false);
    }
  }

  async function handleAddCustomer(e: React.FormEvent) {
    e.preventDefault();
    if (!newCustomerName.trim()) return;
    setSavingCustomer(true);
    try {
      await onAddCustomer(newCustomerName, newCustomerPhone, Number(newCustomerDue) || 0);
      setNewCustomerName('');
      setNewCustomerPhone('');
      setNewCustomerDue('0');
      setShowAddCustomer(false);
    } finally {
      setSavingCustomer(false);
    }
  }

  const defaultModalCustomer =
    customers.find((c) => c.creditDue > 0) || customers[0] || null;

  return (
    <div className="flex flex-col min-h-full relative">
      {/* Top App Header */}
      <header className="bg-surface-container-lowest border-b border-outline-variant px-4 py-4 flex items-center justify-between gap-2 sticky top-0 z-20">
        <div>
          <h1 className="font-headline text-[18px] leading-6 font-semibold text-on-surface">
            {language === 'ne' ? 'ग्राहक खाता' : 'Customer Khata'}
          </h1>
          <p className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
            {language === 'ne' ? 'उधारो र भुक्तानी' : 'Credit & repayments'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => defaultModalCustomer && openRepaymentModal(defaultModalCustomer)}
          disabled={!defaultModalCustomer}
          className="inline-flex items-center gap-1 min-h-[40px] px-3.5 py-1.5 rounded-[12px] bg-primary text-on-primary font-label text-[12px] leading-4 font-semibold hover:bg-on-primary-container transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>{language === 'ne' ? 'भुक्तानी टिप्नुहोस्' : 'Record Payment'}</span>
        </button>
      </header>

      <main className="flex-1 px-4 py-4 flex flex-col gap-4 pb-24">
        {/* Total Credit Outstanding Banner */}
        <section aria-label="Total Credit Outstanding">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 shadow-sm flex items-center justify-between gap-4">
            <div>
              <p className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                {language === 'ne' ? 'कुल बाँकी उधारो' : 'Total Outstanding Credit'}
              </p>
              <p className="font-headline text-[28px] leading-[34px] font-bold text-warning tabular-nums">
                रु. {totalCreditDue.toLocaleString()}
              </p>
            </div>
            <span className="px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-[12px] leading-4 font-semibold whitespace-nowrap shrink-0">
              {activeCreditCount} {language === 'ne' ? 'सक्रिय' : 'Active'}
            </span>
          </div>
        </section>

        {/* Search & Add Customer Row */}
        <section aria-label="Search Customers" className="flex items-center gap-2">
          <label className="flex flex-col gap-1 flex-1">
            <span className="sr-only">Search customer</span>
            <div className="relative flex items-center">
              <span
                aria-hidden="true"
                className="absolute left-3.5 text-on-surface-variant pointer-events-none flex items-center"
              >
                <Search className="w-4 h-4" />
              </span>
              <input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  language === 'ne'
                    ? 'ग्राहकको नाम वा फोन खोज्नुहोस्...'
                    : 'Search customer name or phone...'
                }
                className="w-full min-h-[44px] pl-10 pr-4 py-2 rounded-[12px] bg-surface-container-lowest border border-outline-variant text-on-surface placeholder:text-on-surface-variant focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary-container font-body text-[14px]"
              />
            </div>
          </label>
          <button
            type="button"
            onClick={() => setShowAddCustomer(true)}
            aria-label="Add new customer"
            title="Add new customer"
            className="min-h-[44px] min-w-[44px] rounded-[12px] bg-surface-container-lowest border border-outline-variant text-primary hover:bg-primary-container flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <UserPlus className="w-5 h-5" aria-hidden="true" />
          </button>
        </section>

        {/* Customer List */}
        {filteredCustomers.length > 0 ? (
          <section aria-label="Customer List" className="flex flex-col gap-2">
            {filteredCustomers.map((customer) => {
              const isPaid = customer.creditDue <= 0;
              const isExpanded = Boolean(expandedCustomerIds[customer.id]);
              const customerHistory = transactions.filter(
                (t) =>
                  t.customerId === customer.id ||
                  t.customerName.toLowerCase() === customer.name.toLowerCase()
              );

              if (isPaid && !isExpanded && customerHistory.length === 0) {
                return (
                  <article
                    key={customer.id}
                    className="bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface truncate">
                        {customer.name}
                      </h2>
                      <p className="font-body text-[14px] leading-5 text-on-surface-variant truncate">
                        {customer.phone} • {customer.lastActivityLabel}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="font-title text-[16px] leading-[22px] font-semibold text-success tabular-nums">
                        रु. 0
                      </p>
                      <span className="inline-block px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[12px] leading-4 font-semibold">
                        Paid
                      </span>
                    </div>
                  </article>
                );
              }

              return (
                <article
                  key={customer.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 flex flex-col gap-2.5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface truncate">
                        {customer.name}
                      </h2>
                      <p className="font-body text-[14px] leading-5 text-on-surface-variant truncate">
                        {customer.phone} • {customer.lastActivityLabel}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p
                        className={`font-title text-[16px] leading-[22px] font-semibold tabular-nums ${
                          isPaid ? 'text-success' : 'text-warning'
                        }`}
                      >
                        रु. {customer.creditDue.toLocaleString()}
                      </p>
                      {isPaid ? (
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-success-container text-on-success-container font-label text-[12px] leading-4 font-semibold">
                          Paid
                        </span>
                      ) : (
                        <span className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                          Due
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 pt-2 border-t border-outline-variant">
                    {!isPaid && (
                      <button
                        type="button"
                        onClick={() => openRepaymentModal(customer)}
                        className="flex-1 min-h-[40px] px-3 rounded-[12px] bg-primary-container text-on-primary-container font-label text-[12px] leading-4 font-semibold hover:bg-primary hover:text-on-primary transition-colors cursor-pointer"
                      >
                        {language === 'ne' ? 'भुक्तानी लिनुहोस्' : 'Receive Payment'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => toggleHistory(customer.id)}
                      className={`${
                        isPaid ? 'flex-1' : ''
                      } min-h-[40px] px-4 rounded-[12px] border border-outline-variant text-on-surface font-label text-[12px] leading-4 font-semibold hover:bg-surface-container-low transition-colors cursor-pointer`}
                    >
                      {isExpanded ? 'Hide History' : 'History'}
                    </button>
                  </div>

                  {/* Expandable Credit History */}
                  {isExpanded && (
                    <div className="bg-surface-container-low rounded-[12px] p-3 flex flex-col gap-2">
                      {customerHistory.length > 0 ? (
                        customerHistory.map((h) => (
                          <div
                            key={h.id}
                            className="flex items-center justify-between text-[13px] leading-5 border-b last:border-b-0 border-outline-variant/60 pb-1.5 last:pb-0"
                          >
                            <div className="min-w-0">
                              <p className="text-on-surface font-medium truncate">
                                {h.itemsSummary}
                              </p>
                              <p className="text-[11px] text-on-surface-variant">{h.timeLabel}</p>
                            </div>
                            <span
                              className={`font-semibold tabular-nums shrink-0 ${
                                h.type === 'repayment' ? 'text-success' : 'text-warning'
                              }`}
                            >
                              {h.type === 'repayment' ? '- ' : ''}रु. {h.amount.toLocaleString()}
                            </span>
                          </div>
                        ))
                      ) : (
                        <div className="flex justify-between text-[13px] text-on-surface-variant">
                          <span>Opening credit balance</span>
                          <span className="tabular-nums">
                            रु. {customer.creditDue.toLocaleString()}
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              );
            })}
          </section>
        ) : (
          <div className="bg-surface-container-lowest border border-outline-variant rounded-[16px] p-6 text-center flex flex-col items-center gap-2">
            <SearchX className="w-8 h-8 text-on-surface-variant" aria-hidden="true" />
            <p className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
              No customer found
            </p>
            <p className="font-body text-[14px] leading-5 text-on-surface-variant">
              Try another name or use HisabSathi AI Voice to add a new customer.
            </p>
          </div>
        )}
      </main>

      {/* Partial / Full Repayment Modal */}
      {repayModalCustomer && (
        <div
          className="fixed inset-0 bg-on-surface/40 z-50 flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="repayment-modal-title"
        >
          <div className="bg-surface-container-lowest rounded-[24px] p-6 w-full max-w-[360px] flex flex-col gap-4 shadow-lg border border-outline-variant">
            <div className="flex items-center justify-between">
              <h2
                id="repayment-modal-title"
                className="font-headline text-[18px] leading-6 font-semibold text-on-surface"
              >
                Record Repayment
              </h2>
              <button
                type="button"
                onClick={() => setRepayModalCustomer(null)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface hover:bg-surface-container cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <p className="font-body text-[14px] leading-5 text-on-surface-variant">
              Customer: <strong className="text-on-surface">{repayModalCustomer.name}</strong>{' '}
              (Due: रु. {repayModalCustomer.creditDue.toLocaleString()})
            </p>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] leading-4 font-semibold text-on-surface">
                Amount Received (रु.)
              </span>
              <input
                type="number"
                min={1}
                value={repayAmount}
                onChange={(e) => setRepayAmount(e.target.value)}
                className="w-full min-h-[44px] px-4 rounded-[12px] bg-surface-container-lowest border border-outline-variant text-on-surface font-body text-[16px] tabular-nums focus:border-primary focus:outline-none"
              />
            </label>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => setRepayAmount(String(repayModalCustomer.creditDue))}
                className="flex-1 min-h-[44px] px-3 rounded-[12px] border border-outline-variant text-primary font-label text-[12px] leading-4 font-semibold hover:bg-surface-container-low cursor-pointer"
              >
                Full Amount
              </button>
              <button
                type="button"
                onClick={handleSaveRepayment}
                disabled={savingRepay || Number(repayAmount) <= 0}
                className="flex-1 min-h-[44px] px-4 rounded-[12px] bg-primary text-on-primary font-label text-[14px] leading-5 font-semibold hover:bg-on-primary-container cursor-pointer disabled:opacity-50"
              >
                {savingRepay ? 'Saving...' : 'Save Payment'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add Customer Modal */}
      {showAddCustomer && (
        <div
          className="fixed inset-0 bg-on-surface/40 z-50 flex items-end sm:items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-customer-title"
        >
          <form
            onSubmit={handleAddCustomer}
            className="bg-surface-container-lowest rounded-[24px] p-6 w-full max-w-[360px] flex flex-col gap-4 shadow-lg border border-outline-variant"
          >
            <div className="flex items-center justify-between">
              <h2
                id="add-customer-title"
                className="font-headline text-[18px] leading-6 font-semibold text-on-surface"
              >
                Add Khata Customer
              </h2>
              <button
                type="button"
                onClick={() => setShowAddCustomer(false)}
                aria-label="Close modal"
                className="w-9 h-9 rounded-full bg-surface-container-low flex items-center justify-center text-on-surface cursor-pointer"
              >
                <X className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold text-on-surface">
                Customer Name
              </span>
              <input
                type="text"
                required
                value={newCustomerName}
                onChange={(e) => setNewCustomerName(e.target.value)}
                placeholder="e.g., Laxmi Adhikari"
                className="w-full min-h-[44px] px-3.5 rounded-[12px] border border-outline-variant bg-surface-container-lowest text-[14px] focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold text-on-surface">
                Phone Number
              </span>
              <input
                type="tel"
                value={newCustomerPhone}
                onChange={(e) => setNewCustomerPhone(e.target.value)}
                placeholder="9841-000000"
                className="w-full min-h-[44px] px-3.5 rounded-[12px] border border-outline-variant bg-surface-container-lowest text-[14px] focus:border-primary focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-[12px] font-semibold text-on-surface">
                Opening Udharo Due (रु.)
              </span>
              <input
                type="number"
                min={0}
                value={newCustomerDue}
                onChange={(e) => setNewCustomerDue(e.target.value)}
                className="w-full min-h-[44px] px-3.5 rounded-[12px] border border-outline-variant bg-surface-container-lowest text-[14px] tabular-nums focus:border-primary focus:outline-none"
              />
            </label>
            <button
              type="submit"
              disabled={savingCustomer}
              className="w-full min-h-[44px] rounded-[12px] bg-primary text-on-primary font-label text-[14px] font-semibold hover:bg-on-primary-container cursor-pointer disabled:opacity-50"
            >
              {savingCustomer ? 'Adding...' : 'Save Customer'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
