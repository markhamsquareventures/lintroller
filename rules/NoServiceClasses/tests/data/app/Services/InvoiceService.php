<?php

namespace App\Services;

final class InvoiceService
{
    public function send(): void {}
}

abstract class BaseService {}

class Service {}

final class Pricing
{
    public function make(): object
    {
        return new class {};
    }
}

interface ReportService {}

trait CacheService {}

enum BillingService {}
