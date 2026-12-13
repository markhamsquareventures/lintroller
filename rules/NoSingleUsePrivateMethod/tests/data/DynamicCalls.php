<?php

namespace LintRoller\Rules\NoSingleUsePrivateMethod\tests\data;

final class DynamicCalls
{
    public function run(string $name): void
    {
        $this->$name();
        $this->target();
    }

    private function target(): void {}
}
