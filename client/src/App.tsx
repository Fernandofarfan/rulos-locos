import { lazy, Suspense, useState, useEffect } from 'react';
import { Layout } from './components/Layout';
import { StatsCard } from './components/StatsCard';
import { MainQuotesGrid } from './components/MainQuotesGrid';
import { SectionDivider } from './components/SectionDivider';
import { SectionSkeleton } from './components/ui/SectionSkeleton';
import { SectionReveal } from './components/ui/SectionReveal';
import { RevealSuspense } from './components/ui/RevealSuspense';
import { useDashboardData } from './hooks/useDashboardData';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useLiveBlue } from './hooks/useLiveBlue';
import { useSettings } from './hooks/useSettings';
import { formatPct, formatInt, formatCompact } from './utils/formatARS';
import { TrendingUp, Activity, ShieldCheck, BarChart3, Landmark, Zap, Wrench, LineChart, Newspaper, ShoppingCart, Landmark as BankIcon, TrendingUp as InvestmentIcon } from 'lucide-react';
import { WatchlistPanel } from './components/WatchlistPanel';
import { PWAInstallBanner } from './components/PWAInstallBanner';
import { ReloadPrompt } from './components/ReloadPrompt';
import { OnboardingTour } from './components/OnboardingTour';
import { MobileNavBar } from './components/MobileNavBar';
import { PanicBoard } from './components/PanicBoard';
import { useTabTitle } from './hooks/useTabTitle';
import { useAuth } from './hooks/useAuth';
import { track } from './utils/analytics';
const KeyboardShortcutsModal = lazy(() => import('./components/KeyboardShortcutsModal').then(m => ({ default: m.KeyboardShortcutsModal })));
const GlobalSearchModal = lazy(() => import('./components/GlobalSearchModal').then(m => ({ default: m.GlobalSearchModal })));
const FinancialGlossary = lazy(() => import('./components/FinancialGlossary').then(m => ({ default: m.FinancialGlossary })));
const AIChat = lazy(() => import('./components/AIChat').then(m => ({ default: m.AIChat })));
const AdminDashboard = lazy(() => import('./components/AdminDashboard').then(m => ({ default: m.AdminDashboard })));
const FocusMode = lazy(() => import('./components/FocusMode').then(m => ({ default: m.FocusMode })));
const LandingPage = lazy(() => import('./components/LandingPage').then(m => ({ default: m.LandingPage })));
const ResetPassword = lazy(() => import('./components/ResetPassword').then(m => ({ default: m.ResetPassword })));

// Ruta por hash para el link de reseteo de contraseña: #reset-password?token=...
function getResetTokenFromHash(): string | null {
    const hash = window.location.hash;
    if (!hash.startsWith('#reset-password')) return null;
    const token = new URLSearchParams(hash.split('?')[1] ?? '').get('token');
    return token || null;
}

// ── Sección 1: Dashboard (complementos lazy) ─────────────────────────────────
const MacroDashboard = lazy(() => import('./components/MacroDashboard').then(m => ({ default: m.MacroDashboard })));
const SmartInsight = lazy(() => import('./components/SmartInsight').then(m => ({ default: m.SmartInsight })));
const BrechaMonitor = lazy(() => import('./components/BrechaMonitor').then(m => ({ default: m.BrechaMonitor })));

// ── Sección 2: Tasas & Mercado ────────────────────────────────────────────────
const LiveBondsPanel = lazy(() => import('./components/LiveBondsPanel').then(m => ({ default: m.LiveBondsPanel })));
const InterestRates = lazy(() => import('./components/InterestRates').then(m => ({ default: m.InterestRates })));
const EquilibriumDollar = lazy(() => import('./components/EquilibriumDollar').then(m => ({ default: m.EquilibriumDollar })));
const ReservasBCRA = lazy(() => import('./components/ReservasBCRA').then(m => ({ default: m.ReservasBCRA })));
const InflationBreakdown = lazy(() => import('./components/InflationBreakdown').then(m => ({ default: m.InflationBreakdown })));
const PlazoFijoBancos = lazy(() => import('./components/PlazoFijoBancos').then(m => ({ default: m.PlazoFijoBancos })));
const FCIMoneyMarket = lazy(() => import('./components/FCIMoneyMarket').then(m => ({ default: m.FCIMoneyMarket })));

