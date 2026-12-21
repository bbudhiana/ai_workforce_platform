import { router } from '@inertiajs/react';
import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useReducer,
    type Dispatch,
    type ReactNode,
} from 'react';
import { workforceReducer } from './logic';
import type { WorkforceAction, WorkforceState } from './types';

interface WorkforceContextValue {
    state: WorkforceState;
    dispatch: Dispatch<WorkforceAction>;
}

const WorkforceContext = createContext<WorkforceContextValue | null>(null);

function reportError(errors: Record<string, string>) {
    const message =
        Object.values(errors)[0] ?? 'The server rejected that change.';
    window.dispatchEvent(
        new CustomEvent('workforce-toast', {
            detail: { message, tone: 'warning' },
        }),
    );
}

const options = {
    preserveScroll: true,
    preserveState: true,
    onError: reportError,
};

export function WorkforceProvider({
    children,
    initial,
}: {
    children: ReactNode;
    initial: WorkforceState;
}) {
    const [state, dispatch] = useReducer(workforceReducer, initial);

    // Each Inertia visit delivers fresh server state; keep the local reducer in sync.
    useEffect(() => {
        dispatch({ type: 'HYDRATE', state: initial });
    }, [initial]);

    const dispatchAction = useCallback((action: WorkforceAction) => {
        switch (action.type) {
            case 'ASSIGN_TASK':
                return router.post('/tasks', action.input, options);
            case 'SET_TASK_STATUS':
                return router.patch(
                    `/tasks/${action.id}/status`,
                    { status: action.status },
                    options,
                );
            case 'RUN_TASK_AI':
                return router.post(`/tasks/${action.id}/ai`, {}, options);
            case 'REQUEST_TASK_APPROVAL':
                return router.post(
                    `/tasks/${action.id}/approval`,
                    { note: action.note ?? '' },
                    options,
                );
            case 'DECIDE_APPROVAL':
                return router.patch(
                    `/approvals/${action.id}`,
                    { decision: action.decision, note: action.note },
                    options,
                );
            case 'TOGGLE_AGENT':
                return router.patch(`/agents/${action.id}/status`, {}, options);
            case 'INSTRUCT_AGENT':
                return router.post(
                    `/agents/${action.id}/instructions`,
                    { message: action.message },
                    options,
                );
            case 'TOGGLE_WORKFLOW':
                return router.patch(
                    `/workflows/${action.id}/status`,
                    {},
                    options,
                );
            case 'RUN_WORKFLOW':
                return router.post(`/workflows/${action.id}/run`, {}, options);
            case 'TOGGLE_BOOKMARK':
                return router.patch(
                    `/documents/${action.id}/bookmark`,
                    {},
                    options,
                );
            case 'ADD_DOC':
                return router.post('/documents', action.input, options);
            case 'ADVANCE_LEAD':
                return router.patch(`/leads/${action.id}/advance`, {}, options);
            case 'ADD_LEAD':
                return router.post('/leads', action.input, options);
            case 'SET_CONTENT_STATUS':
                return router.patch(
                    `/content/${action.id}/status`,
                    { status: action.status },
                    options,
                );
            case 'ADD_CONTENT':
                return router.post('/content', action.input, options);
            case 'UPDATE_SETTINGS':
                return router.patch(
                    '/settings/workspace',
                    action.patch,
                    options,
                );
            default:
                dispatch(action);
        }
    }, []);

    return (
        <WorkforceContext.Provider value={{ state, dispatch: dispatchAction }}>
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
