<?php

namespace LintRoller\Rules\InertiaMaxProps\Tests;

use LintRoller\Rules\InertiaMaxProps\InertiaMaxPropsRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<InertiaMaxPropsRule> */
final class InertiaMaxPropsRuleTest extends RuleTestCase
{
    private int $maxProps = 5;

    protected function getRule(): Rule
    {
        return new InertiaMaxPropsRule($this->maxProps);
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    /** @return array{string, int, string} */
    private static function error(int $count, int $max, int $line): array
    {
        return [
            "This page render sends {$count} props. The limit is {$max}. Pass a resource or the whole object instead.",
            $line,
            'Read more: https://lintroller.ai/rules/inertia-max-props',
        ];
    }

    public function test_it_reports_renders_with_more_props_than_the_limit(): void
    {
        $this->analyse([__DIR__.'/data/renders.php'], [
            self::error(6, 5, 14),
            self::error(6, 5, 15),
            self::error(6, 5, 16),
            self::error(7, 5, 19),
            self::error(6, 5, 22),
            self::error(6, 5, 24),
        ]);
    }

    public function test_the_limit_is_an_option(): void
    {
        $this->maxProps = 1;

        $this->analyse([__DIR__.'/data/renders.php'], [
            self::error(6, 1, 14),
            self::error(6, 1, 15),
            self::error(6, 1, 16),
            self::error(7, 1, 19),
            self::error(6, 1, 22),
            self::error(6, 1, 24),
            self::error(5, 1, 26),
        ]);
    }

    public function test_it_ignores_calls_that_are_not_page_renders(): void
    {
        $this->analyse([__DIR__.'/data/other.php'], []);
    }
}
