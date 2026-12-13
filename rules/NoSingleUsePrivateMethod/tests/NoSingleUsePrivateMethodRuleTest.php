<?php

namespace LintRoller\Rules\NoSingleUsePrivateMethod\Tests;

use LintRoller\Rules\NoSingleUsePrivateMethod\NoSingleUsePrivateMethodRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<NoSingleUsePrivateMethodRule> */
final class NoSingleUsePrivateMethodRuleTest extends RuleTestCase
{
    protected function getRule(): Rule
    {
        return new NoSingleUsePrivateMethodRule;
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    public function test_it_reports_private_methods_with_one_reference(): void
    {
        $expected = [];
        $methods = [
            44 => 'configure', 51 => 'boot', 54 => 'subtotal', 59 => 'tax', 64 => 'fee',
            74 => 'compare', 79 => 'double', 84 => 'format', 96 => 'stringCallable', 113 => 'asString',
        ];

        foreach ($methods as $line => $method) {
            $expected[] = [
                "Private method {$method}() has one caller. Inline it at the call site, and extract a method when a second caller appears.",
                $line,
                'Read more: https://lintroller.ai/rules/no-single-use-private-method',
            ];
        }

        $this->analyse([__DIR__.'/data/Checkout.php'], $expected);
    }

    public function test_it_skips_trait_methods_and_classes_with_dynamic_calls(): void
    {
        $this->analyse([
            __DIR__.'/data/UsesTrait.php',
            __DIR__.'/data/FormatsMoney.php',
            __DIR__.'/data/DynamicCalls.php',
        ], []);
    }
}
