import { useEffect, useRef } from 'react';
import type { RefObject } from 'react';

const FOCUSABLE_SELECTOR = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[tabindex]:not([tabindex="-1"])',
].join(', ');

/**
 * Trampa de foco para modales/diálogos.
 *
 * - Al activarse, enfoca el primer elemento focuseable dentro del contenedor
 *   (o el contenedor mismo si no hay ninguno).
 * - Tab / Shift+Tab ciclan dentro del contenedor.
 * - Escape invoca `onEscape` (típicamente `onClose`).
 * - Al desactivarse, restaura el foco al elemento previamente enfocado.
 */
export function useFocusTrap(
    active: boolean,
    containerRef: RefObject<HTMLElement | null>,
    onEscape?: () => void,
): void {
    const escapeRef = useRef(onEscape);
    useEffect(() => { escapeRef.current = onEscape; }, [onEscape]);

    useEffect(() => {
        if (!active) return;
        const container = containerRef.current;
        const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;

        const focusable = () => [...(container?.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR) ?? [])]
            .filter(el => el.offsetParent !== null || el === document.activeElement);

        const items = focusable();
        if (items.length) items[0].focus();
        else if (container && container.tabIndex >= 0) container.focus();

        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.preventDefault();
                escapeRef.current?.();
                return;
            }
            if (event.key !== 'Tab') return;
            const nodes = focusable();
            if (!nodes.length) {
                event.preventDefault();
                return;
            }
            const first = nodes[0];
            const last = nodes[nodes.length - 1];
            const current = document.activeElement;
            if (event.shiftKey) {
                if (current === first || !container?.contains(current)) {
                    event.preventDefault();
                    last.focus();
                }
            } else if (current === last || !container?.contains(current)) {
                event.preventDefault();
                first.focus();
            }
        };

        document.addEventListener('keydown', handleKeyDown);
        return () => {
            document.removeEventListener('keydown', handleKeyDown);
            previous?.focus();
        };
    }, [active, containerRef]);
}
