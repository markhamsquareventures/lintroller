<?php

namespace App\Actions;

final readonly class CreateInvoice
{
    public function __construct(private int $tax = 0) {}

    public function handle(int $amount): int
    {
        return $amount + $this->tax;
    }

    private function round(int $amount): int
    {
        return $amount;
    }

    protected function helper(): void {}
}
