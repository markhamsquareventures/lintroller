<?php

namespace LintRoller\Rules\PestFunctionsOverThis\Tests;

use LintRoller\Helpers\ProjectLayout;
use LintRoller\Rules\PestFunctionsOverThis\PestFunctionsOverThisRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<PestFunctionsOverThisRule> */
final class PestFunctionsOverThisRuleTest extends RuleTestCase
{
    protected function getRule(): Rule
    {
        return new PestFunctionsOverThisRule(new ProjectLayout(__DIR__.'/data'));
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    public function test_it_reports_this_calls_that_have_a_pest_function(): void
    {
        $expected = [];
        $calls = [
            6 => 'actingAs', 7 => 'assertDatabaseHas', 8 => 'withoutMiddleware',
            9 => 'freezeTime', 12 => 'getJson', 15 => 'seed',
        ];

        foreach ($calls as $line => $method) {
            $expected[] = [
                "Call the Pest function {$method}() instead of \$this->{$method}(). Import it with: use function Pest\\Laravel\\{$method};",
                $line,
                'Read more: https://lintroller.ai/rules/pest-functions-over-this',
            ];
        }

        $this->analyse([__DIR__.'/data/tests/Feature/users-spec.php'], $expected);
    }

    public function test_it_skips_test_classes_and_files_outside_tests(): void
    {
        $this->analyse([
            __DIR__.'/data/tests/Feature/UserFeatureCase.php',
            __DIR__.'/data/app/routes.php',
        ], []);
    }
}
