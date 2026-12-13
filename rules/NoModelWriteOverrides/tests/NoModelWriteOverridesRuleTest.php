<?php

namespace LintRoller\Rules\NoModelWriteOverrides\Tests;

use LintRoller\Rules\NoModelWriteOverrides\NoModelWriteOverridesRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<NoModelWriteOverridesRule> */
final class NoModelWriteOverridesRuleTest extends RuleTestCase
{
    public static function setUpBeforeClass(): void
    {
        // The fixtures define classes in the App namespace, so Composer does not autoload them.
        foreach (['Models/OverridingLedger', 'Models/NamedLedger', 'Services/Archive'] as $file) {
            require_once __DIR__."/data/app/{$file}.php";
        }
    }

    protected function getRule(): Rule
    {
        return new NoModelWriteOverridesRule();
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    public function test_it_reports_each_write_method_a_model_declares(): void
    {
        $expected = [];
        $methods = [
            9 => 'save', 14 => 'Update', 19 => 'delete', 24 => 'fill', 29 => 'forceFill',
            34 => 'push', 39 => 'touch', 44 => 'increment', 49 => 'decrement', 54 => 'forceDelete',
            59 => 'restore', 64 => 'saveQuietly', 69 => 'updateQuietly', 74 => 'deleteQuietly',
            79 => 'restoreQuietly', 84 => 'saveOrFail', 89 => 'updateOrFail', 94 => 'deleteOrFail',
        ];

        foreach ($methods as $line => $method) {
            $expected[] = [
                "Do not override {$method}() in a model. Add a named state-change method that checks its rule and then writes.",
                $line,
                'Read more: https://lintroller.ai/rules/no-model-write-overrides',
            ];
        }

        $this->analyse([__DIR__.'/data/app/Models/OverridingLedger.php'], $expected);
    }

    public function test_it_allows_named_methods_and_classes_that_are_not_models(): void
    {
        $this->analyse([
            __DIR__.'/data/app/Models/NamedLedger.php',
            __DIR__.'/data/app/Services/Archive.php',
        ], []);
    }
}
