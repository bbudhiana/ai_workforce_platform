import { describe, expect, it } from 'vitest';
import { initialState } from './data';
import { deriveMetrics, pipelineValue, workforceReducer } from './logic';
import { parseSections } from './components/KnowledgeOverlays';
import type { WorkforceState } from './types';

const fresh = (): WorkforceState => structuredClone(initialState);
const agent = (state: WorkforceState, id: string) =>
    state.agents.find((item) => item.id === id)!;

describe('demo baseline', () => {
    it('matches the brief: 5 active agents, 1 active / 2 completed tasks, 3 pending approvals, 87% score', () => {
        const metrics = deriveMetrics(fresh());
        expect(metrics).toMatchObject({
            totalAgents: 5,
            activeAgents: 5,
            activeTasks: 1,
            completedTasks: 2,
            pendingApprovals: 3,
        });
        expect(Math.round(metrics.workforceScore)).toBe(87);
        expect(metrics.workforceScore).toBeCloseTo(87.4, 1);
        expect(metrics.monthlyDelivered).toBe(34);
    });
});

describe('tasks', () => {
    it('completing a task credits the owner once, reopening takes it back', () => {
        const state = fresh();
        const before = agent(state, 'dian').monthlyDone;
        const done = workforceReducer(state, {
            type: 'SET_TASK_STATUS',
            id: 't-1001',
            status: 'completed',
        });
        expect(agent(done, 'dian').monthlyDone).toBe(before + 1);
        expect(deriveMetrics(done).activeTasks).toBe(0);
        expect(deriveMetrics(done).completedTasks).toBe(3);
        // Same-status update is a no-op, so no double credit.
        expect(
            workforceReducer(done, {
                type: 'SET_TASK_STATUS',
                id: 't-1001',
                status: 'completed',
            }),
        ).toBe(done);
        const reopened = workforceReducer(done, {
            type: 'SET_TASK_STATUS',
            id: 't-1001',
            status: 'in_progress',
        });
        expect(agent(reopened, 'dian').monthlyDone).toBe(before);
        // Original state was not mutated.
        expect(agent(state, 'dian').monthlyDone).toBe(before);
    });

    it('assigning and instructing create backlog work at the top', () => {
        const state = fresh();
        const assigned = workforceReducer(state, {
            type: 'ASSIGN_TASK',
            input: {
                title: '  Draft school pilot checklist  ',
                description: 'Keep it to one page.',
                agentId: 'maya',
                project: 'Founder Requests',
                priority: 'high',
                due: 'Next week',
                status: 'backlog',
                source: 'founder',
            },
        });
        expect(assigned.tasks).toHaveLength(state.tasks.length + 1);
        expect(assigned.tasks[0]).toMatchObject({
            title: 'Draft school pilot checklist',
            status: 'backlog',
        });
        expect(assigned.tasks[0].id).not.toBe(state.tasks[0].id);

        const instructed = workforceReducer(state, {
            type: 'INSTRUCT_AGENT',
            id: 'arka',
            message: 'Review the pilot checklist',
        });
        expect(instructed.tasks[0]).toMatchObject({
            agentId: 'arka',
            project: 'Founder Requests',
            status: 'backlog',
        });

        expect(
            workforceReducer(state, {
                type: 'ASSIGN_TASK',
                input: { ...assigned.tasks[0], title: '   ', priority: 'low' },
            }),
        ).toBe(state);
    });
});

describe('approvals', () => {
    it('decides a pending request once and records the note', () => {
        const state = fresh();
        const pending = state.approvals.filter(
            (item) => item.status === 'pending',
        );
        const approved = workforceReducer(state, {
            type: 'DECIDE_APPROVAL',
            id: pending[0].id,
            decision: 'approved',
            note: '  Go ahead  ',
        });
        const decided = approved.approvals.find(
            (item) => item.id === pending[0].id,
        )!;
        expect(decided).toMatchObject({
            status: 'approved',
            decisionNote: 'Go ahead',
            decidedAt: 'Just now',
        });
        expect(deriveMetrics(approved).pendingApprovals).toBe(2);
        expect(
            workforceReducer(approved, {
                type: 'DECIDE_APPROVAL',
                id: pending[0].id,
                decision: 'rejected',
            }),
        ).toBe(approved);

        const rejected = workforceReducer(state, {
            type: 'DECIDE_APPROVAL',
            id: pending[1].id,
            decision: 'rejected',
        });
        expect(
            rejected.approvals.find((item) => item.id === pending[1].id)!
                .status,
        ).toBe('rejected');
        expect(rejected.activities[0].kind).toBe('rejected');
        expect(approved.activities[0].kind).toBe('approved');
    });
});

