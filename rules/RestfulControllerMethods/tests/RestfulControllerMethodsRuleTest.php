<?php

namespace LintRoller\Rules\RestfulControllerMethods\Tests;

use LintRoller\Helpers\ProjectLayout;
use LintRoller\Rules\RestfulControllerMethods\RestfulControllerMethodsRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<RestfulControllerMethodsRule> */
final class RestfulControllerMethodsRuleTest extends RuleTestCase
{
    protected function getRule(): Rule
    {
        return new RestfulControllerMethodsRule(new ProjectLayout(__DIR__.'/data'));
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    public function test_it_reports_public_methods_with_other_names(): void
    {
        $expected = [];

        foreach ([30 => 'markPaid', 32 => 'export', 34 => 'Archive'] as $line => $method) {
            $expected[] = [
                "Public method {$method}() is not a resource method. Make a new controller for this verb.",
                $line,
                'Read more: https://lintroller.ai/rules/restful-controller-methods',
            ];
        }

        $this->analyse([__DIR__.'/data/app/Http/Controllers/InvoiceController.php'], $expected);
    }

    public function test_it_reports_a_base_controller_in_its_own_file(): void
    {
        $this->analyse([__DIR__.'/data/app/Http/Controllers/BaseController.php'], [
            [
                'Public method inherited() is not a resource method. Make a new controller for this verb.',
                7,
                'Read more: https://lintroller.ai/rules/restful-controller-methods',
            ],
        ]);
    }

    public function test_it_ignores_files_outside_the_controllers_path(): void
    {
        $this->analyse([__DIR__.'/data/app/Services/Billing.php'], []);
    }
}
