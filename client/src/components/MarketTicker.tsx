import React, { useRef, useState } from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

interface TickerItem {
    label: string;
    value: string;
    change?: number;
    prefix?: string;
    suffix?: string;
}

interface DolarQuote { venta?: number; compra?: number }

interface MarketTickerProps {
    rate?: import('../types').PriceData | null;
    dolares?: Record<string, DolarQuote | undefined>;
    global?: import('../types').GlobalIndex[];
    merval?: import('../types').StockItem[];
}

const TickerCell: React.FC<{ item: TickerItem }> = ({ item }) => {
    const isPos = item.change !== undefined && item.change > 0;
    const isNeg = item.change !== undefined && item.change < 0;
    const color = isPos ? 'text-emerald-400' : isNeg ? 'text-rose-400' : 'text-slate-300';

    return (
        <span className="inline-flex items-center gap-2 px-5 border-r border-white/[0.06] shrink-0 hover:bg-white/[0.02] transition-colors duration-200 cursor-default">
            <span className="text-slate-500 text-[10px] font-bold uppercase tracking-widest">{item.label}</span>
            <span className={`font-mono font-bold text-xs ${color} transition-colors duration-200`}>
                {item.prefix}{item.value}{item.suffix}
            </span>
            {item.change !== undefined && (
                <span className={`text-[9px] font-bold ${color} flex items-center gap-0.5 transition-colors duration-200`}>
                    {isPos ? <TrendingUp size={9} /> : isNeg ? <TrendingDown size={9} /> : <Minus size={9} />}
                    {Math.abs(item.change).toFixed(2)}%
                </span>
            )}
        </span>
    );
};

export const MarketTicker: React.FC<MarketTickerProps> = ({ rate, dolares, global = [], merval = [] }) => {
    const trackRef = useRef<HTMLDivElement>(null);
    const [paused, setPaused] = useState(false);

    // Build ticker items from available data
    const items: TickerItem[] = [
        rate?.ask && { label: 'USDT/ARS', value: rate.ask.toFixed(0), prefix: '$' },
        dolares?.blue?.venta && { label: 'BLUE', value: dolares.blue.venta.toFixed(0), prefix: '$' },
        dolares?.mep?.venta && { label: 'MEP', value: dolares.mep.venta.toFixed(0), prefix: '$' },
        dolares?.ccl?.venta && { label: 'CCL', value: dolares.ccl.venta.toFixed(0), prefix: '$' },
        dolares?.oficial?.venta && { label: 'OFICIAL', value: dolares.oficial.venta.toFixed(0), prefix: '$' },
        ...global.slice(0, 6).map(item => ({
            label: `${item.symbol?.replace('-USD', '').replace('^', '').replace('=F', '') || item.name}${item.isEstimated || item.estimated ? ' (Estimado)' : ''}`,
            value: item.price >= 1000
                ? item.price.toLocaleString('en-US', { maximumFractionDigits: 0 })
                : item.price.toFixed(2),
            change: item.change,
            prefix: item.symbol?.includes('=F') || !item.symbol?.includes('^') ? '$' : '',
        })),
        ...merval.slice(0, 4).map(s => ({
            label: `${s.ticker}${s.isEstimated || s.estimated ? ' (Estimado)' : ''}`,
            value: s.price?.toFixed(0) ?? '-',
            change: s.change,
            prefix: '$',
        })),
    ].filter(Boolean) as TickerItem[];

    // Duplicate for seamless loop
    const allItems = [...items, ...items];

    return (
        <div
            className="w-full bg-bg-app border-b border-border-subtle overflow-hidden relative"
            style={{ height: '36px' }}
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
        >
            {/* Left fade */}
            <div className="absolute left-0 top-0 bottom-0 w-12 z-10 pointer-events-none" style={{ background: 'linear-gradient(to right, var(--bg-app), transparent)' }} />
            {/* Right fade */}
            <div className="absolute right-0 top-0 bottom-0 w-12 z-10 pointer-events-none" style={{ background: 'linear-gradient(to left, var(--bg-app), transparent)' }} />

            {/* Paused indicator */}
            {paused && (
                <div className="absolute left-1/2 -translate-x-1/2 top-1/2 -translate-y-1/2 z-20 pointer-events-none">
                    <span className="flex items-center gap-1.5 text-[9px] font-bold text-slate-300 bg-bg-elevated border border-border-subtle px-3 py-1 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse"></span>
                        Pausado
                    </span>
                </div>
            )}

            <div
                ref={trackRef}
                className="flex items-center h-full"
                style={{
                    animation: paused ? 'none' : 'ticker-scroll 60s linear infinite',
                    whiteSpace: 'nowrap',
                }}
            >
                {allItems.map((item, i) => (
                    <TickerCell key={i} item={item} />
                ))}
            </div>

            <style>{`
                @keyframes ticker-scroll {
                    0%   { transform: translateX(0); }
                    100% { transform: translateX(-50%); }
                }
            `}</style>
        </div>
    );
};
