import { useState } from 'react';
import {
  Banknote,
  BookOpen,
  Mic,
  Receipt,
  RefreshCw,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
  UserCheck,
} from 'lucide-react';
import type {
  Language,
  RecordedProductRecord,
  RetailerTab,
  StoreProfile,
  TransactionRecord,
} from '../../types/hisabsathi';

interface RetailerHomeViewProps {
  profile: StoreProfile;
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onNavigate: (tab: RetailerTab) => void;
  metrics: {
    todaySalesTotal: number;
    todaySalesEntriesCount: number;
    totalCreditDue: number;
    activeCreditCount: number;
    todayExpensesTotal: number;
    todayPurchasesTotal: number;
    todayPurchasesCount: number;
  };
  products: RecordedProductRecord[];
  transactions: TransactionRecord[];
}

const COPY = {
  en: {
    greetingPrefix: 'Namaste,',
    aiEyebrow: 'HisabSathi AI Voice',
    aiTitle: 'Speak to record a sale or udharo',
    aiExample: '"आज रामले १५०० को सामान लग्यो"',
    salesLabel: "Today's Sales",
    entriesWord: 'entries',
    creditLabel: 'Credit Due',
    customersWord: 'customers',
    expenseLabel: "Today's Expenses",
    expenseNote: 'Tea, delivery',
    purchaseLabel: 'Purchases',
    suppliersWord: 'suppliers',
    insightTitle: 'Simple Business Insight',
    insightDefault:
      'Your recorded sales are रु. 2,100 higher than yesterday. Cooking oil and noodles were your most recorded items today.',
    productsHeading: 'Recorded Products Today',
    recordedSalesTag: 'Recorded Sales',
    recordedSalesPrefix: 'Recorded Sales:',
    recentHeading: 'Recent Transactions',
    viewKhata: 'View Khata',
    udharoLabel: 'Udharo',
    receivedLabel: 'Received',
    cashLabel: 'Cash',
    expenseTag: 'Expense',
    purchaseTag: 'Purchase',
  },
  ne: {
    greetingPrefix: 'नमस्ते,',
    aiEyebrow: 'हिसाबसाथी एआई आवाज',
    aiTitle: 'बिक्री वा उधारो टिप्न बोल्नुहोस्',
    aiExample: '"आज रामले १५०० को सामान लग्यो"',
    salesLabel: 'आजको बिक्री',
    entriesWord: 'कारोबार',
    creditLabel: 'बाँकी उधारो',
    customersWord: 'ग्राहक',
    expenseLabel: 'आजको खर्च',
    expenseNote: 'चिया, डेलिभरी',
    purchaseLabel: 'खरिद खर्च',
    suppliersWord: 'सप्लायर',
    insightTitle: 'सजिलो व्यापार सुझाव',
    insightDefault:
      'आजको रेकर्ड गरिएको बिक्री हिजोभन्दा रु. २,१०० ले बढी छ। तेल र चाउचाउ आज सबैभन्दा धेरै बिक्री भए।',
    productsHeading: 'आज रेकर्ड भएका बिक्री सामान',
    recordedSalesTag: 'रेकर्ड बिक्री',
    recordedSalesPrefix: 'रेकर्ड बिक्री:',
    recentHeading: 'हालका कारोबारहरू',
    viewKhata: 'खाता हेर्नुहोस्',
    udharoLabel: 'उधारो',
    receivedLabel: 'प्राप्त',
    cashLabel: 'नगद',
    expenseTag: 'खर्च',
    purchaseTag: 'खरिद',
  },
};

