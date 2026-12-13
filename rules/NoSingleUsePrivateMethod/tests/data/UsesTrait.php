<?php

namespace LintRoller\Rules\NoSingleUsePrivateMethod\tests\data;

final class UsesTrait
{
    use FormatsMoney;

    public function run(): string
    {
        return $this->money();
    }
}
