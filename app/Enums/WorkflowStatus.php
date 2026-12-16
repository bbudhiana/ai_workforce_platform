<?php

namespace App\Enums;

enum WorkflowStatus: string
{
    case Active = 'active';
    case Paused = 'paused';
}
