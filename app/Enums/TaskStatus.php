<?php

namespace App\Enums;

enum TaskStatus: string
{
    case Backlog = 'backlog';
    case InProgress = 'in_progress';
    case Review = 'review';
    case Completed = 'completed';

    /**
     * @return array<int, self>
     */
    public function allowedTransitions(): array
    {
        return match ($this) {
            self::Backlog => [self::InProgress],
            self::InProgress => [self::Backlog, self::Review, self::Completed],
            self::Review => [self::Backlog, self::InProgress, self::Completed],
            self::Completed => [self::InProgress],
        };
    }

    public function canTransitionTo(self $next): bool
    {
        return $next === $this || in_array($next, $this->allowedTransitions(), true);
    }
}
