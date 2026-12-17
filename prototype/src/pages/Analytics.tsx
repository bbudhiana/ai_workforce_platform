import { useState } from 'react';
import { Download } from 'lucide-react';
import { cn } from '../cn';
import { pct } from '../logic';
import { useWorkforce } from '../store';
import { useUI } from '../ui-context';
import { AgentAvatar, PageHeader, Pill, ProgressBar } from '../components/ui';

type Period = 'current' | 'previous';

const trendByAgent = ['+2 pts', '+1 pt', '0 pts', '+3 pts', '+1 pt'];

function BarChart({
    values,
    labels,
    previous,
}: {
    values: number[];
    labels: string[];
    previous?: number[];
}) {
    const width = 520;
    const height = 224;
    const left = 34;
    const right = 12;
    const top = 16;
    const bottom = 34;
    const plotWidth = width - left - right;
    const plotHeight = height - top - bottom;
    const peak = Math.max(...values, ...(previous ?? []), 1);
    const maxValue = Math.ceil(peak / 4) * 4;
    const slot = plotWidth / values.length;
    const barWidth = 38;

    return (
        <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-auto w-full"
            role="img"
            aria-label={`Weekly deliverables: ${values.map((value, index) => `${labels[index]} ${value}`).join(', ')}`}
        >
            <defs>
                <linearGradient id="analytics-bar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#5d94ff" />
                    <stop offset="100%" stopColor="#1f5ef2" />
                </linearGradient>
            </defs>

            {Array.from({ length: 5 }, (_, index) => {
                const y = top + (plotHeight / 4) * index;
                const value = Math.round(maxValue - (maxValue / 4) * index);
                return (
                    <g key={index}>
                        <line
                            x1={left}
                            y1={y}
                            x2={width - right}
                            y2={y}
                            stroke="rgba(155,177,210,0.12)"
                            strokeWidth="1"
                        />
                        <text
                            x={left - 8}
                            y={y + 3.5}
                            textAnchor="end"
                            fill="#6f87ab"
                            fontSize="10"
                            fontFamily="JetBrains Mono Variable, monospace"
                        >
                            {value}
                        </text>
                    </g>
                );
            })}

            {values.map((value, index) => {
                const x = left + slot * index + (slot - barWidth) / 2;
                const barHeight = Math.max(2, (value / maxValue) * plotHeight);
                const y = top + plotHeight - barHeight;
                const prevValue = previous?.[index];
                return (
                    <g key={labels[index]}>
                        {prevValue !== undefined && (
                            <rect
                                x={x + barWidth + 4}
                                y={
                                    top +
                                    plotHeight -
                                    (prevValue / maxValue) * plotHeight
                                }
                                width={10}
                                height={(prevValue / maxValue) * plotHeight}
                                rx={3}
                                fill="rgba(155,177,210,0.24)"
                            >
                                <title>{`${labels[index]} previous: ${prevValue}`}</title>
                            </rect>
                        )}
                        <rect
                            x={x}
                            y={y}
                            width={barWidth}
                            height={barHeight}
                            rx={7}
                            fill="url(#analytics-bar)"
                        >
                            <title>{`${labels[index]}: ${value} deliverables`}</title>
                        </rect>
                        <text
                            x={x + barWidth / 2}
                            y={y - 7}
                            textAnchor="middle"
                            fill="#e8f1ff"
                            fontSize="11.5"
                            fontWeight="600"
                            fontFamily="Space Grotesk Variable, sans-serif"
                        >
                            {value}
                        </text>
                        <text
                            x={x + barWidth / 2}
                            y={height - 10}
                            textAnchor="middle"
                            fill="#9bb1d2"
                            fontSize="10.5"
                            fontFamily="JetBrains Mono Variable, monospace"
                        >
                            {labels[index]}
                        </text>
                    </g>
                );
            })}

            <line
                x1={left}
                y1={top + plotHeight}
                x2={width - right}
                y2={top + plotHeight}
                stroke="rgba(155,177,210,0.2)"
                strokeWidth="1"
            />
        </svg>
    );
}

