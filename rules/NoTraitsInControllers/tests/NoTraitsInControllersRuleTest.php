<?php

namespace LintRoller\Rules\NoTraitsInControllers\Tests;

use LintRoller\Helpers\ProjectLayout;
use LintRoller\Rules\NoTraitsInControllers\NoTraitsInControllersRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<NoTraitsInControllersRule> */
final class NoTraitsInControllersRuleTest extends RuleTestCase
{
    protected function getRule(): Rule
    {
        return new NoTraitsInControllersRule(new ProjectLayout(__DIR__.'/data'));
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    public function test_it_reports_traits_outside_the_illuminate_namespace(): void
    {
        $expected = [];

        foreach ([12 => 'App\Concerns\Audits', 13 => 'App\Concerns\Formats'] as $line => $trait) {
            $expected[] = [
                "Do not use the trait {$trait} in a controller. Move the shared code to an action or a base controller.",
                $line,
                'Read more: https://lintroller.ai/rules/no-traits-in-controllers',
            ];
        }

        $this->analyse([__DIR__.'/data/app/Http/Controllers/InvoiceController.php'], $expected);
    }

    public function test_it_allows_a_controller_without_traits(): void
    {
        $this->analyse([__DIR__.'/data/app/Http/Controllers/ReportController.php'], []);
    }

    public function test_it_ignores_files_outside_the_controllers_path(): void
    {
        $this->analyse([__DIR__.'/data/app/Services/Billing.php'], []);
    }
}
