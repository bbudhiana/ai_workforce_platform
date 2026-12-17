import { ArrowUpRight, Gauge, Sparkles, Target } from 'lucide-react';
import { deriveMetrics, pct } from '../logic';
import { useWorkforce } from '../store';
import type { Agent } from '../types';
import { useUI } from '../ui-context';
import {
    AgentAvatar,
    PageHeader,
    Pill,
    ProgressBar,
    Switch,
} from '../components/ui';

const progressTones = ['blue', 'cyan', 'violet', 'amber', 'rose'] as const;

function AgentCard({ agent, index }: { agent: Agent; index: number }) {
    const { dispatch } = useWorkforce();
    const { openAgent, toast } = useUI();
    const usage = pct(agent.monthlyDone, agent.monthlyTarget);
    const tone = progressTones[index % progressTones.length];
    const active = agent.status === 'active';

    function toggle() {
        dispatch({ type: 'TOGGLE_AGENT', id: agent.id });
        toast(
            active
                ? `${agent.name} paused. New work will wait until reactivated.`
                : `${agent.name} is active again.`,
            active ? 'warning' : 'success',
        );
    }

    return (
        <article className="panel card-hover relative flex flex-col overflow-hidden p-5 sm:p-6">
            <span
                aria-hidden="true"
                className="absolute inset-x-0 top-0 h-px"
                style={{
                    background: `linear-gradient(90deg, transparent, ${agent.accent}cc, transparent)`,
                }}
            />
            <div
                className="pointer-events-none absolute -top-20 -right-20 h-52 w-52 rounded-full opacity-20 blur-3xl"
                style={{ background: agent.accent }}
            />

            <div className="relative flex items-start justify-between gap-3">
                <div className="flex items-center gap-4">
                    <AgentAvatar agent={agent} size="xl" showStatus />
                    <div>
                        <div className="flex flex-wrap items-center gap-2">
                            <h2 className="font-display text-2xl font-semibold tracking-[-0.03em] text-white">
                                {agent.name}
                            </h2>
                            <Pill tone={active ? 'mint' : 'amber'} dot>
                                {active ? 'Active' : 'Paused'}
                            </Pill>
                        </div>
                        <p className="mt-1 text-sm font-medium text-[#c6d8f5]">
                            {agent.role}
                        </p>
                        <p className="mt-0.5 font-mono text-[9.5px] tracking-[0.14em] text-dim uppercase">
                            {agent.department} · Reports to Dian
                        </p>
                    </div>
                </div>
            </div>

            <p className="relative mt-5 text-[13px] leading-relaxed text-mist">
                {agent.mandate}
            </p>

            <div className="panel-soft mt-5 px-3.5 py-3">
                <div className="font-mono text-[9px] tracking-[0.14em] text-dim uppercase">
                    Current focus
                </div>
                <p className="mt-1.5 text-[12.5px] leading-snug font-medium text-[#dbe8fb]">
                    {agent.focus}
                </p>
            </div>

            <div className="mt-5 grid grid-cols-3 gap-2.5">
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5">
                    <div className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.1em] text-dim uppercase">
                        <Target size={11} />
                        Monthly
                    </div>
                    <div className="tabnum mt-1.5 font-display text-lg leading-none font-semibold text-white">
                        {agent.monthlyDone}
                        <span className="text-[13px] font-normal text-dim">
                            /{agent.monthlyTarget}
                        </span>
                    </div>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5">
                    <div className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.1em] text-dim uppercase">
                        <Sparkles size={11} />
                        Quality
                    </div>
                    <div className="tabnum mt-1.5 font-display text-lg leading-none font-semibold text-white">
                        {agent.successRate}%
                    </div>
                </div>
                <div className="rounded-xl border border-white/[0.07] bg-white/[0.025] px-3 py-2.5">
                    <div className="flex items-center gap-1.5 font-mono text-[9px] tracking-[0.1em] text-dim uppercase">
                        <Gauge size={11} />
                        Autonomy
                    </div>
                    <div className="tabnum mt-1.5 font-display text-lg leading-none font-semibold text-white">
                        {agent.autonomy}%
                    </div>
                </div>
            </div>

            <div className="mt-4">
                <div className="flex items-center justify-between text-[10.5px]">
                    <span className="font-mono tracking-[0.1em] text-dim uppercase">
                        Monthly target
                    </span>
                    <span className="tabnum font-mono text-mist">{usage}%</span>
                </div>
                <ProgressBar value={usage} tone={tone} className="mt-2" />
            </div>

            <div className="mt-4 flex flex-wrap gap-1.5">
                {agent.skills.map((skill) => (
                    <span key={skill} className="chip !tracking-[0.02em]">
                        {skill}
                    </span>
                ))}
            </div>

            <div className="mt-6 flex items-center justify-between gap-3 border-t border-white/[0.07] pt-4">
                <button
                    type="button"
                    className="btn btn-ghost btn-sm"
                    onClick={() => openAgent(agent.id)}
                >
                    Open profile
                    <ArrowUpRight size={14} />
                </button>
                <label className="flex cursor-pointer items-center gap-2.5">
                    <span className="text-[11.5px] font-medium text-mist">
                        {active ? 'Accepting work' : 'Paused'}
                    </span>
                    <Switch
                        checked={active}
                        onChange={toggle}
                        label={`${active ? 'Pause' : 'Activate'} ${agent.name}`}
                    />
                </label>
            </div>
        </article>
    );
}

export function EmployeesPage() {
    const { state } = useWorkforce();
    const { openNewTask } = useUI();
    const metrics = deriveMetrics(state);

    return (
        <div className="mx-auto w-full max-w-[1480px] space-y-6 px-4 py-6 sm:px-6 sm:py-7 xl:px-8">
            <PageHeader
                eyebrow="AI Employee Management"
                title="AI Employees"
                description="Five specialists with clear mandates, one coordination layer. Open a profile to review capacity, send a direct instruction, or pause an agent."
            >
                <div className="panel-soft flex items-center gap-3 px-3.5 py-2.5">
                    <span className="live-dot" />
                    <span className="text-[12px] text-mist">
                        <span className="font-semibold text-white">
                            {metrics.activeAgents}
                        </span>{' '}
                        of {metrics.totalAgents} agents active
                    </span>
                </div>
                <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => openNewTask()}
                >
                    <Sparkles size={15} />
                    Assign work
                </button>
            </PageHeader>

            <div className="grid gap-4 md:grid-cols-2 2xl:grid-cols-3">
                {state.agents.map((agent, index) => (
                    <AgentCard key={agent.id} agent={agent} index={index} />
                ))}
            </div>
        </div>
    );
}
