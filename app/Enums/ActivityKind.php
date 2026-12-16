<?php

namespace App\Enums;

enum ActivityKind: string
{
    case Completed = 'completed';
    case Review = 'review';
    case Approved = 'approved';
    case Rejected = 'rejected';
    case Task = 'task';
    case Agent = 'agent';
    case Workflow = 'workflow';
    case Crm = 'crm';
    case Marketing = 'marketing';
    case Doc = 'doc';
    case System = 'system';
}
