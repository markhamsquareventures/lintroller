<?php

namespace App\Models;

use App\Support\Event;
use Illuminate\Database\Eloquent\Model;

final class QuietInvoice extends Model
{
    /** @var array<string, class-string> */
    protected $dispatchesEvents = ['saved' => 'App\Events\InvoiceSaved'];

    public function markPaid(): void
    {
        $this->paid_at = now();
        $this->save();
        $this->dispatch = 1;
        $this->notified();
        Other::make();
        collect([1])->each(fn ($n) => $n);
        Event::record('paid');
    }

    public function notified(): void {}
}
