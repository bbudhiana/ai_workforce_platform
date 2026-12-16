<?php

namespace App\Events;

use Illuminate\Broadcasting\Channel;
use Illuminate\Contracts\Broadcasting\ShouldBroadcast;
use Illuminate\Foundation\Events\Dispatchable;
use Illuminate\Queue\SerializesModels;

/**
 * A ping for open tabs: the workspace changed, reload your Inertia props.
 * Carries no data, so a public channel is safe.
 */
class WorkforceUpdated implements ShouldBroadcast
{
    use Dispatchable, SerializesModels;

    /** @return array<int, Channel> */
    public function broadcastOn(): array
    {
        return [new Channel('workforce')];
    }

    public function broadcastAs(): string
    {
        return 'workforce.updated';
    }
}
