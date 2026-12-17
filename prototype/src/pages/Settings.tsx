import { useEffect, useState, type FormEvent } from 'react';
import {
    Bot,
    BrainCircuit,
    Database,
    GitBranch,
    Globe,
    Lock,
    MessageSquare,
    Plug,
    RotateCcw,
    Save,
    ShieldCheck,
    Users,
    Workflow as WorkflowIcon,
} from 'lucide-react';
import { useWorkforce } from '../store';
import type { Settings } from '../types';
import { useUI } from '../ui-context';
import { AgentAvatar, PageHeader, Pill, Switch } from '../components/ui';

type ToggleKey =
    | 'requireApproval'
    | 'twoFactor'
    | 'auditLog'
    | 'autoRunLowRisk'
    | 'dailyDigest';

const guardrails: Array<{
    key: ToggleKey;
    title: string;
    description: string;
}> = [
    {
        key: 'requireApproval',
        title: 'Founder approval for external actions',
        description:
            'Client emails, publishing, spend, and production releases always wait for sign-off.',
    },
    {
        key: 'autoRunLowRisk',
        title: 'Auto-run low-risk workflows',
        description:
            'Let internal research, CRM hygiene, and daily summaries run without a manual trigger.',
    },
    {
        key: 'auditLog',
        title: 'Immutable audit log',
        description:
            'Record every agent action, approval decision, and settings change for review.',
    },
    {
        key: 'twoFactor',
        title: 'Two-factor authentication',
        description:
            'Require a second factor for every Founder sign-in on a new device.',
    },
];

const integrations: Array<{
    name: string;
    purpose: string;
    state: 'demo' | 'off';
    icon: typeof Plug;
}> = [
    {
        name: 'OpenAI API',
        purpose: 'Reasoning and agent coordination',
        state: 'demo',
        icon: BrainCircuit,
    },
    {
        name: 'n8n',
        purpose: 'Workflow orchestration and triggers',
        state: 'demo',
        icon: WorkflowIcon,
    },
    {
        name: 'PostgreSQL',
        purpose: 'Workforce data store',
        state: 'demo',
        icon: Database,
    },
    {
        name: 'GitHub',
        purpose: 'Code deliverables and pull requests',
        state: 'off',
        icon: GitBranch,
    },
    {
        name: 'Google Workspace',
        purpose: 'Documents, calendar, and email',
        state: 'off',
        icon: Globe,
    },
    {
        name: 'Slack',
        purpose: 'Founder notifications and alerts',
        state: 'off',
        icon: MessageSquare,
    },
];

const timezones = [
    'Asia/Jakarta (GMT+7)',
    'Asia/Makassar (GMT+8)',
    'Asia/Jayapura (GMT+9)',
    'UTC',
];

