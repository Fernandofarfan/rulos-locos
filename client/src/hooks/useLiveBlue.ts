import { useRef, useState, useCallback } from 'react';
import { toast } from 'sonner';
import { useArbitrageStream } from './useRealtime';
import { useSoundAlert } from './useSoundAlert';
import { useVoiceAlert } from './useVoiceAlert';

interface LiveBlueData {
    price: number;
    prevPrice: number;
    change: number;
    changePct: number;
    timestamp: number;
    connected: boolean;
}

const DEFAULT: LiveBlueData = {
    price: 0, prevPrice: 0, change: 0, changePct: 0, timestamp: 0, connected: false,
};

interface UseLiveBlueOptions {
    alertThresholdPct?: number; // % change that triggers sound alert (default 1)
    soundEnabled?: boolean;
    voiceEnabled?: boolean;
}

export function useLiveBlue(opts: UseLiveBlueOptions = {}): LiveBlueData {
    const { alertThresholdPct = 1, soundEnabled = true, voiceEnabled = false } = opts;
    const [data, setData] = useState<LiveBlueData>(DEFAULT);
    const prevPriceRef = useRef(0);
    const { play } = useSoundAlert();
    const { speakPriceChange } = useVoiceAlert();

    const handleArbitrageUpdate = useCallback((payload: {
        dolares?: { blue?: { venta?: number } }
    }) => {
        const price = payload?.dolares?.blue?.venta ?? 0;
        if (price <= 0) return;

        const prev = prevPriceRef.current;
        const change = prev > 0 ? price - prev : 0;
        const changePct = prev > 0 ? (change / prev) * 100 : 0;

        prevPriceRef.current = price;

        setData({
            price,
            prevPrice: prev,
            change,
            changePct,
            timestamp: Date.now(),
            connected: true,
        });

        // Sound + toast alerts if price moved significantly
        if (prev > 0 && Math.abs(changePct) >= alertThresholdPct) {
            const formatted = `$${price.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`;
            if (changePct > 0) {
                if (soundEnabled) play('up');
                if (voiceEnabled) speakPriceChange('dólar blue', price, 'sube');
                toast.success(`Blue ▲ +${changePct.toFixed(1)}%`, {
                    description: `El dólar blue sube a ${formatted}`,
                    duration: 5000,
                });
            } else {
                if (soundEnabled) play('down');
                if (voiceEnabled) speakPriceChange('dólar blue', price, 'baja');
                toast.warning(`Blue ▼ ${changePct.toFixed(1)}%`, {
                    description: `El dólar blue baja a ${formatted}`,
                    duration: 5000,
                });
            }
        }
    }, [alertThresholdPct, soundEnabled, voiceEnabled, play, speakPriceChange]);

    const { connected } = useArbitrageStream(handleArbitrageUpdate);
    return { ...data, connected };
}
