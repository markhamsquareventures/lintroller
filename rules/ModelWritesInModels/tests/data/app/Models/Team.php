<?php

namespace App\Models;

final class Team
{
    public function transfer(User $owner): void
    {
        $owner->update(['team_id' => 2]);
        User::where('team_id', 1)->delete();
    }
}
