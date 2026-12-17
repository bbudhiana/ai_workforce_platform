import type {
    Activity,
    ActivityKind,
    Agent,
    Approval,
    ContentStatus,
    Lead,
    LeadStage,
    NewTaskInput,
    TaskStatus,
    WorkforceAction,
    WorkforceState,
} from './types';

export const LEAD_STAGES: LeadStage[] = [
    'new',
    'qualified',
    'proposal',
    'negotiation',
    'won',
];

export const LEAD_LABELS: Record<LeadStage, string> = {
    new: 'New Lead',
    qualified: 'Qualified',
    proposal: 'Proposal',
    negotiation: 'Negotiation',
    won: 'Won',
};

export const CONTENT_FLOW: ContentStatus[] = [
    'draft',
    'review',
    'scheduled',
    'published',
];

export const CONTENT_LABELS: Record<ContentStatus, string> = {
    draft: 'Draft',
    review: 'In review',
    scheduled: 'Scheduled',
    published: 'Published',
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
    backlog: 'Backlog',
    in_progress: 'In progress',
    review: 'In review',
    completed: 'Completed',
};

export const TASK_TRANSITIONS: Record<TaskStatus, TaskStatus[]> = {
    backlog: ['in_progress'],
    in_progress: ['backlog', 'review', 'completed'],
    review: ['backlog', 'in_progress', 'completed'],
    completed: ['in_progress'],
};

export function shortText(text: string, max = 64) {
    const clean = text.trim().replace(/\s+/g, ' ');
    return clean.length > max ? `${clean.slice(0, max - 1).trimEnd()}…` : clean;
}

export function formatRpJt(value: number) {
    return `Rp ${value.toLocaleString('id-ID')} jt`;
}

export function pct(part: number, whole: number) {
    return whole === 0 ? 0 : Math.round((part / whole) * 100);
}

export function agentById(
    state: WorkforceState,
    id: string,
): Agent | undefined {
    return state.agents.find((agent) => agent.id === id);
}

export function deriveMetrics(state: WorkforceState) {
    const tasks = state.tasks;
    const activeAgents = state.agents.filter(
        (agent) => agent.status === 'active',
    ).length;
    const pendingApprovals = state.approvals.filter(
        (approval) => approval.status === 'pending',
    ).length;
    const monthlyDelivered = state.agents.reduce(
        (sum, agent) => sum + agent.monthlyDone,
        0,
    );
    const avgSuccess =
        state.agents.reduce((sum, agent) => sum + agent.successRate, 0) /
        Math.max(1, state.agents.length);
    const avgCapacity =
        state.agents.reduce(
            (sum, agent) =>
                sum + agent.monthlyDone / Math.max(1, agent.monthlyTarget),
            0,
        ) / Math.max(1, state.agents.length);

    return {
        totalAgents: state.agents.length,
        activeAgents,
        activeTasks: tasks.filter((task) => task.status === 'in_progress')
            .length,
        completedTasks: tasks.filter((task) => task.status === 'completed')
            .length,
        reviewTasks: tasks.filter((task) => task.status === 'review').length,
        backlogTasks: tasks.filter((task) => task.status === 'backlog').length,
        pendingApprovals,
        monthlyDelivered,
        workforceScore:
            Math.round((avgSuccess * 0.7 + avgCapacity * 100 * 0.3) * 10) / 10,
        avgSuccessRate: Math.round(avgSuccess * 10) / 10,
        avgCapacity: Math.round(avgCapacity * 100),
    };
}

export function pipelineValue(leads: Lead[]) {
    return leads
        .filter((lead) => lead.stage !== 'won')
        .reduce((sum, lead) => sum + lead.value, 0);
}

export function nextContentStatus(status: ContentStatus): ContentStatus | null {
    const index = CONTENT_FLOW.indexOf(status);
    return index >= 0 && index < CONTENT_FLOW.length - 1
        ? CONTENT_FLOW[index + 1]
        : null;
}

export function prevContentStatus(status: ContentStatus): ContentStatus | null {
    const index = CONTENT_FLOW.indexOf(status);
    return index > 0 ? CONTENT_FLOW[index - 1] : null;
}

let sequence = 0;
function nextId(prefix: string) {
    sequence += 1;
    return `${prefix}-${Date.now().toString(36)}-${sequence}`;
}

function activity(text: string, context: string, kind: ActivityKind): Activity {
    return { id: nextId('act'), text, context, time: 'Just now', kind };
}

function withActivity(
    state: WorkforceState,
    entry: Activity,
    patch: Partial<WorkforceState>,
): WorkforceState {
    return {
        ...state,
        ...patch,
        activities: [entry, ...state.activities].slice(0, 32),
    };
}

