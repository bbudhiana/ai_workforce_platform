import {
    Bot,
    BookOpen,
    ChartNoAxesCombined,
    Handshake,
    LayoutDashboard,
    ListChecks,
    Megaphone,
    Settings,
    ShieldCheck,
    Workflow,
    type LucideIcon,
} from 'lucide-react';
import type { PageId } from './types';

export interface NavItem {
    id: PageId;
    label: string;
    icon: LucideIcon;
    section: 'Command' | 'Operations' | 'Growth' | 'System';
    description: string;
}

export const NAV_ITEMS: NavItem[] = [
    {
        id: 'overview',
        label: 'Overview',
        icon: LayoutDashboard,
        section: 'Command',
        description: 'Founder command center and live workforce pulse',
    },
    {
        id: 'employees',
        label: 'AI Employees',
        icon: Bot,
        section: 'Command',
        description: 'Profiles, mandates, and availability of five agents',
    },
    {
        id: 'tasks',
        label: 'Tasks & Projects',
        icon: ListChecks,
        section: 'Command',
        description: 'Assign, track, and deliver work across the team',
    },
    {
        id: 'approvals',
        label: 'Approvals',
        icon: ShieldCheck,
        section: 'Command',
        description: 'Decisions that stay in the Founder’s hands',
    },
    {
        id: 'automation',
        label: 'Automation',
        icon: Workflow,
        section: 'Operations',
        description: 'n8n workflows that orchestrate the workforce',
    },
    {
        id: 'knowledge',
        label: 'Knowledge Hub',
        icon: BookOpen,
        section: 'Operations',
        description: 'Playbooks, research, and client knowledge',
    },
    {
        id: 'crm',
        label: 'Business & CRM',
        icon: Handshake,
        section: 'Growth',
        description: 'Leads, proposals, and the sales pipeline',
    },
    {
        id: 'marketing',
        label: 'Marketing Studio',
        icon: Megaphone,
        section: 'Growth',
        description: 'Content calendar and campaign pipeline',
    },
    {
        id: 'analytics',
        label: 'Analytics & Reports',
        icon: ChartNoAxesCombined,
        section: 'Growth',
        description: 'Productivity, cost, and output metrics',
    },
    {
        id: 'settings',
        label: 'Settings',
        icon: Settings,
        section: 'System',
        description: 'Workspace, security, and integrations',
    },
];

export const NAV_SECTIONS = [
    'Command',
    'Operations',
    'Growth',
    'System',
] as const;

export function navItem(id: PageId) {
    return NAV_ITEMS.find((item) => item.id === id) ?? NAV_ITEMS[0];
}
