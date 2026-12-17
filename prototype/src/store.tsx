import {
    createContext,
    useContext,
    useEffect,
    useReducer,
    type Dispatch,
    type ReactNode,
} from 'react';
import { initialState } from './data';
import { workforceReducer } from './logic';
import type { WorkforceAction, WorkforceState } from './types';

const STORAGE_KEY = 'indoez-ai-workforce-v1';

function loadState(): WorkforceState {
    if (typeof window === 'undefined') return structuredClone(initialState);
    try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (!raw) return structuredClone(initialState);
        const parsed = JSON.parse(raw) as Partial<WorkforceState>;
        if (
            !Array.isArray(parsed.agents) ||
            !Array.isArray(parsed.tasks) ||
            !Array.isArray(parsed.approvals)
        ) {
            return structuredClone(initialState);
        }
        return {
            ...structuredClone(initialState),
            ...parsed,
            settings: { ...initialState.settings, ...parsed.settings },
        };
    } catch {
        return structuredClone(initialState);
    }
}

interface WorkforceContextValue {
    state: WorkforceState;
    dispatch: Dispatch<WorkforceAction>;
}

const WorkforceContext = createContext<WorkforceContextValue | null>(null);

export function WorkforceProvider({ children }: { children: ReactNode }) {
    const [state, dispatch] = useReducer(
        workforceReducer,
        undefined,
        loadState,
    );

    useEffect(() => {
        try {
            window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
        } catch {
            // Storage can be full or blocked; the in-memory session still works.
        }
    }, [state]);

    return (
        <WorkforceContext.Provider value={{ state, dispatch }}>
            {children}
        </WorkforceContext.Provider>
    );
}

export function useWorkforce() {
    const value = useContext(WorkforceContext);
    if (!value)
        throw new Error('useWorkforce must be used inside WorkforceProvider');
    return value;
}