function WorkloadDonut({
    agents,
    total,
}: {
    agents: Array<{
        id: string;
        name: string;
        accent: string;
        delivered: number;
    }>;
    total: number;
}) {
    const radius = 58;
    const circumference = 2 * Math.PI * radius;
    const safeTotal = Math.max(1, total);
    let cumulative = 0;

    return (
        <div className="flex flex-col items-center gap-5 sm:flex-row">
            <div className="relative h-[184px] w-[184px] shrink-0">
                <div className="bg-glow-blue absolute inset-2 rounded-full" />
                <svg
                    viewBox="0 0 180 180"
                    className="relative h-full w-full"
                    role="img"
                    aria-label="Workload distribution by agent"
                >
                    <circle
                        cx="90"
                        cy="90"
                        r={radius}
                        fill="none"
                        stroke="rgba(255,255,255,0.055)"
                        strokeWidth="18"
                    />
                    {agents.map((agent) => {
                        const share = agent.delivered / safeTotal;
                        const length = share * circumference;
                        const visible = Math.max(0, length - 3);
                        const offset = cumulative * circumference;
                        cumulative += share;
                        return (
                            <circle
                                key={agent.id}
                                cx="90"
                                cy="90"
                                r={radius}
                                fill="none"
                                stroke={agent.accent}
                                strokeWidth="18"
                                strokeDasharray={`${visible} ${circumference - visible}`}
                                strokeDashoffset={-offset}
                                transform="rotate(-90 90 90)"
                            >
                                <title>{`${agent.name}: ${agent.delivered} tasks (${Math.round(share * 100)}%)`}</title>
                            </circle>
                        );
                    })}
                </svg>
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                    <span className="font-display text-[30px] leading-none font-semibold tracking-[-0.04em] text-white">
                        {total}
                    </span>
                    <span className="mt-1 font-mono text-[8.5px] tracking-[0.14em] text-dim uppercase">
                        tasks delivered
                    </span>
                </div>
            </div>

            <ul className="w-full min-w-0 flex-1 space-y-2.5">
                {agents.map((agent) => (
                    <li key={agent.id} className="flex items-center gap-2.5">
                        <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ background: agent.accent }}
                        />
                        <span className="min-w-0 flex-1 truncate text-[12px] font-medium text-[#dbe8fb]">
                            {agent.name}
                        </span>
                        <span className="tabnum font-mono text-[10.5px] text-mist">
                            {agent.delivered}
                        </span>
                        <span className="tabnum w-9 text-right font-mono text-[10.5px] text-dim">
                            {Math.round((agent.delivered / safeTotal) * 100)}%
                        </span>
                    </li>
                ))}
            </ul>
        </div>
    );
}

