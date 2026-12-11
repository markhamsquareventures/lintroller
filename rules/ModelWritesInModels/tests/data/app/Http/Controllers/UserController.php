<?php

namespace App\Http\Controllers;

use App\Models\Post;
use App\Models\User;
use App\Report;

final class UserController
{
    public function update(User $user, ?Post $post, Report $report): void
    {
        $user->update(['name' => 'Ada']);
        $user->save();
        $user->Delete();
        $user->fill(['name' => 'Ada']);
        $user->increment('logins');
        $user->decrement('credits');
        $user->touch();
        $user->forceDelete();
        $user->forceFill(['name' => 'Ada']);
        $user->updateQuietly(['name' => 'Ada']);
        $user->saveQuietly();
        $user->deleteQuietly();
        $user->restore();
        $user->push();
        $post?->update(['title' => 'Draft']);

        User::where('active', false)->update(['active' => true]);
        User::query()->whereKey(1)->delete();
        User::where('id', 1)->increment('logins');
        User::query()->decrement('credits');
        User::query()->upsert([], ['id']);
        User::updateOrCreate(['email' => 'a@b.c'], ['name' => 'Ada']);
        $user->posts()->update(['title' => 'Draft']);

        User::create(['name' => 'Ada']);
        User::firstOrCreate(['email' => 'a@b.c']);
        $user->posts()->create(['title' => 'Draft']);
        $report->update();
        $report->save();
    }
}