describe('workforce, workflows and knowledge', () => {
    it('pausing an agent reduces active count and can be reversed', () => {
        const paused = workforceReducer(fresh(), {
            type: 'TOGGLE_AGENT',
            id: 'nara',
        });
        expect(agent(paused, 'nara').status).toBe('paused');
        expect(deriveMetrics(paused).activeAgents).toBe(4);
        expect(
            agent(
                workforceReducer(paused, { type: 'TOGGLE_AGENT', id: 'nara' }),
                'nara',
            ).status,
        ).toBe('active');
    });

    it('toggles workflows and increments runs on manual run', () => {
        const state = fresh();
        const workflow = state.workflows.find(
            (item) => item.status === 'paused',
        )!;
        const active = workforceReducer(state, {
            type: 'TOGGLE_WORKFLOW',
            id: workflow.id,
        });
        expect(
            active.workflows.find((item) => item.id === workflow.id)!.status,
        ).toBe('active');

        const target = state.workflows.find(
            (item) => item.status === 'active',
        )!;
        const ran = workforceReducer(state, {
            type: 'RUN_WORKFLOW',
            id: target.id,
        });
        const updated = ran.workflows.find((item) => item.id === target.id)!;
        expect(updated.runsToday).toBe(target.runsToday + 1);
        expect(updated.lastRun).toBe('Just now');
    });

    it('adds a document with sections and a computed reading time', () => {
        const state = fresh();
        const sections = parseSections(
            '## Overview\nFirst part.\n\n## Steps\n' + 'word '.repeat(400),
        );
        expect(sections.map((section) => section.heading)).toEqual([
            'Overview',
            'Steps',
        ]);
        const next = workforceReducer(state, {
            type: 'ADD_DOC',
            input: {
                title: 'Pilot checklist',
                excerpt: '',
                category: 'Playbook',
                sections,
            },
        });
        expect(next.docs[0]).toMatchObject({
            title: 'Pilot checklist',
            authorId: 'dian',
            readMinutes: 3,
            bookmarked: false,
        });

        const bookmarked = workforceReducer(state, {
            type: 'TOGGLE_BOOKMARK',
            id: state.docs[0].id,
        });
        expect(bookmarked.docs[0].bookmarked).toBe(!state.docs[0].bookmarked);
    });

    it('parseSections falls back to one Overview section', () => {
        expect(parseSections('Just a paragraph.')).toEqual([
            { heading: 'Overview', body: 'Just a paragraph.' },
        ]);
    });
});

describe('CRM, marketing and settings', () => {
    it('advances a lead one stage and stops at Won', () => {
        const state = fresh();
        const lead = state.leads.find((item) => item.stage === 'negotiation')!;
        const advanced = workforceReducer(state, {
            type: 'ADVANCE_LEAD',
            id: lead.id,
        });
        expect(advanced.leads.find((item) => item.id === lead.id)!.stage).toBe(
            'won',
        );
        expect(pipelineValue(advanced.leads)).toBe(
            pipelineValue(state.leads) - lead.value,
        );
        expect(
            workforceReducer(advanced, { type: 'ADVANCE_LEAD', id: lead.id }),
        ).toBe(advanced);
    });

    it('adds a lead and moves content through statuses', () => {
        const state = fresh();
        const withLead = workforceReducer(state, {
            type: 'ADD_LEAD',
            input: {
                company: 'Yayasan Baru',
                contact: '',
                value: 80,
                source: 'Website',
                ownerId: 'raka',
                nextStep: 'Call',
            },
        });
        expect(withLead.leads[0]).toMatchObject({
            company: 'Yayasan Baru',
            stage: 'new',
            value: 80,
        });
        expect(pipelineValue(withLead.leads)).toBe(
            pipelineValue(state.leads) + 80,
        );

        const item = state.content.find((entry) => entry.status === 'draft')!;
        const scheduled = workforceReducer(state, {
            type: 'SET_CONTENT_STATUS',
            id: item.id,
            status: 'scheduled',
        });
        expect(
            scheduled.content.find((entry) => entry.id === item.id)!.status,
        ).toBe('scheduled');

        const added = workforceReducer(state, {
            type: 'ADD_CONTENT',
            input: {
                title: 'New carousel',
                channel: 'Instagram',
                day: 99,
                format: '',
                campaign: '',
                excerpt: '',
            },
        });
        expect(added.content.at(-1)).toMatchObject({
            title: 'New carousel',
            day: 31,
            status: 'draft',
            ownerId: 'maya',
        });
    });

    it('updates settings partially and resets to a fresh demo copy', () => {
        const state = fresh();
        const updated = workforceReducer(state, {
            type: 'UPDATE_SETTINGS',
            patch: { workspaceName: 'IndoEZ Lab', dailyDigest: false },
        });
        expect(updated.settings).toMatchObject({
            workspaceName: 'IndoEZ Lab',
            dailyDigest: false,
            timezone: state.settings.timezone,
        });
        expect(state.settings.workspaceName).not.toBe('IndoEZ Lab');

        const reset = workforceReducer(updated, { type: 'RESET' });
        expect(reset).toEqual(initialState);
        expect(reset).not.toBe(initialState);
        expect(reset.agents).not.toBe(initialState.agents);
    });
});