export function AnalyticsPage() {
    const { state } = useWorkforce();
    const { toast } = useUI();
    const [period, setPeriod] = useState<Period>('current');

    const delivered = state.agents.reduce(
        (sum, agent) => sum + agent.monthlyDone,
        0,
    );
    const previousDelivered = 36;
    const report =
        period === 'current'
            ? {
                  onTime: 92,
                  hoursSaved: 126,
                  costPerTask: 18.4,
                  approvalHours: 3.2,
                  weekly: [6, 8, 7, 9, Math.max(0, delivered - 30)],
                  weeklyPrev: undefined as number[] | undefined,
                  comparison: `${delivered - previousDelivered >= 0 ? '+' : ''}${delivered - previousDelivered} tasks vs previous 30 days`,
                  tasks: delivered,
              }
            : {
                  onTime: 88,
                  hoursSaved: 108,
                  costPerTask: 21.2,
                  approvalHours: 4.1,
                  weekly: [5, 7, 6, 8, 10],
                  weeklyPrev: [4, 6, 6, 7, 9],
                  comparison: '+3 tasks vs prior period',
                  tasks: previousDelivered,
              };

    const totalTarget = state.agents.reduce(
        (sum, agent) => sum + agent.monthlyTarget,
        0,
    );
    const avgQuality = Math.round(
        state.agents.reduce((sum, agent) => sum + agent.successRate, 0) /
            Math.max(1, state.agents.length),
    );
    const decimal = (value: number) => value.toFixed(1).replace('.', ',');

    const kpis = [
        {
            label: 'Tasks delivered',
            value: String(report.tasks),
            hint: report.comparison,
        },
        {
            label: 'On-time delivery',
            value: `${report.onTime}%`,
            hint: 'Target 90% · Founder-reviewed',
        },
        {
            label: 'Hours saved',
            value: `${report.hoursSaved}h`,
            hint: 'Estimated Founder + team time',
        },
        {
            label: 'Cost per task',
            value: `Rp ${decimal(report.costPerTask)} rb`,
            hint: 'AI + tooling cost allocated',
        },
    ];

    function exportCsv() {
        const header = [
            'Agent',
            'Role',
            'Delivered',
            'Target',
            'Utilization %',
            'Quality %',
        ];
        const rows = state.agents.map((agent) => [
            agent.name,
            agent.role,
            agent.monthlyDone,
            agent.monthlyTarget,
            pct(agent.monthlyDone, agent.monthlyTarget),
            agent.successRate,
        ]);
        const escape = (value: string | number) =>
            `"${String(value).replace(/"/g, '""')}"`;
        const csv = [header, ...rows]
            .map((row) => row.map(escape).join(','))
            .join('\n');
        const blob = new Blob([`\uFEFF${csv}`], {
            type: 'text/csv;charset=utf-8;',
        });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement('a');
        anchor.href = url;
        anchor.download = `indoez-agent-productivity-${period === 'current' ? 'last-30-days' : 'previous-30-days'}.csv`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(url);
        toast('Agent productivity exported as CSV.', 'success');
    }

    return (
        <div className="mx-auto w-full max-w-[1480px] space-y-5 px-4 py-6 sm:px-6 sm:py-7 xl:px-8">
            <PageHeader
                eyebrow="Analytics & Reports"
                title="Measure what the workforce returns."
                description="Output, quality, cost, and workload in one view. Numbers below are illustrative demo data and update as you complete tasks in the prototype."
            >
                <div
                    className="flex rounded-xl border border-white/10 bg-white/[0.03] p-1"
                    role="group"
                    aria-label="Reporting period"
                >
                    {(
                        [
                            { value: 'current', label: 'Last 30 days' },
                            { value: 'previous', label: 'Previous 30 days' },
                        ] as const
                    ).map((option) => (
                        <button
                            key={option.value}
                            type="button"
                            aria-pressed={period === option.value}
                            onClick={() => setPeriod(option.value)}
                            className={cn(
                                'rounded-lg px-3 py-1.5 text-[12px] font-semibold transition-colors',
                                period === option.value
                                    ? 'bg-electric text-white shadow-[0_6px_18px_-8px_rgba(47,107,255,0.9)]'
                                    : 'text-mist hover:text-white',
                            )}
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            </PageHeader>

            <section
                aria-label="Key performance indicators"
                className="panel grid grid-cols-2 gap-px overflow-hidden p-0 xl:grid-cols-4"
            >
                {kpis.map((kpi) => (
                    <div
                        key={kpi.label}
                        className="bg-[linear-gradient(180deg,rgba(11,29,57,0.94),rgba(6,19,40,0.96))] p-4 sm:p-5"
                    >
                        <div className="font-mono text-[9.5px] font-medium tracking-[0.14em] text-dim uppercase">
                            {kpi.label}
                        </div>
                        <div className="metric-num mt-3 text-[34px] text-white sm:text-[38px]">
                            {kpi.value}
                        </div>
                        <div className="mt-2.5 text-[11px] leading-relaxed text-dim">
                            {kpi.hint}
                        </div>
                    </div>
                ))}
            </section>

            <div className="grid gap-5 xl:grid-cols-12">
                <section
                    aria-labelledby="weekly-output-title"
                    className="panel p-5 sm:p-6 xl:col-span-7"
                >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                            <h2
                                id="weekly-output-title"
                                className="font-display text-xl font-semibold tracking-[-0.03em] text-white"
                            >
                                Weekly deliverables
                            </h2>
                            <p className="mt-1 text-[12.5px] text-dim">
                                Tasks completed per week ·{' '}
                                <span className="text-mist">5-week view</span>
                            </p>
                        </div>
                        <div className="flex items-center gap-3 font-mono text-[9px] tracking-[0.1em] text-dim uppercase">
                            <span className="flex items-center gap-1.5">
                                <span className="h-2 w-2 rounded-sm bg-[#3d7dff]" />
                                Selected period
                            </span>
                            {report.weeklyPrev && (
                                <span className="flex items-center gap-1.5">
                                    <span className="h-2 w-2 rounded-sm bg-white/25" />
                                    Prior period
                                </span>
                            )}
                        </div>
                    </div>
                    <div className="mt-5">
                        <BarChart
                            values={report.weekly}
                            labels={['W1', 'W2', 'W3', 'W4', 'W5']}
                            previous={report.weeklyPrev}
                        />
                    </div>
                    <div className="mt-4 grid gap-2.5 border-t border-white/[0.07] pt-4 sm:grid-cols-3">
                        <div>
                            <div className="font-mono text-[9px] tracking-[0.12em] text-dim uppercase">
                                Avg. approval time
                            </div>
                            <div className="tabnum mt-1 font-display text-lg font-semibold text-white">
                                {decimal(report.approvalHours)}h
                            </div>
                        </div>
                        <div>
                            <div className="font-mono text-[9px] tracking-[0.12em] text-dim uppercase">
                                Best week
                            </div>
                            <div className="tabnum mt-1 font-display text-lg font-semibold text-white">
                                W
                                {report.weekly.indexOf(
                                    Math.max(...report.weekly),
                                ) + 1}{' '}
                                · {Math.max(...report.weekly)} tasks
                            </div>
                        </div>
                        <div>
                            <div className="font-mono text-[9px] tracking-[0.12em] text-dim uppercase">
                                Automation success
                            </div>
                            <div className="tabnum mt-1 font-display text-lg font-semibold text-white">
                                98%
                            </div>
                        </div>
                    </div>
                </section>

                <section
                    aria-labelledby="workload-title"
                    className="panel p-5 sm:p-6 xl:col-span-5"
                >
                    <div className="flex items-start justify-between gap-3">
                        <div>
                            <h2
                                id="workload-title"
                                className="font-display text-xl font-semibold tracking-[-0.03em] text-white"
                            >
                                Workload by agent
                            </h2>
                            <p className="mt-1 text-[12.5px] text-dim">
                                Share of monthly tasks delivered
                            </p>
                        </div>
                        <Pill tone="cyan">
                            Capacity {pct(delivered, totalTarget)}%
                        </Pill>
                    </div>
                    <div className="mt-6">
                        <WorkloadDonut
                            total={delivered}
                            agents={state.agents.map((agent) => ({
                                id: agent.id,
                                name: agent.name,
                                accent: agent.accent,
                                delivered: agent.monthlyDone,
                            }))}
                        />
                    </div>
                    <div className="mt-5 flex items-center justify-between rounded-xl border border-white/[0.07] bg-white/[0.022] px-3.5 py-3">
                        <span className="text-[11.5px] text-mist">
                            Average quality score
                        </span>
                        <span className="tabnum font-display text-[17px] font-semibold text-white">
                            {avgQuality}%
                        </span>
                    </div>
                </section>
            </div>

            <section
                aria-labelledby="productivity-title"
                className="panel overflow-hidden p-0"
            >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.07] px-5 py-4">
                    <div>
                        <h2
                            id="productivity-title"
                            className="font-display text-xl font-semibold tracking-[-0.03em] text-white"
                        >
                            Agent productivity
                        </h2>
                        <p className="mt-1 text-[12.5px] text-dim">
                            Monthly delivery against target. Export includes the
                            agents’ current numbers.
                        </p>
                    </div>
                    <button
                        type="button"
                        className="btn btn-ghost btn-sm"
                        onClick={exportCsv}
                    >
                        <Download size={14} />
                        Export CSV
                    </button>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full min-w-[720px] border-collapse text-left">
                        <thead>
                            <tr className="border-b border-white/[0.07] font-mono text-[9.5px] tracking-[0.13em] text-dim uppercase">
                                <th
                                    scope="col"
                                    className="px-5 py-3 font-medium"
                                >
                                    Agent
                                </th>
                                <th
                                    scope="col"
                                    className="px-4 py-3 font-medium"
                                >
                                    Delivered
                                </th>
                                <th
                                    scope="col"
                                    className="px-4 py-3 font-medium"
                                >
                                    Target
                                </th>
                                <th
                                    scope="col"
                                    className="w-[28%] px-4 py-3 font-medium"
                                >
                                    Utilization
                                </th>
                                <th
                                    scope="col"
                                    className="px-4 py-3 font-medium"
                                >
                                    Quality
                                </th>
                                <th
                                    scope="col"
                                    className="px-5 py-3 text-right font-medium"
                                >
                                    Trend
                                </th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-white/[0.055]">
                            {state.agents.map((agent, index) => {
                                const utilization = pct(
                                    agent.monthlyDone,
                                    agent.monthlyTarget,
                                );
                                const tone = (
                                    [
                                        'blue',
                                        'cyan',
                                        'violet',
                                        'amber',
                                        'rose',
                                    ] as const
                                )[index % 5];
                                return (
                                    <tr
                                        key={agent.id}
                                        className="transition-colors hover:bg-white/[0.022]"
                                    >
                                        <td className="px-5 py-3.5">
                                            <div className="flex items-center gap-3">
                                                <AgentAvatar
                                                    agent={agent}
                                                    size="sm"
                                                    showStatus
                                                />
                                                <div>
                                                    <div className="text-[13px] font-semibold text-white">
                                                        {agent.name}
                                                    </div>
                                                    <div className="text-[10.5px] text-dim">
                                                        {agent.role}
                                                    </div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="tabnum px-4 py-3.5 font-display text-[16px] font-semibold text-white">
                                            {agent.monthlyDone}
                                        </td>
                                        <td className="tabnum px-4 py-3.5 font-mono text-[12px] text-mist">
                                            {agent.monthlyTarget}
                                        </td>
                                        <td className="px-4 py-3.5">
                                            <div className="flex items-center gap-3">
                                                <ProgressBar
                                                    value={utilization}
                                                    tone={tone}
                                                    className="flex-1"
                                                />
                                                <span className="tabnum w-9 text-right font-mono text-[11px] text-mist">
                                                    {utilization}%
                                                </span>
                                            </div>
                                        </td>
                                        <td className="tabnum px-4 py-3.5 font-mono text-[12px] text-mist">
                                            {agent.successRate}%
                                        </td>
                                        <td className="px-5 py-3.5 text-right">
                                            <span className="tabnum font-mono text-[10.5px] text-mint">
                                                {trendByAgent[index] ?? '0 pts'}
                                            </span>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                        <tfoot>
                            <tr className="border-t border-white/[0.09] bg-white/[0.025]">
                                <td className="px-5 py-3.5 font-mono text-[9.5px] tracking-[0.12em] text-dim uppercase">
                                    Team total
                                </td>
                                <td className="tabnum px-4 py-3.5 font-display text-[16px] font-semibold text-white">
                                    {delivered}
                                </td>
                                <td className="tabnum px-4 py-3.5 font-mono text-[12px] text-mist">
                                    {totalTarget}
                                </td>
                                <td className="tabnum px-4 py-3.5 font-mono text-[11px] text-mist">
                                    {pct(delivered, totalTarget)}% utilization
                                </td>
                                <td className="tabnum px-4 py-3.5 font-mono text-[12px] text-mist">
                                    {avgQuality}%
                                </td>
                                <td className="px-5 py-3.5" />
                            </tr>
                        </tfoot>
                    </table>
                </div>
            </section>
        </div>
    );
}
