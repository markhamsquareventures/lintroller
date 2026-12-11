<?php

use App\Models\User;

function resetUser(User $user): void
{
    $user->update(['name' => 'Ada']);
}
