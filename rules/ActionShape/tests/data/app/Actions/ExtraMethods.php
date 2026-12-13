<?php

namespace App\Actions;

final readonly class ExtraMethods
{
    public function handle(): void {}

    public function run(): void {}

    public static function make(): self
    {
        return new self();
    }
}
