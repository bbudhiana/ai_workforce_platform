export type PageId =
    | 'overview'
    | 'employees'
    | 'tasks'
    | 'approvals'
    | 'automation'
    | 'knowledge'
    | 'crm'
    | 'marketing'
    | 'analytics'
    | 'settings';

export type AgentId = 'dian' | 'arka' | 'nara' | 'raka' | 'maya';
export type AgentStatus = 'active' | 'paused';

export interface Agent {
    id: AgentId;
    name: string;
    role: string;
    department: string;
    initials: string;
    accent: string;
    status: AgentStatus;
    focus: string;
    mandate: string;
    monthlyDone: number;
    monthlyTarget: number;
    successRate: number;
    autonomy: number;
    skills: string[];
}

export type TaskStatus = 'backlog' | 'in_progress' | 'review' | 'completed';
export type TaskPriority = 'low' | 'medium' | 'high';

export interface Task {
    id: string;
    title: string;
    description: string;
    agentId: AgentId;
    project: string;
    status: TaskStatus;
    priority: TaskPriority;
    due: string;
    dueDate?: string | null;
    createdAt: string;
    source: 'founder' | 'agent';
    ai?: {
        status:
            | 'queued'
            | 'running'
            | 'needs_approval'
            | 'succeeded'
            | 'failed';
        driver: string;
        model?: string | null;
        error?: string | null;
        finishedAt?: string | null;
        outputHtml: string;
    } | null;
}

export type ApprovalStatus = 'pending' | 'approved' | 'rejected';
export type RiskLevel = 'low' | 'medium' | 'high';

export interface Approval {
    id: string;
    title: string;
    summary: string;
    details: string[];
    requestedBy: AgentId;
    category: string;
    risk: RiskLevel;
    value?: string;
    due: string;
    createdAt: string;
    status: ApprovalStatus;
    decidedAt?: string;
    decisionNote?: string;
}

export type ActivityKind =
    | 'completed'
    | 'review'
    | 'approved'
    | 'rejected'
    | 'task'
    | 'agent'
    | 'workflow'
    | 'crm'
    | 'marketing'
    | 'doc'
    | 'system';

export interface Activity {
    id: string;
    text: string;
    context: string;
    time: string;
    kind: ActivityKind;
}

export interface Workflow {
    id: string;
    name: string;
    description: string;
    trigger: string;
    nodes: number;
    status: 'active' | 'paused';
    lastRun: string;
    runsToday: number;
    successRate: number;
    lastResult: 'success' | 'idle';
}

// A type alias (not an interface) so Inertia accepts it as form data.
export type DocSection = {
    heading: string;
    body: string;
};

export interface Doc {
    id: string;
    title: string;
    excerpt: string;
    category: string;
    authorId: AgentId;
    updated: string;
    readMinutes: number;
    sections: DocSection[];
    bookmarked: boolean;
}

export type LeadStage =
    | 'new'
    | 'qualified'
    | 'proposal'
    | 'negotiation'
    | 'won';

export interface Lead {
    id: string;
    company: string;
    contact: string;
    value: number;
    stage: LeadStage;
    source: string;
    ownerId: AgentId;
    nextStep: string;
    updated: string;
}

export type ContentStatus = 'draft' | 'review' | 'scheduled' | 'published';
export type ContentChannel = 'LinkedIn' | 'Instagram' | 'Email' | 'YouTube';

export interface ContentItem {
    id: string;
    title: string;
    channel: ContentChannel;
    day: number;
    status: ContentStatus;
    ownerId: AgentId;
    format: string;
    campaign: string;
    excerpt: string;
}

export interface Settings {
    workspaceName: string;
    timezone: string;
    requireApproval: boolean;
    twoFactor: boolean;
    auditLog: boolean;
    autoRunLowRisk: boolean;
    dailyDigest: boolean;
}

export interface Clock {
    iso: string;
    label: string;
    monthLabel: string;
    year: number;
    month: number;
    day: number;
    daysInMonth: number;
    firstWeekday: number;
}

export interface AuditEntry {
    id: number;
    action: string;
    actor: string;
    summary: string;
    ip: string | null;
    at: string | null;
}

export interface Counterfactual {
    id: string;
    delivered: number;
    trend: string;
    agent: Agent;
}

export interface AnalyticsWindow {
    tasks: number;
    onTime: number;
    hoursSaved: number;
    costPerTask: number;
    approvalHours: number;
    weekly: number[];
    weeklyPrev: number[];
    automationSuccess: number;
}

export interface Analytics {
    current: AnalyticsWindow;
    previous: AnalyticsWindow;
    agents: Counterfactual[];
}

export interface WorkforceState {
    clock: Clock;
    analytics?: Analytics;
    agents: Agent[];
    tasks: Task[];
    approvals: Approval[];
    activities: Activity[];
    workflows: Workflow[];
    docs: Doc[];
    leads: Lead[];
    content: ContentItem[];
    auditLogs?: AuditEntry[];
    settings: Settings;
    integrations?: {
        ai: { driver: string; enabled: boolean; model: string; ready: boolean };
        n8n: { ready: boolean; baseUrl?: string | null };
    };
}

export type NewTaskInput = Pick<
    Task,
    'title' | 'description' | 'agentId' | 'project' | 'priority' | 'due'
> & {
    status?: TaskStatus;
    source?: Task['source'];
};

export type NewLeadInput = Pick<
    Lead,
    'company' | 'contact' | 'value' | 'source' | 'ownerId' | 'nextStep'
>;

export type NewDocInput = Pick<
    Doc,
    'title' | 'excerpt' | 'category' | 'sections'
>;

export type NewContentInput = Pick<
    ContentItem,
    'title' | 'channel' | 'day' | 'format' | 'campaign' | 'excerpt'
>;

export type WorkforceAction =
    | { type: 'ASSIGN_TASK'; input: NewTaskInput }
    | { type: 'SET_TASK_STATUS'; id: string; status: TaskStatus }
    | { type: 'RUN_TASK_AI'; id: string }
    | { type: 'REQUEST_TASK_APPROVAL'; id: string; note?: string }
    | {
          type: 'DECIDE_APPROVAL';
          id: string;
          decision: 'approved' | 'rejected';
          note?: string;
      }
    | { type: 'TOGGLE_AGENT'; id: AgentId }
    | { type: 'INSTRUCT_AGENT'; id: AgentId; message: string }
    | { type: 'TOGGLE_WORKFLOW'; id: string }
    | { type: 'RUN_WORKFLOW'; id: string }
    | { type: 'TOGGLE_BOOKMARK'; id: string }
    | { type: 'ADD_DOC'; input: NewDocInput }
    | { type: 'ADVANCE_LEAD'; id: string }
    | { type: 'ADD_LEAD'; input: NewLeadInput }
    | { type: 'SET_CONTENT_STATUS'; id: string; status: ContentStatus }
    | { type: 'ADD_CONTENT'; input: NewContentInput }
    | { type: 'UPDATE_SETTINGS'; patch: Partial<Settings> }
    | { type: 'HYDRATE'; state: WorkforceState };
