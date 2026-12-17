import { useEffect } from 'react';

export function useEscape(active: boolean, onEscape: () => void) {
    useEffect(() => {
        if (!active) return;
        const handler = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                event.stopPropagation();
                onEscape();
            }
        };
        window.addEventListener('keydown', handler);
        return () => window.removeEventListener('keydown', handler);
    }, [active, onEscape]);
}

export function useBodyLock(locked: boolean) {
    useEffect(() => {
        if (!locked) return;
        const previous = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        return () => {
            document.body.style.overflow = previous;
        };
    }, [locked]);
}
