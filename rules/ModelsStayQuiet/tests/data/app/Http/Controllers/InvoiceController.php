<?php

namespace App\Http\Controllers;

use App\Actions\MarkInvoicePaid;
use Illuminate\Support\Facades\Event;

final class InvoiceController
{
    public function store(MarkInvoicePaid $action, $job): void
    {
        dispatch($job);
        event($job);
        Event::dispatch($job);
        SendReceipt::dispatch($job);
        $action->run();
        new MarkInvoicePaid();
    }
}
