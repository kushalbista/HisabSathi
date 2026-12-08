import { useState } from 'react';
import {
  Banknote,
  BarChart3,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Layers,
  LayoutDashboard,
  Map as MapIcon,
  MapPin,
  Package,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Store,
  TrendingUp,
} from 'lucide-react';
import { B2B_DATASETS } from '../../data/seedData';
import type { B2BSection, B2BTimeframe } from '../../types/hisabsathi';

interface B2BPortalViewProps {
  b2bConsent: boolean;
  onToggleConsent: (next: boolean) => Promise<void>;
}

const NAV_ITEMS: { id: B2BSection; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'sales-trends', label: 'Sales Trends', icon: TrendingUp },
  { id: 'product-intelligence', label: 'Product Intelligence', icon: Package },
  { id: 'regional-intelligence', label: 'Regional Intelligence', icon: MapIcon },
  { id: 'purchase-patterns', label: 'Purchase Patterns', icon: ShoppingCart },
  { id: 'reports', label: 'Reports', icon: FileSpreadsheet },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function B2BPortalView({ b2bConsent, onToggleConsent }: B2BPortalViewProps) {
  const [activeSection, setActiveSection] = useState<B2BSection>('overview');
  const [timeframe, setTimeframe] = useState<B2BTimeframe>('30d');
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const data = B2B_DATASETS[timeframe];
  const activeNavTitle =
    activeSection === 'overview'
      ? 'Overview Dashboard'
      : NAV_ITEMS.find((n) => n.id === activeSection)?.label || 'Overview Dashboard';

  function handleExportSummary() {
    const lines = [
      `HisabSathi B2B Retail Intelligence Summary (${timeframe})`,
      `Participating Retailers,${data.participatingRetailers}`,
      `Aggregated Recorded Sales,${data.aggregatedSales}`,
      `Top Category,${data.topCategory}`,
      `Fastest Growing Region,${data.fastestRegion}`,
      '',
      'Category,Recorded Sales Volume,30d Growth',
      ...data.categoryTrends.map((c) => `"${c.category}","${c.volume}",${c.growth}`),
      '',
      'Province,Share %,Consented Retailers',
      ...data.regionalActivity.map((r) => `"${r.province}",${r.share}%,${r.retailers}`),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `hisabsathi-b2b-summary-${timeframe}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    setExportNotice('Anonymised B2B summary CSV downloaded.');
    setTimeout(() => setExportNotice(null), 3500);
  }

  return (
    <div className="min-h-[calc(100vh-52px)] flex flex-col md:flex-row bg-surface">
      {/* Fixed Enterprise Left Sidebar */}
      <aside className="w-full md:w-60 shrink-0 bg-surface-container-lowest border-b md:border-b-0 md:border-r border-outline-variant flex flex-col justify-between p-4 gap-4">
        <div className="flex flex-col gap-6">
          {/* Brand */}
          <div className="flex items-center gap-2 px-1">
            <div className="w-9 h-9 rounded-[12px] bg-primary text-on-primary flex items-center justify-center shrink-0">
              <BarChart3 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <p className="font-headline text-[16px] leading-[22px] font-semibold text-on-surface">
                HisabSathi B2B
              </p>
              <p className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                Retail Intelligence
              </p>
            </div>
          </div>

          {/* Primary Navigation */}
          <nav
            aria-label="B2B Portal Navigation"
            className="flex md:flex-col gap-1 overflow-x-auto pb-1 md:pb-0"
          >
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const isActive = activeSection === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveSection(item.id)}
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex items-center gap-2 px-2.5 py-2 rounded-[12px] font-label text-[14px] leading-5 font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive
                      ? 'bg-primary-container text-on-primary-container'
                      : 'text-on-surface-variant hover:bg-surface-container-low hover:text-on-surface'
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Privacy & Consent Guarantee Box */}
        <div className="hidden md:flex bg-primary-container/60 border border-outline-variant rounded-[16px] p-3 flex-col gap-1">
          <div className="flex items-center gap-1.5 text-primary">
            <ShieldCheck className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="font-label text-[12px] leading-4 font-semibold">
              Anonymised &amp; Aggregated
            </span>
          </div>
          <p className="font-label text-[12px] leading-4 font-medium text-on-surface-variant">
            Consent-based retail trends only. No individual shop or customer data is ever exposed.
          </p>
        </div>
      </aside>

      {/* Main Analytics Workspace */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Bar */}
        <header className="bg-surface-container-lowest border-b border-outline-variant px-6 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 flex-wrap">
            <h1 className="font-headline text-[22px] leading-7 font-semibold text-on-surface">
              {activeNavTitle}
            </h1>
            <span className="px-2.5 py-1 rounded-full bg-warning-container text-on-warning-container font-label text-[12px] leading-4 font-semibold whitespace-nowrap">
              Sample Anonymised Data
            </span>
          </div>
          <div className="flex items-center gap-2.5">
            <select
              aria-label="Timeframe filter"
              value={timeframe}
              onChange={(e) => setTimeframe(e.target.value as B2BTimeframe)}
              className="min-h-[40px] px-3 rounded-[12px] bg-surface-container-lowest border border-outline-variant text-on-surface font-label text-[12px] leading-4 font-semibold focus:border-primary focus:outline-none cursor-pointer"
            >
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
              <option value="fy2082">Fiscal Year 2082/83</option>
            </select>
            <button
              type="button"
              onClick={handleExportSummary}
              className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-[12px] bg-primary text-on-primary font-label text-[12px] leading-4 font-semibold hover:bg-on-primary-container transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export Summary</span>
            </button>
          </div>
        </header>

        <main className="p-6 flex flex-col gap-6">
          {exportNotice && (
            <div
              role="status"
              className="bg-success-container text-on-success-container rounded-[12px] px-4 py-2.5 text-[13px] font-medium flex items-center gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{exportNotice}</span>
            </div>
          )}

          {/* KPI Row (Always on Overview, Sales Trends, Product, Regional) */}
          {(activeSection === 'overview' ||
            activeSection === 'sales-trends' ||
            activeSection === 'product-intelligence' ||
            activeSection === 'regional-intelligence') && (
            <section
              aria-label="Aggregated Key Metrics"
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-stretch"
            >
              <article className="bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                    Participating Retailers
                  </span>
                  <Store className="w-4 h-4 text-primary" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-headline text-[28px] leading-9 font-bold text-on-surface tabular-nums">
                    {data.participatingRetailers}
                  </p>
                  <span className="font-label text-[12px] leading-4 font-semibold text-success">
                    {data.retailersDelta}
                  </span>
                </div>
              </article>

              <article className="bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                    Aggregated Recorded Sales
                  </span>
                  <Banknote className="w-4 h-4 text-primary" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-headline text-[28px] leading-9 font-bold text-on-surface tabular-nums">
                    {data.aggregatedSales}
                  </p>
                  <span className="font-label text-[12px] leading-4 font-semibold text-success">
                    {data.salesDelta}
                  </span>
                </div>
              </article>

              <article className="bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                    Top Category
                  </span>
                  <Layers className="w-4 h-4 text-secondary" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-headline text-[18px] leading-6 font-semibold text-on-surface">
                    {data.topCategory}
                  </p>
                  <span className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                    {data.topCategoryShare}
                  </span>
                </div>
              </article>

              <article className="bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 flex flex-col justify-between gap-2">
                <div className="flex items-center justify-between">
                  <span className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                    Fastest Growing Region
                  </span>
                  <MapPin className="w-4 h-4 text-primary" aria-hidden="true" />
                </div>
                <div>
                  <p className="font-headline text-[18px] leading-6 font-semibold text-on-surface">
                    {data.fastestRegion}
                  </p>
                  <span className="font-label text-[12px] leading-4 font-semibold text-success">
                    {data.fastestRegionGrowth}
                  </span>
                </div>
              </article>
            </section>
          )}

          {/* Charts Row: Monthly Sales Trends & Regional Activity */}
          {(activeSection === 'overview' ||
            activeSection === 'sales-trends' ||
            activeSection === 'regional-intelligence') && (
            <section
              aria-label="Sales Trends and Regional Activity"
              className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-stretch"
            >
              {/* Monthly Sales Trend Bar Chart (7 cols) */}
              <article
                className={`${
                  activeSection === 'sales-trends' ? 'lg:col-span-12' : 'lg:col-span-7'
                } bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 flex flex-col justify-between gap-4`}
              >
                <header className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
                      Monthly Aggregated Sales Trend
                    </h2>
                    <p className="font-body text-[14px] leading-5 text-on-surface-variant">
                      Recorded FMCG sales across consented Nepali retailers (Sample)
                    </p>
                  </div>
                  <span className="font-label text-[12px] leading-4 font-semibold text-primary shrink-0">
                    NPR Millions
                  </span>
                </header>

                {/* Interactive Bar Chart */}
                <div className="w-full h-56 flex items-end justify-between gap-2 sm:gap-4 pt-6 border-b border-outline-variant pb-1.5">
                  {data.monthlyTrend.map((m) => {
                    const isHovered = hoveredMonth === m.month;
                    return (
                      <div
                        key={m.month}
                        onMouseEnter={() => setHoveredMonth(m.month)}
                        onMouseLeave={() => setHoveredMonth(null)}
                        className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end group cursor-default"
                      >
                        <span
                          className={`font-mono text-[11px] font-medium tabular-nums transition-opacity ${
                            isHovered ? 'opacity-100 text-primary' : 'opacity-75 text-on-surface-variant'
                          }`}
                        >
                          {m.valueMillions}M
                        </span>
                        <div
                          className={`w-full rounded-t-[6px] transition-all duration-150 ${
                            m.highlight || isHovered ? 'bg-primary' : 'bg-primary-container'
                          }`}
                          style={{ height: `${Math.round(m.heightPct * 1.45)}px` }}
                        />
                        <span
                          className={`font-label text-[12px] leading-4 font-semibold ${
                            m.highlight ? 'text-on-surface' : 'text-on-surface-variant'
                          }`}
                        >
                          {m.month}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </article>

              {/* Regional Sales Activity (5 cols) */}
              {activeSection !== 'sales-trends' && (
                <article
                  className={`${
                    activeSection === 'regional-intelligence' ? 'lg:col-span-12' : 'lg:col-span-5'
                  } bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 flex flex-col justify-between gap-4`}
                >
                  <header>
                    <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
                      Regional Sales Activity
                    </h2>
                    <p className="font-body text-[14px] leading-5 text-on-surface-variant">
                      Aggregated by province (min. 50 shops per bucket)
                    </p>
                  </header>
                  <div className="flex flex-col gap-3">
                    {data.regionalActivity.map((reg) => (
                      <div key={reg.province} className="flex flex-col gap-1">
                        <div className="flex justify-between items-baseline">
                          <span className="font-body text-[14px] leading-5 text-on-surface">
                            {reg.province}
                            {activeSection === 'regional-intelligence' && (
                              <span className="text-[12px] text-on-surface-variant ml-2">
                                ({reg.retailers} shops)
                              </span>
                            )}
                          </span>
                          <span className="font-label text-[12px] leading-4 font-semibold text-on-surface tabular-nums">
                            {reg.share}%
                          </span>
                        </div>
                        <div className="w-full h-2.5 bg-surface-container rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              reg.color === 'primary' ? 'bg-primary' : 'bg-secondary'
                            }`}
                            style={{ width: `${reg.share}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </article>
              )}
            </section>
          )}

          {/* Product Category Trends Table */}
          {(activeSection === 'overview' || activeSection === 'product-intelligence') && (
            <section aria-label="Product Category Trends">
              <div className="bg-surface-container-lowest border border-outline-variant rounded-[16px] overflow-hidden">
                <div className="px-4 py-3 border-b border-outline-variant flex items-center justify-between gap-2">
                  <h2 className="font-title text-[16px] leading-[22px] font-semibold text-on-surface">
                    Product Category Trends (Aggregated)
                  </h2>
                  <span className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                    Updated daily • Anonymised
                  </span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead className="bg-surface-container-low border-b border-outline-variant">
                      <tr>
                        <th scope="col" className="px-4 py-2.5">
                          <span className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                            Category
                          </span>
                        </th>
                        {activeSection === 'product-intelligence' && (
                          <th scope="col" className="px-4 py-2.5 text-right">
                            <span className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                              Avg Basket
                            </span>
                          </th>
                        )}
                        <th scope="col" className="px-4 py-2.5 text-right">
                          <span className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                            Recorded Sales Volume
                          </span>
                        </th>
                        <th scope="col" className="px-4 py-2.5 text-right">
                          <span className="font-label text-[12px] leading-4 font-semibold text-on-surface-variant">
                            30d Growth
                          </span>
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-outline-variant">
                      {data.categoryTrends.map((row) => (
                        <tr key={row.category} className="hover:bg-surface-container-low">
                          <td className="px-4 py-3">
                            <span className="font-body text-[14px] leading-5 text-on-surface">
                              {row.category}
                            </span>
                          </td>
                          {activeSection === 'product-intelligence' && (
                            <td className="px-4 py-3 text-right">
                              <span className="font-body text-[14px] leading-5 text-on-surface-variant tabular-nums">
                                {row.avgBasket}
                              </span>
                            </td>
                          )}
                          <td className="px-4 py-3 text-right">
                            <span className="font-body text-[14px] leading-5 text-on-surface tabular-nums">
                              {row.volume}
                            </span>
                          </td>
                          <td className="px-4 py-3 text-right">
                            <span
                              className={`font-label text-[12px] leading-4 font-semibold tabular-nums ${
                                row.positive ? 'text-success' : 'text-warning'
                              }`}
                            >
                              {row.growth}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </section>
          )}

          {/* Purchase Patterns Sub-View */}
          {activeSection === 'purchase-patterns' && (
            <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {data.purchasePatterns.map((p) => (
                <article
                  key={p.pattern}
                  className="bg-surface-container-lowest border border-outline-variant rounded-[16px] p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <h2 className="font-title text-[16px] font-semibold text-on-surface">
                      {p.pattern}
                    </h2>
                    <p className="font-body text-[14px] text-on-surface-variant mt-1">
                      Frequency: {p.frequency}
                    </p>
                  </div>
                  <div className="pt-3 border-t border-outline-variant flex items-center justify-between">
                    <span className="font-headline text-[16px] font-bold text-on-surface tabular-nums">
                      {p.avgOrder}
                    </span>
                    <span className="font-label text-[12px] font-semibold text-success">
                      {p.shift}
                    </span>
                  </div>
                </article>
              ))}
            </section>
          )}

          {/* Reports Sub-View */}
          {activeSection === 'reports' && (
            <section className="bg-surface-container-lowest border border-outline-variant rounded-[16px] p-5 flex flex-col gap-4">
              <div>
                <h2 className="font-title text-[16px] font-semibold text-on-surface">
                  Scheduled Anonymised Intelligence Exports
                </h2>
                <p className="font-body text-[14px] text-on-surface-variant">
                  Download aggregated province-level and category-level FMCG datasets. Minimum
                  threshold of 50 shops per cohort is enforced before export.
                </p>
              </div>
              <div className="divide-y divide-outline-variant border border-outline-variant rounded-[12px]">
                {[
                  {
                    name: 'Monthly FMCG Category Velocity Report',
                    scope: 'All 7 Provinces • 1,420 consented shops',
                  },
                  {
                    name: 'Udharo Credit & Repayment Liquidity Index',
                    scope: 'Aggregated ratio only • Zero PII',
                  },
                  {
                    name: 'Wholesale Restock Timing & Basket Size',
                    scope: 'Morning vs Evening restock cohorts',
                  },
                ].map((rep) => (
                  <div
                    key={rep.name}
                    className="p-4 flex items-center justify-between gap-4 flex-wrap"
                  >
                    <div>
                      <p className="font-title text-[15px] font-semibold text-on-surface">
                        {rep.name}
                      </p>
                      <p className="font-body text-[13px] text-on-surface-variant">{rep.scope}</p>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportSummary}
                      className="inline-flex items-center gap-1.5 min-h-[40px] px-4 rounded-[12px] border border-outline-variant text-primary font-label text-[12px] font-semibold hover:bg-primary-container transition-colors cursor-pointer"
                    >
                      <Download className="w-4 h-4" aria-hidden="true" />
                      <span>Download CSV</span>
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* Settings Sub-View */}
          {activeSection === 'settings' && (
            <section className="bg-surface-container-lowest border border-outline-variant rounded-[16px] p-5 flex flex-col gap-4 max-w-2xl">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <h2 className="font-title text-[16px] font-semibold text-on-surface">
                    Retailer Data Contribution Consent
                  </h2>
                  <p className="font-body text-[14px] text-on-surface-variant mt-1">
                    When enabled, Sita Kirana Pasal contributes anonymised category totals (never
                    shop names, customer names, or phone numbers) to regional FMCG trends.
                  </p>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={b2bConsent}
                  onClick={() => void onToggleConsent(!b2bConsent)}
                  className={`min-h-[36px] px-4 rounded-full font-label text-[12px] font-semibold transition-colors shrink-0 cursor-pointer ${
                    b2bConsent
                      ? 'bg-primary text-on-primary'
                      : 'bg-surface-container text-on-surface-variant'
                  }`}
                >
                  {b2bConsent ? 'Consented' : 'Opted Out'}
                </button>
              </div>
              <div className="bg-primary-container/60 border border-outline-variant rounded-[12px] p-3.5 text-[13px] text-on-surface-variant">
                Minimum aggregation bucket size: <strong className="text-on-surface">50 shops</strong>.
                Individual customer Khata records remain strictly private to the retailer&apos;s
                Firebase account.
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}