// ── Sección 3: Arbitraje ──────────────────────────────────────────────────────
const ArbitrageHub = lazy(() => import('./components/ArbitrageHub').then(m => ({ default: m.ArbitrageHub })));
const ArbitrageCalculator = lazy(() => import('./components/ArbitrageCalculator').then(m => ({ default: m.ArbitrageCalculator })));
const PriceAlerts = lazy(() => import('./components/PriceAlerts').then(m => ({ default: m.PriceAlerts })));
const PlatformList = lazy(() => import('./components/PlatformList').then(m => ({ default: m.PlatformList })));
const SpreadTracker = lazy(() => import('./components/SpreadTracker').then(m => ({ default: m.SpreadTracker })));
const RulosMatrix = lazy(() => import('./components/RulosMatrix').then(m => ({ default: m.RulosMatrix })));

// ── Sección 4: Herramientas (clasificadas en 3 pestañas) ───────────────────────
// Tab 1: Consumo & Ahorro
const DolarTarjetaCalculator = lazy(() => import('./components/DolarTarjetaCalculator').then(m => ({ default: m.DolarTarjetaCalculator })));
const InflationCalculator = lazy(() => import('./components/InflationCalculator').then(m => ({ default: m.InflationCalculator })));
const CERCalculator = lazy(() => import('./components/CERCalculator').then(m => ({ default: m.CERCalculator })));
const SalaryCalculator = lazy(() => import('./components/SalaryCalculator').then(m => ({ default: m.SalaryCalculator })));
const CanastaEnDolares = lazy(() => import('./components/CanastaEnDolares').then(m => ({ default: m.CanastaEnDolares })));
const SavingsCalculator = lazy(() => import('./components/SavingsCalculator').then(m => ({ default: m.SavingsCalculator })));
const GoalPlanner = lazy(() => import('./components/GoalPlanner').then(m => ({ default: m.GoalPlanner })));
const MultiCurrencyComparator = lazy(() => import('./components/MultiCurrencyComparator').then(m => ({ default: m.MultiCurrencyComparator })));

// Tab 2: Créditos & Préstamos
const UVALoanSimulator = lazy(() => import('./components/UVALoanSimulator').then(m => ({ default: m.UVALoanSimulator })));
const LoanSimulator = lazy(() => import('./components/LoanSimulator').then(m => ({ default: m.LoanSimulator })));
const TaxCalculator = lazy(() => import('./components/TaxCalculator').then(m => ({ default: m.TaxCalculator })));

// Tab 3: Inversión & Retornos
const ReturnComparator = lazy(() => import('./components/ReturnComparator').then(m => ({ default: m.ReturnComparator })));
const BondCalculator = lazy(() => import('./components/BondCalculator').then(m => ({ default: m.BondCalculator })));
const RealRateCalculator = lazy(() => import('./components/RealRateCalculator').then(m => ({ default: m.RealRateCalculator })));
const RuloBacktester = lazy(() => import('./components/RuloBacktester').then(m => ({ default: m.RuloBacktester })));
const SmartRecommendation = lazy(() => import('./components/SmartRecommendation').then(m => ({ default: m.SmartRecommendation })));

// ── Sección 5: Análisis Técnico ───────────────────────────────────────────────
const ChartCard = lazy(() => import('./components/ChartCard').then(m => ({ default: m.ChartCard })));
const YieldCurve = lazy(() => import('./components/YieldCurve').then(m => ({ default: m.YieldCurve })));
const CorrelationHeatmap = lazy(() => import('./components/CorrelationHeatmap').then(m => ({ default: m.CorrelationHeatmap })));
const CorrelacionDolarInflacion = lazy(() => import('./components/CorrelacionDolarInflacion').then(m => ({ default: m.CorrelacionDolarInflacion })));
const AssetComparer = lazy(() => import('./components/AssetComparer').then(m => ({ default: m.AssetComparer })));
const CarryTradeMonitor = lazy(() => import('./components/CarryTradeMonitor').then(m => ({ default: m.CarryTradeMonitor })));

