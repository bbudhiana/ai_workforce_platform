<?php

namespace App\Enums;

enum RunStatus: string
{
    case Queued = 'queued';
    case Running = 'running';
    case NeedsApproval = 'needs_approval';
    case Succeeded = 'succeeded';
    case Failed = 'failed';
}