export function SettingsPage() {
    const { state, dispatch } = useWorkforce();
    const { toast } = useUI();
    const [workspaceName, setWorkspaceName] = useState(
        state.settings.workspaceName,
    );
    const [timezone, setTimezone] = useState(state.settings.timezone);
    const [confirmReset, setConfirmReset] = useState(false);

    useEffect(() => {
        setWorkspaceName(state.settings.workspaceName);
        setTimezone(state.settings.timezone);
    }, [state.settings.workspaceName, state.settings.timezone]);

    const dirty =
        workspaceName.trim() !== state.settings.workspaceName ||
        timezone !== state.settings.timezone;
    const dian = state.agents.find((agent) => agent.id === 'dian');

    function update(patch: Partial<Settings>) {
        dispatch({ type: 'UPDATE_SETTINGS', patch });
    }

    function saveWorkspace(event: FormEvent) {
        event.preventDefault();
        const name = workspaceName.trim();
        if (!name) {
            toast('Workspace name cannot be empty.', 'warning');
            return;
        }
        update({ workspaceName: name, timezone });
        toast('Workspace settings saved.', 'success');
    }

    function resetDemo() {
        if (!confirmReset) {
            setConfirmReset(true);
            return;
        }
        dispatch({ type: 'RESET' });
        setConfirmReset(false);
        toast('Demo data restored to its original state.', 'success');
    }

    return (
        <div className="mx-auto w-full max-w-[1480px] space-y-5 px-4 py-6 sm:px-6 sm:py-7 xl:px-8">
            <PageHeader
                eyebrow="System Settings"
                title="System Settings"
                description="Workspace preferences, guardrails, integrations, and access. Settings persist in this browser only for the prototype."
            >
                <Pill tone="cyan" dot>
                    Prototype mode
                </Pill>
            </PageHeader>

            <div className="grid items-start gap-5 xl:grid-cols-12">
                <div className="space-y-5 xl:col-span-7">
                    <section
                        aria-labelledby="workspace-title"
                        className="panel p-5 sm:p-6"
                    >
                        <div className="flex items-start gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-electric/25 bg-electric/12 text-electric-soft">
                                <Globe size={16} />
                            </span>
                            <div>
                                <h2
                                    id="workspace-title"
                                    className="font-display text-lg font-semibold tracking-[-0.025em] text-white"
                                >
                                    Workspace
                                </h2>
                                <p className="mt-1 text-[12.5px] text-dim">
                                    How the AI Operations Center identifies and
                                    schedules work.
                                </p>
                            </div>
                        </div>

                        <form
                            onSubmit={saveWorkspace}
                            className="mt-5 space-y-4"
                        >
                            <div className="grid gap-4 sm:grid-cols-2">
                                <div>
                                    <label
                                        htmlFor="workspace-name"
                                        className="field-label"
                                    >
                                        Workspace name
                                    </label>
                                    <input
                                        id="workspace-name"
                                        value={workspaceName}
                                        onChange={(event) =>
                                            setWorkspaceName(event.target.value)
                                        }
                                        className="input"
                                        placeholder="IndoEZ HQ"
                                    />
                                </div>
                                <div>
                                    <label
                                        htmlFor="workspace-timezone"
                                        className="field-label"
                                    >
                                        Timezone
                                    </label>
                                    <select
                                        id="workspace-timezone"
                                        value={timezone}
                                        onChange={(event) =>
                                            setTimezone(event.target.value)
                                        }
                                        className="input"
                                    >
                                        {timezones.map((zone) => (
                                            <option key={zone} value={zone}>
                                                {zone}
                                            </option>
                                        ))}
                                    </select>
                                </div>
                            </div>

                            <div className="flex items-center justify-between gap-4 rounded-xl border border-white/[0.07] bg-white/[0.022] px-3.5 py-3">
                                <div>
                                    <div className="text-[12.5px] font-semibold text-white">
                                        Daily Founder digest
                                    </div>
                                    <div className="mt-0.5 text-[11.5px] leading-relaxed text-dim">
                                        Send one morning summary of progress,
                                        risks, and decisions needed.
                                    </div>
                                </div>
                                <Switch
                                    checked={state.settings.dailyDigest}
                                    onChange={(next) =>
                                        update({ dailyDigest: next })
                                    }
                                    label="Daily Founder digest"
                                />
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                                <span className="font-mono text-[9.5px] tracking-[0.12em] text-dim uppercase">
                                    {dirty
                                        ? 'Unsaved changes'
                                        : 'All changes saved'}
                                </span>
                                <button
                                    type="submit"
                                    className="btn btn-primary btn-sm"
                                    disabled={!dirty}
                                >
                                    <Save size={14} />
                                    Save workspace
                                </button>
                            </div>
                        </form>
                    </section>

                    <section
                        aria-labelledby="guardrails-title"
                        className="panel p-5 sm:p-6"
                    >
                        <div className="flex items-start gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-mint/25 bg-mint/10 text-mint">
                                <ShieldCheck size={16} />
                            </span>
                            <div>
                                <h2
                                    id="guardrails-title"
                                    className="font-display text-lg font-semibold tracking-[-0.025em] text-white"
                                >
                                    Security &amp; guardrails
                                </h2>
                                <p className="mt-1 text-[12.5px] text-dim">
                                    The rules that decide what agents can do
                                    alone and what stays with you.
                                </p>
                            </div>
                        </div>

                        <ul className="mt-5 divide-y divide-white/[0.065]">
                            {guardrails.map((item) => (
                                <li
                                    key={item.key}
                                    className="flex items-start justify-between gap-5 py-4 first:pt-0 last:pb-0"
                                >
                                    <div>
                                        <div className="flex items-center gap-2 text-[13px] font-semibold text-white">
                                            {item.title}
                                            {item.key === 'requireApproval' &&
                                                state.settings
                                                    .requireApproval && (
                                                    <Pill tone="amber">
                                                        Recommended
                                                    </Pill>
                                                )}
                                        </div>
                                        <p className="mt-1 max-w-xl text-[12px] leading-relaxed text-dim">
                                            {item.description}
                                        </p>
                                    </div>
                                    <Switch
                                        checked={state.settings[item.key]}
                                        onChange={(next) =>
                                            update({ [item.key]: next })
                                        }
                                        label={item.title}
                                    />
                                </li>
                            ))}
                        </ul>

                        {!state.settings.requireApproval && (
                            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber/25 bg-amber/[0.07] px-3.5 py-3 text-[12px] leading-relaxed text-amber">
                                <Lock size={15} className="mt-0.5 shrink-0" />
                                Approval guardrail is off in this demo. In
                                production, external actions should require
                                Founder sign-off.
                            </div>
                        )}
                    </section>
                </div>

                <div className="space-y-5 xl:col-span-5">
                    <section
                        aria-labelledby="integrations-title"
                        className="panel p-5 sm:p-6"
                    >
                        <div className="flex items-start justify-between gap-3">
                            <div className="flex items-start gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan/25 bg-cyan/10 text-cyan">
                                    <Plug size={16} />
                                </span>
                                <div>
                                    <h2
                                        id="integrations-title"
                                        className="font-display text-lg font-semibold tracking-[-0.025em] text-white"
                                    >
                                        Integrations
                                    </h2>
                                    <p className="mt-1 text-[12.5px] text-dim">
                                        No live services are connected in this
                                        prototype.
                                    </p>
                                </div>
                            </div>
                        </div>

                        <ul className="mt-5 space-y-2.5">
                            {integrations.map((integration) => {
                                const Icon = integration.icon;
                                const demo = integration.state === 'demo';
                                return (
                                    <li
                                        key={integration.name}
                                        className="panel-soft flex items-center gap-3 px-3.5 py-3"
                                    >
                                        <span
                                            className={
                                                demo
                                                    ? 'flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border border-electric/25 bg-electric/12 text-electric-soft'
                                                    : 'flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border border-white/10 bg-white/[0.035] text-dim'
                                            }
                                        >
                                            <Icon size={16} />
                                        </span>
                                        <div className="min-w-0 flex-1">
                                            <div className="text-[12.5px] font-semibold text-white">
                                                {integration.name}
                                            </div>
                                            <div className="truncate text-[11px] text-dim">
                                                {integration.purpose}
                                            </div>
                                        </div>
                                        <div className="flex shrink-0 flex-col items-end gap-1.5">
                                            <Pill
                                                tone={demo ? 'cyan' : 'slate'}
                                                dot
                                            >
                                                {demo ? 'Demo' : 'Off'}
                                            </Pill>
                                            <button
                                                type="button"
                                                className="font-mono text-[9px] tracking-[0.1em] text-dim uppercase underline-offset-2 transition hover:text-electric-soft hover:underline"
                                                onClick={() =>
                                                    toast(
                                                        `${integration.name}: credentials and live connections are not wired in this prototype.`,
                                                        'info',
                                                    )
                                                }
                                            >
                                                {demo ? 'Manage' : 'Connect'}
                                            </button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>
                    </section>

                    <section
                        aria-labelledby="access-title"
                        className="panel p-5 sm:p-6"
                    >
                        <div className="flex items-start gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-violet/25 bg-violet/10 text-violet">
                                <Users size={16} />
                            </span>
                            <div>
                                <h2
                                    id="access-title"
                                    className="font-display text-lg font-semibold tracking-[-0.025em] text-white"
                                >
                                    Access &amp; roles
                                </h2>
                                <p className="mt-1 text-[12.5px] text-dim">
                                    Who can see, decide, and execute inside the
                                    workspace.
                                </p>
                            </div>
                        </div>

                        <ul className="mt-5 space-y-3">
                            <li className="flex items-center gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-amber/30 bg-amber/10 font-display text-[11px] font-semibold text-amber">
                                    F
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="text-[12.5px] font-semibold text-white">
                                        Founder
                                    </div>
                                    <div className="text-[11px] text-dim">
                                        Workspace owner · full access and every
                                        approval
                                    </div>
                                </div>
                                <Pill tone="amber">Owner</Pill>
                            </li>
                            {dian && (
                                <li className="flex items-center gap-3">
                                    <AgentAvatar
                                        agent={dian}
                                        size="md"
                                        showStatus
                                    />
                                    <div className="min-w-0 flex-1">
                                        <div className="text-[12.5px] font-semibold text-white">
                                            Dian · CTO Assistant
                                        </div>
                                        <div className="text-[11px] leading-relaxed text-dim">
                                            Plans, delegates, and reports.
                                            Cannot approve external actions.
                                        </div>
                                    </div>
                                    <Pill tone="blue">Coordinator</Pill>
                                </li>
                            )}
                            <li className="flex items-center gap-3">
                                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-cyan/25 bg-cyan/10 text-cyan">
                                    <Bot size={16} />
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="text-[12.5px] font-semibold text-white">
                                        Specialist agents
                                    </div>
                                    <div className="text-[11px] leading-relaxed text-dim">
                                        Arka, Nara, Raka, and Maya execute
                                        assigned work. No admin access.
                                    </div>
                                </div>
                                <Pill tone="cyan">Execute</Pill>
                            </li>
                        </ul>
                    </section>

                    <section
                        aria-labelledby="reset-title"
                        className="panel !border-rose/20 p-5 sm:p-6"
                    >
                        <div className="flex items-start gap-3">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-rose/25 bg-rose/10 text-rose">
                                <RotateCcw size={16} />
                            </span>
                            <div>
                                <h2
                                    id="reset-title"
                                    className="font-display text-lg font-semibold tracking-[-0.025em] text-white"
                                >
                                    Reset demo data
                                </h2>
                                <p className="mt-1 text-[12.5px] leading-relaxed text-dim">
                                    Restore tasks, approvals, agents, CRM,
                                    content, and settings to the original
                                    illustrative dataset. This cannot be undone.
                                </p>
                            </div>
                        </div>
                        <div className="mt-4 flex flex-wrap gap-2.5">
                            {confirmReset ? (
                                <>
                                    <button
                                        type="button"
                                        className="btn btn-danger btn-sm"
                                        onClick={resetDemo}
                                    >
                                        <RotateCcw size={13} />
                                        Confirm reset
                                    </button>
                                    <button
                                        type="button"
                                        className="btn btn-ghost btn-sm"
                                        onClick={() => setConfirmReset(false)}
                                    >
                                        Cancel
                                    </button>
                                </>
                            ) : (
                                <button
                                    type="button"
                                    className="btn btn-ghost btn-sm"
                                    onClick={resetDemo}
                                >
                                    <RotateCcw size={13} />
                                    Reset demo data
                                </button>
                            )}
                        </div>
                    </section>
                </div>
            </div>
        </div>
    );
}