// ── Sección 6: Portfolio & Mercados ───────────────────────────────────────────
const PortfolioTracker = lazy(() => import('./components/PortfolioTracker').then(m => ({ default: m.PortfolioTracker })));
const NewsFeed = lazy(() => import('./components/NewsFeed').then(m => ({ default: m.NewsFeed })));
const EconomicCalendar = lazy(() => import('./components/EconomicCalendar').then(m => ({ default: m.EconomicCalendar })));
const CommoditiesMonitor = lazy(() => import('./components/CommoditiesMonitor').then(m => ({ default: m.CommoditiesMonitor })));
const ROFEXPanel = lazy(() => import('./components/ROFEXPanel').then(m => ({ default: m.ROFEXPanel })));
const CedearsPanel = lazy(() => import('./components/CedearsPanel').then(m => ({ default: m.CedearsPanel })));
const CryptoDashboard = lazy(() => import('./components/CryptoDashboard').then(m => ({ default: m.CryptoDashboard })));
const DolarConvergencia = lazy(() => import('./components/DolarConvergencia').then(m => ({ default: m.DolarConvergencia })));
const MervalTop20 = lazy(() => import('./components/MervalTop20').then(m => ({ default: m.MervalTop20 })));
const IntradayBlueChart = lazy(() => import('./components/IntradayBlueChart').then(m => ({ default: m.IntradayBlueChart })));
const FuturosRofex = lazy(() => import('./components/FuturosRofex').then(m => ({ default: m.FuturosRofex })));
const HistoricalBlueChart = lazy(() => import('./components/HistoricalBlueChart').then(m => ({ default: m.HistoricalBlueChart })));
const MarketSentiment = lazy(() => import('./components/MarketSentiment').then(m => ({ default: m.MarketSentiment })));
const RuloScanner = lazy(() => import('./components/RuloScanner').then(m => ({ default: m.RuloScanner })));
const RuloDelDia = lazy(() => import('./components/RuloDelDia').then(m => ({ default: m.RuloDelDia })));

