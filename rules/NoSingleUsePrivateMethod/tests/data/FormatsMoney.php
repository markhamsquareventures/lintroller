<?php

namespace LintRoller\Rules\NoSingleUsePrivateMethod\tests\data;

trait FormatsMoney
{
    public function money(): string
    {
        return $this->cents();
    }

    private function cents(): string
    {
        return '0';
    }
}