export function RetailerHomeView({
  profile,
  language,
  onLanguageChange,
  onNavigate,
  metrics,
  products,
  transactions,
}: RetailerHomeViewProps) {
  const c = COPY[language];
  const [aiInsight, setAiInsight] = useState<string | null>(null);
  const [loadingInsight, setLoadingInsight] = useState(false);

  const recentList = transactions.slice(0, 4);
  const displayProducts = products.slice(0, 4);

  async function refreshInsight() {
    setLoadingInsight(true);
    try {
      const res = await fetch('/api/ai/business-insight', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          summary: {
            todaySalesTotal: metrics.todaySalesTotal,
            totalCreditDue: metrics.totalCreditDue,
            activeCreditCustomers: metrics.activeCreditCount,
            todayExpensesTotal: metrics.todayExpensesTotal,
            topProducts: products.slice(0, 3).map((p) => `${p.name} (रु. ${p.totalAmount})`),
          },
        }),
      });
      if (res.ok) {
        const data = await res.json();
        if (data.insight) {
          setAiInsight(data.insight);
        }
      }
    } catch {
      // Keep current insight if network fails
    } finally {
      setLoadingInsight(false);
    }
  }

  return (
    <div className="flex flex-col min-h-full">
      {/* Top App Header */}
      <header className="bg-surface-container-lowest border-b border-outline-variant px-4 py-4 flex items-center justify-between gap-2 sticky top-0 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-on-primary shrink-0">
            <Store className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <p className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant truncate">
              {c.greetingPrefix} {language === 'ne' ? 'सीता दिदी' : profile.ownerName}
            </p>
            <h1 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface truncate">
              {profile.shopName}
            </h1>
          </div>
        </div>

        {/* Language Toggle EN / ने */}
        <div
          className="inline-flex items-center bg-surface-container-low border border-outline-variant rounded-full p-1 shrink-0"
          role="group"
          aria-label="Language toggle"
        >
          <button
            type="button"
            onClick={() => onLanguageChange('en')}
            className={`px-2.5 py-1 rounded-full font-label text-[12px] leading-4 font-semibold transition-colors whitespace-nowrap shrink-0 ${
              language === 'en'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            EN
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('ne')}
            className={`px-2.5 py-1 rounded-full font-label text-[12px] leading-4 font-semibold transition-colors whitespace-nowrap shrink-0 ${
              language === 'ne'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            ने
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 px-4 py-4 flex flex-col gap-4 pb-24">
        {/* Prominent AI Voice Assistant Card */}
        <section aria-label="Voice Assistant">
          <div className="bg-primary text-on-primary rounded-[24px] p-4 shadow-sm flex items-center justify-between gap-4">
            <div className="flex flex-col gap-1 min-w-0">
              <span className="font-label text-[12px] leading-4 font-semibold text-primary-container">
                {c.aiEyebrow}
              </span>
              <h2 className="font-headline text-[18px] leading-6 font-semibold text-on-primary text-balance">
                {c.aiTitle}
              </h2>
              <p className="font-body text-[14px] leading-5 text-primary-container">
                {c.aiExample}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('voice')}
              aria-label="Open HisabSathi AI Voice Assistant"
              className="w-14 h-14 rounded-full bg-surface-container-lowest text-primary flex items-center justify-center shrink-0 shadow-sm hover:bg-primary-container transition-colors cursor-pointer"
            >
              <Mic className="w-7 h-7" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* 4 Key Daily Metric Cards */}
        <section aria-label="Today's Business Summary">
          <div className="grid grid-cols-2 gap-2 items-stretch">
            {/* Today's Recorded Sales */}
            <button
              type="button"
              onClick={() => onNavigate('sales')}
              className="text-left bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 shadow-sm flex flex-col justify-between gap-2 h-full hover:border-primary/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <h3 className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                  {c.salesLabel}
                </h3>
                <span className="w-7 h-7 rounded-full bg-success-container text-on-success-container flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <p className="font-headline text-[22px] leading-7 font-semibold text-on-surface tabular-nums">
                  रु. {metrics.todaySalesTotal.toLocaleString()}
                </p>
                <span className="font-label text-[12px] leading-4 font-semibold text-success">
                  {metrics.todaySalesEntriesCount} {c.entriesWord}
                </span>
              </div>
            </button>

            {/* Customer Credit Outstanding */}
            <button
              type="button"
              onClick={() => onNavigate('khata')}
              className="text-left bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 shadow-sm flex flex-col justify-between gap-2 h-full hover:border-warning/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <h3 className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                  {c.creditLabel}
                </h3>
                <span className="w-7 h-7 rounded-full bg-warning-container text-on-warning-container flex items-center justify-center shrink-0">
                  <BookOpen className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <p className="font-headline text-[22px] leading-7 font-semibold text-warning tabular-nums">
                  रु. {metrics.totalCreditDue.toLocaleString()}
                </p>
                <span className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                  {metrics.activeCreditCount} {c.customersWord}
                </span>
              </div>
            </button>

            {/* Today's Expenses */}
            <button
              type="button"
              onClick={() => onNavigate('sales')}
              className="text-left bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 shadow-sm flex flex-col justify-between gap-2 h-full hover:border-primary/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <h3 className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                  {c.expenseLabel}
                </h3>
                <span className="w-7 h-7 rounded-full bg-surface-container text-on-surface-variant flex items-center justify-center shrink-0">
                  <Receipt className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <p className="font-headline text-[22px] leading-7 font-semibold text-on-surface tabular-nums">
                  रु. {metrics.todayExpensesTotal.toLocaleString()}
                </p>
                <span className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                  {c.expenseNote}
                </span>
              </div>
            </button>

            {/* Purchase Expenditure */}
            <button
              type="button"
              onClick={() => onNavigate('sales')}
              className="text-left bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 shadow-sm flex flex-col justify-between gap-2 h-full hover:border-primary/50 transition-colors cursor-pointer"
            >
              <div className="flex items-center justify-between gap-1 w-full">
                <h3 className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                  {c.purchaseLabel}
                </h3>
                <span className="w-7 h-7 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shrink-0">
                  <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                </span>
              </div>
              <div className="flex flex-col gap-1">
                <p className="font-headline text-[22px] leading-7 font-semibold text-on-surface tabular-nums">
                  रु. {metrics.todayPurchasesTotal.toLocaleString()}
                </p>
                <span className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                  {metrics.todayPurchasesCount} {c.suppliersWord}
                </span>
              </div>
            </button>
          </div>
        </section>

        {/* Simple Business Insight */}
        <section aria-label="Business Insight">
          <div className="bg-primary-container text-on-primary-container rounded-[16px] p-4 flex items-start justify-between gap-2">
            <div className="flex items-start gap-2.5 min-w-0">
              <Sparkles className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div className="flex flex-col gap-1">
                <h3 className="font-label text-[14px] leading-5 font-semibold">
                  {c.insightTitle}
                </h3>
                <p className="font-body text-[14px] leading-5 text-pretty">
                  {aiInsight || c.insightDefault}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={refreshInsight}
              disabled={loadingInsight}
              title="Refresh insight with Gemini AI"
              aria-label="Refresh business insight"
              className="w-8 h-8 rounded-full hover:bg-primary/10 flex items-center justify-center shrink-0 text-on-primary-container transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw
                className={`w-4 h-4 ${loadingInsight ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
            </button>
          </div>
        </section>

        {/* Recorded Products Sold Today */}
        <section aria-label="Recorded Products Sold Today" className="flex flex-col gap-2">
          <div className="flex items-center justify-between gap-2">
            <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
              {c.productsHeading}
            </h2>
            <span className="font-label text-[12px] leading-4 font-semibold px-2.5 py-1 rounded-full bg-surface-container text-on-surface-variant shrink-0">
              {c.recordedSalesTag}
            </span>
          </div>

          <div className="bg-surface-container-lowest border border-outline-variant rounded-[16px] divide-y divide-outline-variant">
            {displayProducts.map((product) => (
              <div
                key={product.id}
                className="p-4 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <p className="font-title text-[16px] leading-[22px] font-semibold text-on-surface truncate">
                    {product.name}
                  </p>
                  <p className="font-body text-[14px] leading-5 text-on-surface-variant">
                    {c.recordedSalesPrefix} {product.quantitySold} {product.unitLabel}
                  </p>
                </div>
                <p className="font-title text-[16px] leading-[22px] font-semibold text-on-surface tabular-nums shrink-0">
                  रु. {product.totalAmount.toLocaleString()}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Recent Transactions */}
        <section aria-label="Recent Transactions" className="flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
              {c.recentHeading}
            </h2>
            <button
              type="button"
              onClick={() => onNavigate('khata')}
              className="font-label text-[14px] leading-5 font-semibold text-primary hover:underline shrink-0 cursor-pointer"
            >
              {c.viewKhata}
            </button>
          </div>

          <div className="flex flex-col gap-2">
            {recentList.map((tx) => {
              const isCredit = tx.type === 'credit_sale';
              const isRepayment = tx.type === 'repayment' || tx.type === 'cash_sale';
              return (
                <div
                  key={tx.id}
                  className="bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 ${
                        isCredit
                          ? 'bg-warning-container text-on-warning-container'
                          : isRepayment
                            ? 'bg-success-container text-on-success-container'
                            : 'bg-surface-container text-on-surface-variant'
                      }`}
                    >
                      {isCredit ? (
                        <UserCheck className="w-4 h-4" aria-hidden="true" />
                      ) : (
                        <Banknote className="w-4 h-4" aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0">
                      <p className="font-title text-[15px] leading-[21px] font-semibold text-on-surface truncate">
                        {tx.customerName.split(' ')[0]} —{' '}
                        {tx.type === 'credit_sale'
                          ? 'Credit Sale'
                          : tx.type === 'repayment'
                            ? 'Cash Repayment'
                            : tx.type === 'cash_sale'
                              ? 'Cash Sale'
                              : tx.type === 'expense'
                                ? 'Expense'
                                : 'Purchase'}
                      </p>
                      <p className="font-body text-[13px] leading-5 text-on-surface-variant truncate">
                        {tx.timeLabel} • {tx.source === 'voice' ? 'Voice entry' : tx.itemsSummary}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p
                      className={`font-title text-[16px] leading-[22px] font-semibold tabular-nums ${
                        isCredit
                          ? 'text-warning'
                          : isRepayment
                            ? 'text-success'
                            : 'text-on-surface'
                      }`}
                    >
                      {isRepayment ? '+ ' : ''}रु. {tx.amount.toLocaleString()}
                    </p>
                    <span
                      className={`font-label text-[12px] leading-4 font-semibold ${
                        isRepayment ? 'text-success' : 'text-on-surface-variant'
                      }`}
                    >
                      {isCredit
                        ? c.udharoLabel
                        : tx.type === 'repayment'
                          ? c.receivedLabel
                          : tx.type === 'cash_sale'
                            ? c.cashLabel
                            : tx.type === 'expense'
                              ? c.expenseTag
                              : c.purchaseTag}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </div>
  );
}