function App() {
  const { rate, arbitrage, economics, loading, rateChange } = useDashboardData();
  const [shortcutsOpen, setShortcutsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [glossaryOpen, setGlossaryOpen] = useState(false);
  const [activeView, setActiveView] = useState('dashboard');
  const [focusActive, setFocusActive] = useState(false);
  const [showLanding, setShowLanding] = useState(false);
  const [panicDismissed, setPanicDismissed] = useState(false);
  const [toolsTab, setToolsTab] = useState<'consumo' | 'creditos' | 'inversion'>('consumo');
  const [marketTab, setMarketTab] = useState<'tasas' | 'mercados'>('tasas');
  const { isAuthenticated } = useAuth();
  const [resetToken, setResetToken] = useState<string | null>(() => getResetTokenFromHash());

  useEffect(() => {
    const onHashChange = () => setResetToken(getResetTokenFromHash());
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => { track('section.open', activeView); }, [activeView]);
  useEffect(() => {
    if (activeView !== 'mercado') return;
    track('tab.open', marketTab);
  }, [activeView, marketTab]);
  useEffect(() => {
    if (activeView !== 'herramientas') return;
    track('tab.open', toolsTab);
    const tools = {
      consumo: ['dolar-tarjeta', 'salario', 'inflacion', 'cer', 'ahorro', 'objetivos', 'canasta'],
      creditos: ['uva', 'prestamos', 'impuestos'],
      inversion: ['comparador', 'tasa-real', 'bonos', 'backtester', 'recomendacion'],
    };
    tools[toolsTab].forEach(tool => track('tool.open', tool));
  }, [activeView, toolsTab]);

  useEffect(() => {
    const visited = localStorage.getItem('rl_visited');
    if (!visited && !isAuthenticated) {
      setShowLanding(true);
    }
  }, [isAuthenticated]);

  const dismissLanding = () => {
    localStorage.setItem('rl_visited', '1');
    setShowLanding(false);
  };

  const { soundEnabled, voiceEnabled, alertThresholdPct } = useSettings();

  // Live Blue via WebSocket
  useLiveBlue({ alertThresholdPct, soundEnabled, voiceEnabled });

  // Show Blue price in browser tab title
  const bluePrice = arbitrage?.dolares?.blue?.venta ?? 0;
  useTabTitle(bluePrice, rateChange ?? 0);

  useKeyboardShortcuts({
    onSearch: () => setSearchOpen(prev => !prev),
    onEscape: () => { setShortcutsOpen(false); setSearchOpen(false); setGlossaryOpen(false); setFocusActive(false); },
    onPDF: () => document.getElementById('pdf-trigger')?.click(),
    onShortcuts: () => setShortcutsOpen(prev => !prev),
  });

  // Watchlist assets derived from live data
  const watchlistAssets = [
    { id: 'blue', label: 'Dólar Blue', price: arbitrage?.dolares?.blue?.venta, change: rateChange },
    { id: 'mep', label: 'Dólar MEP', price: arbitrage?.dolares?.mep?.venta, change: undefined },
    { id: 'ccl', label: 'Dólar CCL', price: arbitrage?.dolares?.ccl?.venta, change: undefined },
    { id: 'oficial', label: 'Dólar Oficial', price: arbitrage?.dolares?.oficial?.venta, change: undefined },
    { id: 'cripto', label: 'USDT', price: rate?.ask, change: undefined },
  ];

  // Ruta especial: link de reseteo de contraseña (antes que landing/dashboard)
  if (resetToken) {
    return (
      <Suspense fallback={null}>
        <ResetPassword
          token={resetToken}
          onDone={() => {
            window.location.hash = '';
            setResetToken(null);
            window.dispatchEvent(new CustomEvent('rl:open-login'));
          }}
        />
      </Suspense>
    );
  }

  if (showLanding) {
    return <Suspense fallback={null}><LandingPage onEnter={dismissLanding} /></Suspense>;
  }

  if (loading && !rate) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-app flex-col gap-6">
        <div className="relative w-24 h-24">
          <div className="absolute inset-0 border-4 border-accent-primary/20 rounded-full animate-ping"></div>
          <div className="absolute inset-0 border-4 border-t-accent-primary border-r-transparent border-b-transparent border-l-transparent rounded-full animate-spin"></div>
        </div>
        <div className="flex flex-col items-center gap-2">
          <p className="text-accent-primary animate-pulse text-xs font-bold tracking-[0.3em] uppercase">Inicializando Sistema</p>
          <p className="text-slate-500 text-[10px] tracking-wider">Cargando datos de mercado...</p>
        </div>
      </div>
    );
  }

  // Toggle Focus Mode
  if (focusActive) {
    return (
      <Suspense fallback={null}>
        <FocusMode
          bluePrice={bluePrice}
          mepPrice={arbitrage?.dolares?.mep?.venta ?? 0}
          usdtPrice={rate?.ask ?? 0}
          blueTrend={rateChange}
          onClose={() => setFocusActive(false)}
        />
      </Suspense>
    );
  }

  return (
    <>
      <Layout activeView={activeView} onViewChange={setActiveView} onOpenSearch={() => setSearchOpen(true)}>
        <div className="pb-16 animate-fade-in relative z-10 space-y-0">

          {/* Watchlist de favoritos */}
          <WatchlistPanel availableAssets={watchlistAssets} />

          {/* ═══════════════════════════════════════════════
            SECCIÓN 1: DASHBOARD PRINCIPAL
        ══════════════════════════════════════════════ */}
          {activeView === 'dashboard' && (
            <div className="animate-fade-in">
              <SectionDivider
                id="dashboard"
                icon={BarChart3}
                title="Dashboard"
                description="Panorama en tiempo real del mercado cambiario argentino"
                badge="LIVE"
                badgeColor="blue"
              />

              <SectionReveal delay={80}>
                {!panicDismissed && (
                  <PanicBoard
                    riskCountry={economics?.macro?.risk ?? 0}
                    bluePrice={arbitrage?.dolares?.blue?.venta ?? 0}
                    previousBluePrice={arbitrage?.dolares?.blue?.compra ?? 0}
                    onDismiss={() => setPanicDismissed(true)}
                  />
                )}

                {/* Grid Equilibrado de Cotizaciones Principales */}
                <div className="pt-6 pb-4">
                  <MainQuotesGrid
                    blue={arbitrage?.dolares?.blue}
                    mep={arbitrage?.dolares?.mep}
                    ccl={arbitrage?.dolares?.ccl}
                    crypto={rate ? { bid: rate.bid, ask: rate.ask } : undefined}
                    rateChange={rateChange}
                    cryptoUpdatedAt={rate?.updatedAt}
                    cryptoSource={rate?.source}
                    cryptoEstimated={rate?.isEstimated}
                    loading={loading}
                  />

                  {/* Fila Equilibrada de 3 Indicadores Macroeconómicos */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                    <StatsCard
                      label="Inflación Interanual"
                      value={formatPct(economics?.macro?.inflation?.interanual)}
                      subValue={economics?.macro?.inflation?.mensual != null
                        ? `${economics.macro.inflation.mensual.toFixed(1)}% mensual`
                        : 'Dato Oficial INDEC'}
                      icon={TrendingUp}
                      trend="up"
                      trendValue={economics?.macro?.inflation?.mensual != null
                        ? `${economics.macro.inflation.mensual.toFixed(1)}% m/m`
                        : undefined}
                      color="text-warning"
                    />
                    <StatsCard
                      label="Riesgo País"
                      value={economics?.macro?.risk ? `${formatInt(Number(economics.macro.risk))} pts` : '--'}
                      subValue="J.P. Morgan Index"
                      icon={Activity}
                      trend={economics?.macro?.risk ? (Number(economics.macro.risk) > 1000 ? 'up' : 'down') : 'neutral'}
                      trendValue={economics?.macro?.risk ? `${formatInt(Number(economics.macro.risk))} pb` : undefined}
                      color="text-success"
                    />
                    <StatsCard
                      label="Reservas BCRA"
                      value={formatCompact(economics?.macro?.reserves, '$ ')}
                      subValue="Reservas Brutas USD"
                      icon={ShieldCheck}
                      trend="neutral"
                      color="text-info"
                    />
                  </div>
                </div>
              </SectionReveal>

              <RevealSuspense fallback={<SectionSkeleton cards={2} cols={2} height="h-40" />}>
                <div className="space-y-6 pb-4">
                  {/* AI Macro Analyzer */}
                  <SmartInsight />

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <IntradayBlueChart />
                    <BrechaMonitor />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <MarketSentiment />
                    <div className="lg:col-span-2">
                      <HistoricalBlueChart currentBlue={arbitrage?.dolares?.blue?.venta} />
                    </div>
                  </div>
                </div>
              </RevealSuspense>
            </div>
          )}

          {/* ═══════════════════════════════════════════════
            SECCIÓN 2: TASAS & MERCADO
        ══════════════════════════════════════════════ */}
          {activeView === 'mercado' && (
            <div className="animate-fade-in">
              <SectionDivider
                id="mercado"
                icon={Landmark}
                title="Tasas & Mercado"
                description="Tasas de interés, bonos soberanos, acciones Merval, CEDEARs, commodities y futuros"
                badge="BCRA · INDEC · BYMA"
                badgeColor="emerald"
              />

              {/* Sub-Tabs de Mercado */}
              <div className="flex flex-wrap gap-2 p-1.5 bg-white/5 rounded-2xl border border-white/10 my-6 max-w-md">
                <button
                  onClick={() => setMarketTab('tasas')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    marketTab === 'tasas'
                      ? 'bg-accent-primary text-white shadow-lg shadow-accent-primary/20'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <Landmark size={14} />
                  Tasas & Renta Fija
                </button>
                <button
                  onClick={() => setMarketTab('mercados')}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition-all ${
                    marketTab === 'mercados'
                      ? 'bg-accent-primary text-white shadow-lg shadow-accent-primary/20'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <BarChart3 size={14} />
                  Acciones & Mercados
                </button>
              </div>

              {marketTab === 'tasas' && (
                <RevealSuspense fallback={<SectionSkeleton cards={4} cols={2} height="h-44" />}>
                  <div className="space-y-6 pb-4">
                    <LiveBondsPanel />
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <InterestRates />
                      <EquilibriumDollar />
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <ReservasBCRA />
                      <InflationBreakdown />
                    </div>
                    <div id="cotizaciones" className="grid grid-cols-1 lg:grid-cols-2 gap-6 scroll-mt-32">
                      <PlazoFijoBancos />
                      <FCIMoneyMarket />
                    </div>
                  </div>
                </RevealSuspense>
              )}

              {marketTab === 'mercados' && (
                <RevealSuspense fallback={<SectionSkeleton cards={4} cols={2} height="h-44" />}>
                  <div className="space-y-6 pb-4">
                    <MacroDashboard />
                    <DolarConvergencia />
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <MervalTop20 />
                      <CedearsPanel cclRate={arbitrage?.dolares?.ccl?.venta ?? 1200} />
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <CryptoDashboard cclRate={arbitrage?.dolares?.ccl?.venta ?? 1200} />
                      <CommoditiesMonitor />
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <ROFEXPanel />
                      <FuturosRofex />
                    </div>
                  </div>
                </RevealSuspense>
              )}
            </div>
          )}

          {/* ═══════════════════════════════════════════════
            SECCIÓN 3: ARBITRAJE & COTIZACIONES
        ══════════════════════════════════════════════ */}
          {activeView === 'arbitrage' && (
            <div className="animate-fade-in">
              <SectionDivider
                id="arbitrage"
                icon={Zap}
                title="Arbitraje & Cotizaciones"
                description="Oportunidades de arbitraje en tiempo real entre tipos de cambio con guía paso a paso"
                badge="REAL-TIME"
                badgeColor="amber"
              />

              <RevealSuspense fallback={<SectionSkeleton cards={2} cols={2} height="h-96" />}>
                <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 pt-6 pb-4 items-start">
                  {/* Columna Izquierda: Oportunidades + Scanner + Rulo del Día + Matriz */}
                  <div className="xl:col-span-7 flex flex-col gap-6">
                    <ArbitrageHub
                      opportunities={arbitrage?.opportunities ?? []}
                      history={arbitrage?.history ?? []}
                      updatedAt={arbitrage?.dolares?.blue?.fechaActualizacion}
                      isEstimated={Object.values(arbitrage?.dolares ?? {}).some(quote => quote?.isEstimated) || arbitrage?.opportunities.some(opportunity => opportunity.isEstimated)}
                      loading={loading}
                    />
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <RuloScanner />
                      <RuloDelDia />
                    </div>
                    <RulosMatrix />
                  </div>

                  {/* Columna Derecha: Calculadora + Spreads + Alertas + Plataformas */}
                  <div className="xl:col-span-5 flex flex-col gap-5">
                    <ArbitrageCalculator
                      blueBid={arbitrage?.dolares?.blue?.compra ?? 0}
                      mepAsk={arbitrage?.dolares?.mep?.venta ?? 0}
                      cryptoAsk={rate?.ask ?? 0}
                      loading={loading}
                    />
                    <SpreadTracker dolares={arbitrage?.dolares} loading={loading} />
                    <PriceAlerts
                      prices={{
                        blue: arbitrage?.dolares?.blue?.venta ?? 0,
                        mep: arbitrage?.dolares?.mep?.venta ?? 0,
                        oficial: arbitrage?.dolares?.oficial?.venta ?? 0,
                        crypto: rate?.ask ?? 0
                      }}
                    />
                    <PlatformList
                      platforms={arbitrage?.dolares ? [
                        { name: 'Dólar MEP', ask: arbitrage.dolares.mep?.venta ?? 0, icon: '🏦' },
                        { name: 'Dólar CCL', ask: arbitrage.dolares.ccl?.venta ?? 0, icon: '🌎' },
                        { name: 'Dólar Blue', ask: arbitrage.dolares.blue?.venta ?? 0, icon: '💎' },
                        { name: 'Dólar Cripto', ask: rate?.ask ?? 0, icon: '⚡' },
                        { name: 'Dólar Oficial', ask: arbitrage.dolares.oficial?.venta ?? 0, icon: '🏛️' },
                      ].filter(p => p.ask > 0).sort((a, b) => a.ask - b.ask) : []}
                      loading={loading}
                    />
                  </div>
                </div>
              </RevealSuspense>
            </div>
          )}

          {/* ═══════════════════════════════════════════════
            SECCIÓN 4: HERRAMIENTAS & CALCULADORAS (ORGANIZADO EN TABS)
        ══════════════════════════════════════════════ */}
          {activeView === 'herramientas' && (
            <div className="animate-fade-in">
              <SectionDivider
                id="herramientas"
                icon={Wrench}
                title="Herramientas & Calculadoras"
                description="Calculadoras financieras especializadas: consumo, créditos, inflación y rendimientos de arbitraje"
                badgeColor="violet"
              />

              {/* Sub-Tabs de Navegación */}
              <div className="flex flex-wrap gap-2 p-1.5 bg-white/5 rounded-2xl border border-white/10 my-6 max-w-xl">
                <button
                  onClick={() => setToolsTab('consumo')}
                  className={`flex items-center gap-2 py-2 px-4 text-xs font-bold rounded-xl transition-all ${
                    toolsTab === 'consumo'
                      ? 'bg-accent-primary text-white shadow-md'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <ShoppingCart size={14} />
                  <span>Consumo & Ahorro</span>
                </button>
                <button
                  onClick={() => setToolsTab('creditos')}
                  className={`flex items-center gap-2 py-2 px-4 text-xs font-bold rounded-xl transition-all ${
                    toolsTab === 'creditos'
                      ? 'bg-accent-primary text-white shadow-md'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <BankIcon size={14} />
                  <span>Créditos & UVA</span>
                </button>
                <button
                  onClick={() => setToolsTab('inversion')}
                  className={`flex items-center gap-2 py-2 px-4 text-xs font-bold rounded-xl transition-all ${
                    toolsTab === 'inversion'
                      ? 'bg-accent-primary text-white shadow-md'
                      : 'text-slate-400 hover:text-white hover:bg-white/5'
                  }`}
                >
                  <InvestmentIcon size={14} />
                  <span>Inversión & Retornos</span>
                </button>
              </div>

              {/* Tab 1: Consumo & Ahorro */}
              {toolsTab === 'consumo' && (
                <RevealSuspense fallback={<SectionSkeleton cards={4} cols={2} height="h-48" />}>
                  <div className="space-y-6 pb-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <DolarTarjetaCalculator />
                      <SalaryCalculator />
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <InflationCalculator />
                      <CERCalculator />
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <SavingsCalculator />
                      <GoalPlanner />
                    </div>
                    <CanastaEnDolares
                      blue={arbitrage?.dolares?.blue?.venta}
                      oficial={arbitrage?.dolares?.oficial?.venta}
                      mep={arbitrage?.dolares?.mep?.venta}
                      ccl={arbitrage?.dolares?.ccl?.venta}
                    />
                    <MultiCurrencyComparator blueRate={arbitrage?.dolares?.blue?.venta} />
                  </div>
                </RevealSuspense>
              )}

              {/* Tab 2: Créditos & Deuda */}
              {toolsTab === 'creditos' && (
                <RevealSuspense fallback={<SectionSkeleton cards={2} cols={2} height="h-52" />}>
                  <div className="space-y-6 pb-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <UVALoanSimulator />
                      <LoanSimulator />
                    </div>
                    <TaxCalculator />
                  </div>
                </RevealSuspense>
              )}

              {/* Tab 3: Inversión & Retornos */}
              {toolsTab === 'inversion' && (
                <RevealSuspense fallback={<SectionSkeleton cards={4} cols={2} height="h-48" />}>
                  <div className="space-y-6 pb-4">
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <ReturnComparator />
                      <RealRateCalculator />
                    </div>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                      <BondCalculator />
                      <RuloBacktester />
                    </div>
                    <SmartRecommendation
                      blue={arbitrage?.dolares?.blue?.venta}
                      oficial={arbitrage?.dolares?.oficial?.venta}
                      mep={arbitrage?.dolares?.mep?.venta}
                      ccl={arbitrage?.dolares?.ccl?.venta}
                      inflation={economics?.macro?.inflation?.mensual ?? 4}
                    />
                  </div>
                </RevealSuspense>
              )}
            </div>
          )}

          {/* ═══════════════════════════════════════════════
            SECCIÓN 5: ANÁLISIS TÉCNICO
        ══════════════════════════════════════════════ */}
          {activeView === 'charts' && (
            <div className="animate-fade-in">
              <SectionDivider
                id="charts"
                icon={LineChart}
                title="Análisis Técnico"
                description="Gráficos históricos, curva de rendimientos, matriz de correlaciones y carry trade"
                badgeColor="cyan"
              />

              <RevealSuspense fallback={<SectionSkeleton cards={3} cols={3} height="h-64" />}>
                <div className="space-y-6 pt-6 pb-4">
                  {/* Chart cards */}
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    <ChartCard title="Evolución Dólar" indicator="blue" color="#3b82f6" />
                    <ChartCard title="Riesgo País (Histórico)" indicator="risk" color="#ef4444" />
                    <ChartCard title="Evolución Inflación" indicator="inflation" color="#f59e0b" />
                  </div>

                  <YieldCurve />
                  <CorrelationHeatmap />

                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <AssetComparer />
                    <CorrelacionDolarInflacion />
                    <CarryTradeMonitor />
                  </div>
                </div>
              </RevealSuspense>
            </div>
          )}

          {/* ═══════════════════════════════════════════════
            SECCIÓN 6: PORTFOLIO, NOTICIAS & CALENDARIO
        ══════════════════════════════════════════════ */}
          {activeView === 'portfolio' && (
            <div className="animate-fade-in">
              <SectionDivider
                id="portfolio"
                icon={Newspaper}
                title="Portfolio, Noticias & Calendario"
                description="Seguimiento de cartera unificado, distribución de activos, noticias financieras y agenda económica"
                badgeColor="rose"
              />

              <RevealSuspense fallback={<SectionSkeleton cards={2} cols={2} height="h-[600px]" />}>
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-6 pb-4 items-start">
                  <div className="lg:col-span-7">
                    <PortfolioTracker
                      currentPrices={{
                        blue: arbitrage?.dolares?.blue?.venta ?? 0,
                        mep: arbitrage?.dolares?.mep?.venta ?? 0,
                        crypto: rate?.ask ?? 0
                      }}
                    />
                  </div>
                  <div className="lg:col-span-5 flex flex-col gap-6">
                    <div id="news" className="scroll-mt-32">
                      <NewsFeed />
                    </div>
                    <div id="calendar" className="scroll-mt-32">
                      <EconomicCalendar />
                    </div>
                  </div>
                </div>
              </RevealSuspense>
            </div>
          )}

        </div>
      </Layout>
      <Suspense fallback={null}>
        {shortcutsOpen && <KeyboardShortcutsModal open onClose={() => setShortcutsOpen(false)} />}
        {searchOpen && <GlobalSearchModal open onClose={() => setSearchOpen(false)} />}
        {glossaryOpen && <FinancialGlossary open onClose={() => setGlossaryOpen(false)} />}
      </Suspense>
      <PWAInstallBanner />
      <ReloadPrompt />
      <OnboardingTour onViewChange={setActiveView} />
      <MobileNavBar activeView={activeView} onViewChange={setActiveView} />
      <Suspense fallback={null}>
        <AIChat />
        <AdminDashboard />
      </Suspense>
    </>
  );
}

export default App;
