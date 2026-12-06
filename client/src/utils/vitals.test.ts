import { describe, it, expect, vi } from 'vitest';
import { createVitalsReporter } from './vitals';
import type { Metric } from 'web-vitals';

const metric = (name: string, value: number) => ({ name, value }) as Metric;

describe('createVitalsReporter', () => {
    it('envía el batch de métricas una sola vez por página', () => {
        const send = vi.fn(() => true);
        const { report, flush } = createVitalsReporter(send, '/');

        report(metric('LCP', 1200));
        report(metric('CLS', 0.05));
        report(metric('INP', 80));
        report(metric('LCP', 1400)); // LCP puede reportarse varias veces: se queda el último

        expect(flush()).toBe(true);
        expect(send).toHaveBeenCalledTimes(1);

        const [url, body] = send.mock.calls[0] as unknown as [string, string];
        expect(url).toContain('/analytics/vitals');
        expect(JSON.parse(body)).toEqual({
            vitals: [
                { metric: 'LCP', value: 1400 },
                { metric: 'CLS', value: 0.05 },
                { metric: 'INP', value: 80 },
            ],
            page: '/',
        });
    });

    it('no reenvía tras el primer flush ni envía si no hay métricas', () => {
        const send = vi.fn(() => true);
        const { report, flush } = createVitalsReporter(send, '/');

        expect(flush()).toBe(false); // nada que enviar
        report(metric('FCP', 300));
        flush();
        report(metric('INP', 50));
        expect(flush()).toBe(false); // ya enviado
        expect(send).toHaveBeenCalledTimes(1);
    });
});
