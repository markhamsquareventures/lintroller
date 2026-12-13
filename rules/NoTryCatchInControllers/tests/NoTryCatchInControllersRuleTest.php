<?php

namespace LintRoller\Rules\NoTryCatchInControllers\Tests;

use LintRoller\Helpers\ProjectLayout;
use LintRoller\Rules\NoTryCatchInControllers\NoTryCatchInControllersRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<NoTryCatchInControllersRule> */
final class NoTryCatchInControllersRuleTest extends RuleTestCase
{
    protected function getRule(): Rule
    {
        return new NoTryCatchInControllersRule(new ProjectLayout(__DIR__.'/data'));
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    public function test_it_reports_a_try_block_that_has_a_catch(): void
    {
        $expected = [];

        foreach ([9, 15, 24] as $line) {
            $expected[] = [
                'Do not catch an exception in a controller. Throw a framework exception and let the exception handler render it.',
                $line,
                'Read more: https://lintroller.ai/rules/no-try-catch-in-controllers',
            ];
        }

        $this->analyse([__DIR__.'/data/app/Http/Controllers/InvoiceController.php'], $expected);
    }

    public function test_it_ignores_files_outside_the_controllers_path(): void
    {
        $this->analyse([__DIR__.'/data/app/Services/Billing.php'], []);
    }
}
