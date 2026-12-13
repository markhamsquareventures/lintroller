<?php

namespace App\Services;

final class Billing
{
    public function charge(): void
    {
        try {
            $this->send();
        } catch (\Exception $e) {
            report($e);
        }
    }

    private function send(): void {}
}
