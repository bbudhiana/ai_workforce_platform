<?php

use Illuminate\Support\Facades\Broadcast;

// Public ping channel: carries no data, only "reload your props".
// Private user channel stays available for future per-user notifications.
Broadcast::channel('workforce', fn () => true);

Broadcast::channel('App.Models.User.{id}', function ($user, $id) {
    return (string) $user->id === (string) $id;
});
