<?php

namespace App\Models;

use App\Actions\ChargeInvoiceCard;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Facades\Bus;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Notification;
use Illuminate\Support\Facades\Queue;

final class ChattyInvoice extends Model
{
    public function markPaid(ChargeInvoiceCard $action, $job, $user): void
    {
        dispatch($job);
        dispatch_sync($job);
        event($job);
        broadcast($job);
        SendReceipt::dispatch($this);
        SendReceipt::dispatchSync($this);
        SendReceipt::dispatchIf(true, $this);
        SendReceipt::dispatchUnless(false, $this);
        $user->notify($job);
        $user?->notifyNow($job);
        Notification::send($user, $job);
        Event::dispatch($job);
        Bus::dispatch($job);
        Queue::push($job);
        new ChargeInvoiceCard();
        ChargeInvoiceCard::make();
        $action->run();
    }
}