function addTask(state: WorkforceState, input: NewTaskInput): WorkforceState {
    const agent = agentById(state, input.agentId);
    if (!agent || !input.title.trim()) return state;

    const task = {
        id: nextId('t'),
        title: input.title.trim(),
        description: input.description.trim(),
        agentId: agent.id,
        project: input.project.trim() || 'Founder Requests',
        status: input.status ?? 'backlog',
        priority: input.priority,
        due: input.due.trim() || 'Next week',
        createdAt: 'Today',
        source: input.source ?? 'founder',
    };
    const entry = activity(
        `${agent.name} received a new task: “${shortText(task.title, 58)}”`,
        agent.department,
        'task',
    );
    return withActivity(state, entry, { tasks: [task, ...state.tasks] });
}

export function workforceReducer(
    state: WorkforceState,
    action: WorkforceAction,
): WorkforceState {
    switch (action.type) {
        case 'ASSIGN_TASK':
            return addTask(state, action.input);

        case 'INSTRUCT_AGENT':
            return addTask(state, {
                title: shortText(action.message, 84),
                description: `Founder instruction sent directly to ${agentById(state, action.id)?.name ?? 'agent'}: “${action.message.trim()}”`,
                agentId: action.id,
                project: 'Founder Requests',
                priority: 'high',
                due: 'Next week',
                source: 'founder',
            });

        case 'SET_TASK_STATUS': {
            const task = state.tasks.find((item) => item.id === action.id);
            if (!task || task.status === action.status) return state;
            const agent = agentById(state, task.agentId);
            if (!agent) return state;

            const wasDone = task.status === 'completed';
            const isDone = action.status === 'completed';
            const monthDelta =
                isDone && !wasDone ? 1 : !isDone && wasDone ? -1 : 0;

            const messages: Record<TaskStatus, [string, ActivityKind]> = {
                completed: [
                    `${agent.name} completed “${shortText(task.title, 56)}”`,
                    'completed',
                ],
                review: [
                    `${agent.name} submitted “${shortText(task.title, 56)}” for review`,
                    'review',
                ],
                in_progress: [
                    `${agent.name} started “${shortText(task.title, 56)}”`,
                    'task',
                ],
                backlog: [
                    `“${shortText(task.title, 56)}” moved back to backlog`,
                    'task',
                ],
            };
            const [text, kind] = messages[action.status];

            return withActivity(state, activity(text, agent.department, kind), {
                tasks: state.tasks.map((item) =>
                    item.id === task.id
                        ? { ...item, status: action.status }
                        : item,
                ),
                agents: state.agents.map((item) =>
                    item.id === agent.id
                        ? {
                              ...item,
                              monthlyDone: Math.max(
                                  0,
                                  item.monthlyDone + monthDelta,
                              ),
                          }
                        : item,
                ),
            });
        }

        case 'DECIDE_APPROVAL': {
            const approval = state.approvals.find(
                (item) => item.id === action.id,
            );
            if (!approval || approval.status !== 'pending') return state;
            const agent = agentById(state, approval.requestedBy);
            const approved = action.decision === 'approved';
            const note = action.note?.trim();

            const updated: Approval = {
                ...approval,
                status: action.decision,
                decidedAt: 'Just now',
                decisionNote: note || undefined,
            };

            return withActivity(
                state,
                activity(
                    `${agent?.name ?? 'Agent'}’s request was ${approved ? 'approved' : 'rejected'}: “${shortText(approval.title, 54)}”`,
                    'Approval',
                    approved ? 'approved' : 'rejected',
                ),
                {
                    approvals: state.approvals.map((item) =>
                        item.id === approval.id ? updated : item,
                    ),
                },
            );
        }

        case 'TOGGLE_AGENT': {
            const agent = agentById(state, action.id);
            if (!agent) return state;
            const nextStatus = agent.status === 'active' ? 'paused' : 'active';
            return withActivity(
                state,
                activity(
                    `${agent.name} was ${nextStatus === 'active' ? 'activated' : 'paused'} by the Founder`,
                    agent.department,
                    'agent',
                ),
                {
                    agents: state.agents.map((item) =>
                        item.id === agent.id
                            ? { ...item, status: nextStatus }
                            : item,
                    ),
                },
            );
        }

        case 'TOGGLE_WORKFLOW': {
            const workflow = state.workflows.find(
                (item) => item.id === action.id,
            );
            if (!workflow) return state;
            const nextStatus =
                workflow.status === 'active' ? 'paused' : 'active';
            return withActivity(
                state,
                activity(
                    `Workflow “${workflow.name}” ${nextStatus === 'active' ? 'activated' : 'paused'}`,
                    'Automation',
                    'workflow',
                ),
                {
                    workflows: state.workflows.map((item) =>
                        item.id === workflow.id
                            ? { ...item, status: nextStatus }
                            : item,
                    ),
                },
            );
        }

        case 'RUN_WORKFLOW': {
            const workflow = state.workflows.find(
                (item) => item.id === action.id,
            );
            if (!workflow) return state;
            return withActivity(
                state,
                activity(
                    `Workflow “${workflow.name}” ran successfully`,
                    'Automation',
                    'workflow',
                ),
                {
                    workflows: state.workflows.map((item) =>
                        item.id === workflow.id
                            ? {
                                  ...item,
                                  lastRun: 'Just now',
                                  runsToday: item.runsToday + 1,
                                  lastResult: 'success',
                              }
                            : item,
                    ),
                },
            );
        }

        case 'TOGGLE_BOOKMARK':
            return {
                ...state,
                docs: state.docs.map((doc) =>
                    doc.id === action.id
                        ? { ...doc, bookmarked: !doc.bookmarked }
                        : doc,
                ),
            };

        case 'ADD_DOC': {
            const title = action.input.title.trim();
            if (!title) return state;
            const words = action.input.sections.reduce(
                (sum, section) => sum + section.body.trim().split(/\s+/).length,
                0,
            );
            const doc = {
                id: nextId('doc'),
                title,
                excerpt: action.input.excerpt.trim() || 'Added by the Founder.',
                category: action.input.category,
                authorId: 'dian' as const,
                updated: 'Today',
                readMinutes: Math.max(2, Math.ceil(words / 180)),
                sections: action.input.sections,
                bookmarked: false,
            };
            return withActivity(
                state,
                activity(
                    `New document added to Knowledge Hub: “${shortText(title, 56)}”`,
                    'Knowledge',
                    'doc',
                ),
                { docs: [doc, ...state.docs] },
            );
        }

        case 'ADVANCE_LEAD': {
            const lead = state.leads.find((item) => item.id === action.id);
            if (!lead) return state;
            const index = LEAD_STAGES.indexOf(lead.stage);
            if (index < 0 || index >= LEAD_STAGES.length - 1) return state;
            const nextStage = LEAD_STAGES[index + 1];
            const owner = agentById(state, lead.ownerId);
            const won = nextStage === 'won';
            const text = won
                ? `Deal won: ${lead.company} · ${formatRpJt(lead.value)}`
                : `${owner?.name ?? 'Owner'} advanced ${lead.company} to ${LEAD_LABELS[nextStage]}`;

            return withActivity(state, activity(text, 'Business', 'crm'), {
                leads: state.leads.map((item) =>
                    item.id === lead.id
                        ? { ...item, stage: nextStage, updated: 'Today' }
                        : item,
                ),
            });
        }

        case 'ADD_LEAD': {
            const company = action.input.company.trim();
            if (!company) return state;
            const owner = agentById(state, action.input.ownerId);
            const lead: Lead = {
                id: nextId('lead'),
                company,
                contact: action.input.contact.trim() || 'Contact not set',
                value: Math.max(0, action.input.value),
                stage: 'new',
                source: action.input.source.trim() || 'Founder',
                ownerId: action.input.ownerId,
                nextStep:
                    action.input.nextStep.trim() || 'Schedule discovery call',
                updated: 'Today',
            };
            return withActivity(
                state,
                activity(
                    `${owner?.name ?? 'Owner'} added a new lead: ${company} · ${formatRpJt(lead.value)}`,
                    'Business',
                    'crm',
                ),
                { leads: [lead, ...state.leads] },
            );
        }

        case 'SET_CONTENT_STATUS': {
            const item = state.content.find((entry) => entry.id === action.id);
            if (!item || item.status === action.status) return state;
            const owner = agentById(state, item.ownerId);
            const messages: Record<ContentStatus, [string, ActivityKind]> = {
                draft: [
                    `“${shortText(item.title, 50)}” moved back to draft`,
                    'task',
                ],
                review: [
                    `${owner?.name ?? 'Owner'} submitted “${shortText(item.title, 50)}” for review`,
                    'review',
                ],
                scheduled: [
                    `“${shortText(item.title, 50)}” was scheduled for ${item.channel}`,
                    'marketing',
                ],
                published: [
                    `${owner?.name ?? 'Owner'} published “${shortText(item.title, 50)}” on ${item.channel}`,
                    'completed',
                ],
            };
            const [text, kind] = messages[action.status];
            return withActivity(state, activity(text, 'Marketing', kind), {
                content: state.content.map((entry) =>
                    entry.id === item.id
                        ? { ...entry, status: action.status }
                        : entry,
                ),
            });
        }

        case 'ADD_CONTENT': {
            const title = action.input.title.trim();
            if (!title) return state;
            const item = {
                id: nextId('cnt'),
                title,
                channel: action.input.channel,
                day: Math.min(31, Math.max(1, Math.round(action.input.day))),
                status: 'draft' as const,
                ownerId: 'maya' as const,
                format: action.input.format.trim() || 'Post',
                campaign: action.input.campaign.trim() || 'Always-on',
                excerpt:
                    action.input.excerpt.trim() ||
                    'Draft brief pending from Maya.',
            };
            return withActivity(
                state,
                activity(
                    `New content brief created: “${shortText(title, 54)}”`,
                    'Marketing',
                    'marketing',
                ),
                { content: [...state.content, item] },
            );
        }

        case 'UPDATE_SETTINGS':
            return {
                ...state,
                settings: { ...state.settings, ...action.patch },
            };

        case 'HYDRATE':
            return action.state;

        default:
            return state;
    }
}
