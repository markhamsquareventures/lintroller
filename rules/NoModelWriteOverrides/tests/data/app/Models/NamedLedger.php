<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

final class NamedLedger extends Model
{
    public function markPaid(): void
    {
        $this->update(['paid_at' => now()]);
    }

    public function cancel(): void
    {
        $this->save();
    }

    public function scopeOpen($query)
    {
        return $query->whereNull('paid_at');
    }

    protected static function booted(): void {}
}
