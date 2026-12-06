import { onCLS, onFCP, onINP, onLCP, onTTFB, type Metric } from 'web-vitals';

interface VitalEntry { metric: string; value: number }
type SendFn = (url: string, body: string) => boolean;

const API_BASE = import.meta.env.VITE_API_URL || '/api';

function beaconSend(url: string, body: string): boolean {
    try {
        if (!navigator.sendBeacon) return false;
        return navigator.sendBeacon(url, new Blob([body], { type: 'application/json' }));
    } catch {
        return false;
    }
}

/**
 * Acumulador de Web Vitals que se reporta UNA sola vez por carga de página.
 * Exportado por separado para hacerlo testeable (se puede inyectar `send`).
 */
export function createVitalsReporter(send: SendFn, page: string) {
    const metrics = new Map<string, number>();
    let sent = false;

    const report = (m: Metric) => { metrics.set(m.name, m.value); };

    const flush = (): boolean => {
        if (sent || metrics.size === 0) return false;
        sent = true;
        const vitals: VitalEntry[] = [...metrics].map(([metric, value]) => ({ metric, value }));
        return send(`${API_BASE}/analytics/vitals`, JSON.stringify({ vitals, page }));
    };

    return { report, flush };
}

/**
 * Registra LCP, CLS, INP, FCP y TTFB y las envía al backend con sendBeacon
 * cuando la página queda oculta (o a los 15s como fallback).
 */
export function initWebVitals(): void {
    const { report, flush } = createVitalsReporter(beaconSend, window.location.pathname || '/');

    onLCP(report);
    onCLS(report);
    onINP(report);
    onFCP(report);
    onTTFB(report);

    document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') flush();
    });
    window.addEventListener('pagehide', flush);
    // Fallback: algunos navegadores reportan las métricas antes de ocultar la página.
    setTimeout(flush, 15_000);
}
