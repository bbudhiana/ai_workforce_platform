import { createContext, useContext } from 'react';
import type { AgentId, PageId } from './types';

export type ToastTone = 'success' | 'info' | 'warning' | 'danger';

export interface UIContextValue {
    navigate: (page: PageId) => void;
    openAgent: (id: AgentId) => void;
    openTask: (id: string) => void;
    openNewTask: (presetAgentId?: AgentId) => void;
    openDoc: (id: string) => void;
    openNewDoc: () => void;
    openContent: (id: string) => void;
    openNewContent: () => void;
    openNewLead: () => void;
    openPalette: () => void;
    toast: (message: string, tone?: ToastTone) => void;
}

export const UIContext = createContext<UIContextValue | null>(null);

export function useUI() {
    const value = useContext(UIContext);
    if (!value) throw new Error('useUI must be used inside the UI provider');
    return value;
}
