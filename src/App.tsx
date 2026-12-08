import { useState } from 'react';
import {
  BarChart2,
  BookOpen,
  Cloud,
  CloudOff,
  Home,
  LogIn,
  LogOut,
  Mic,
  Receipt,
  Store,
} from 'lucide-react';
import { ErrorBoundary } from './components/ErrorBoundary';
import { B2BPortalView } from './components/b2b/B2BPortalView';
import { CustomerKhataView } from './components/retailer/CustomerKhataView';
import { HisabSathiAIAssistantView } from './components/retailer/HisabSathiAIAssistantView';
import { RetailerHomeView } from './components/retailer/RetailerHomeView';
import {
  RetailerReportsView,
  RetailerSalesView,
} from './components/retailer/RetailerSalesReportsView';
import { useHisabSathiStore } from './hooks/useHisabSathiStore';
import type { RetailerTab, WorkspaceMode } from './types/hisabsathi';

function HisabSathiAppContent() {
  const [workspaceMode, setWorkspaceMode] = useState<WorkspaceMode>('retailer');
  const [retailerTab, setRetailerTab] = useState<RetailerTab>('home');

  const {
    user,
    authError,
    isCloudMode,
    profile,
    customers,
    transactions,
    products,
    metrics,
    signInWithGoogle,
    signOutUser,
    setLanguage,
    setB2bConsent,
    recordRepayment,
    addCustomer,
    recordParsedTransaction,
  } = useHisabSathiStore();

  return (
    <div className="min-h-screen bg-surface text-on-surface flex flex-col">
      {/* Top Workspace Switcher Bar */}
      <div className="bg-surface-container-lowest border-b border-outline-variant px-4 py-2 flex items-center justify-between gap-4 z-40">
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-headline text-[15px] font-bold text-primary whitespace-nowrap">
            HisabSathi
          </span>
        </div>

        <div
          className="inline-flex items-center bg-surface-container-low border border-outline-variant rounded-full p-0.5"
          role="tablist"
          aria-label="Workspace Switcher"
        >
          <button
            type="button"
            role="tab"
            aria-selected={workspaceMode === 'retailer'}
            onClick={() => setWorkspaceMode('retailer')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              workspaceMode === 'retailer'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <Store className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retailer App</span>
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={workspaceMode === 'b2b'}
            onClick={() => setWorkspaceMode('b2b')}
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-label text-[12px] font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              workspaceMode === 'b2b'
                ? 'bg-primary text-on-primary'
                : 'text-on-surface-variant hover:text-on-surface'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" aria-hidden="true" />
            <span>B2B Portal</span>
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isCloudMode && user ? (
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline-flex items-center gap-1 text-[12px] font-medium text-success whitespace-nowrap">
                <Cloud className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Synced</span>
              </span>
              <button
                type="button"
                onClick={() => void signOutUser()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-outline-variant text-on-surface-variant hover:text-on-surface hover:bg-surface-container-low font-label text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign out</span>
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => void signInWithGoogle()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[10px] border border-outline-variant bg-surface-container-lowest text-on-surface hover:bg-surface-container-low font-label text-[12px] font-semibold whitespace-nowrap shrink-0 cursor-pointer"
              title="Sign in with Google to sync Khata to Firebase Firestore"
            >
              <CloudOff className="w-3.5 h-3.5 text-on-surface-variant sm:hidden" aria-hidden="true" />
              <LogIn className="w-3.5 h-3.5 text-primary hidden sm:inline" aria-hidden="true" />
              <span>Sync with Google</span>
            </button>
          )}
        </div>
      </div>

      {authError && (
        <div
          role="alert"
          className="bg-error-container text-on-error-container px-4 py-2 text-[12px] font-medium text-center"
        >
          {authError}
        </div>
      )}

      {/* Main Workspace Content */}
      {workspaceMode === 'b2b' ? (
        <B2BPortalView b2bConsent={profile.b2bConsent} onToggleConsent={setB2bConsent} />
      ) : (
        <div className="flex-1 flex justify-center bg-surface-container-low/60 md:py-4">
          <div className="w-full max-w-[410px] min-h-[calc(100vh-52px)] md:min-h-[760px] md:rounded-[28px] md:border md:border-outline-variant md:shadow-sm bg-surface flex flex-col relative overflow-x-hidden">
            <div className="flex-1">
              {retailerTab === 'home' && (
                <RetailerHomeView
                  profile={profile}
                  language={profile.language}
                  onLanguageChange={(lang) => void setLanguage(lang)}
                  onNavigate={setRetailerTab}
                  metrics={metrics}
                  products={products}
                  transactions={transactions}
                />
              )}

              {retailerTab === 'khata' && (
                <CustomerKhataView
                  language={profile.language}
                  customers={customers}
                  transactions={transactions}
                  totalCreditDue={metrics.totalCreditDue}
                  activeCreditCount={metrics.activeCreditCount}
                  onRecordRepayment={recordRepayment}
                  onAddCustomer={addCustomer}
                />
              )}

              {retailerTab === 'voice' && (
                <HisabSathiAIAssistantView
                  language={profile.language}
                  onBack={() => setRetailerTab('home')}
                  onConfirmTransaction={recordParsedTransaction}
                />
              )}

              {retailerTab === 'sales' && (
                <RetailerSalesView
                  language={profile.language}
                  transactions={transactions}
                  onRecordEntry={recordParsedTransaction}
                />
              )}

              {retailerTab === 'reports' && (
                <RetailerReportsView
                  language={profile.language}
                  metrics={metrics}
                  products={products}
                  transactions={transactions}
                />
              )}
            </div>

            {/* Bottom Navigation Bar */}
            <nav
              aria-label="Primary Mobile Navigation"
              className="sticky bottom-0 left-0 right-0 w-full bg-surface-container-lowest border-t border-outline-variant px-2 py-1.5 flex items-center justify-around z-30"
            >
              <button
                type="button"
                onClick={() => setRetailerTab('home')}
                aria-current={retailerTab === 'home' ? 'page' : undefined}
                className={`flex flex-col items-center gap-0.5 py-1 px-2.5 cursor-pointer transition-colors ${
                  retailerTab === 'home'
                    ? 'text-primary'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                <Home className="w-5 h-5" aria-hidden="true" />
                <span className="font-label text-[12px] leading-4 font-semibold">Home</span>
              </button>

              <button
                type="button"
                onClick={() => setRetailerTab('khata')}
                aria-current={retailerTab === 'khata' ? 'page' : undefined}
                className={`flex flex-col items-center gap-0.5 py-1 px-2.5 cursor-pointer transition-colors ${
                  retailerTab === 'khata'
                    ? 'text-primary'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                <BookOpen className="w-5 h-5" aria-hidden="true" />
                <span className="font-label text-[12px] leading-4 font-semibold">Khata</span>
              </button>

              <button
                type="button"
                onClick={() => setRetailerTab('voice')}
                aria-current={retailerTab === 'voice' ? 'page' : undefined}
                aria-label="HisabSathi AI Assistant"
                className="flex flex-col items-center -mt-6 cursor-pointer"
              >
                <span
                  className={`w-14 h-14 rounded-full shadow-md flex items-center justify-center border-4 border-surface transition-colors ${
                    retailerTab === 'voice'
                      ? 'bg-on-primary-container text-on-primary'
                      : 'bg-primary text-on-primary hover:bg-on-primary-container'
                  }`}
                >
                  <Mic className="w-6 h-6" aria-hidden="true" />
                </span>
                <span className="font-label text-[12px] leading-4 font-semibold text-primary mt-1">
                  AI Voice
                </span>
              </button>

              <button
                type="button"
                onClick={() => setRetailerTab('sales')}
                aria-current={retailerTab === 'sales' ? 'page' : undefined}
                className={`flex flex-col items-center gap-0.5 py-1 px-2.5 cursor-pointer transition-colors ${
                  retailerTab === 'sales'
                    ? 'text-primary'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                <Receipt className="w-5 h-5" aria-hidden="true" />
                <span className="font-label text-[12px] leading-4 font-semibold">Sales</span>
              </button>

              <button
                type="button"
                onClick={() => setRetailerTab('reports')}
                aria-current={retailerTab === 'reports' ? 'page' : undefined}
                className={`flex flex-col items-center gap-0.5 py-1 px-2.5 cursor-pointer transition-colors ${
                  retailerTab === 'reports'
                    ? 'text-primary'
                    : 'text-on-surface-variant hover:text-primary'
                }`}
              >
                <BarChart2 className="w-5 h-5" aria-hidden="true" />
                <span className="font-label text-[12px] leading-4 font-semibold">Reports</span>
              </button>
            </nav>
          </div>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <HisabSathiAppContent />
    </ErrorBoundary>
  );
}
