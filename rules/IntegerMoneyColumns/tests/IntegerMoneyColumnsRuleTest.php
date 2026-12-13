<?php

namespace LintRoller\Rules\IntegerMoneyColumns\Tests;

use LintRoller\Helpers\ProjectLayout;
use LintRoller\Rules\IntegerMoneyColumns\IntegerMoneyColumnsRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<IntegerMoneyColumnsRule> */
final class IntegerMoneyColumnsRuleTest extends RuleTestCase
{
    private string $moneyWords = 'price amount total subtotal cost fee balance tax discount salary wage revenue payment refund';

    protected function getRule(): Rule
    {
        return new IntegerMoneyColumnsRule(new ProjectLayout(__DIR__.'/data'), $this->moneyWords);
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    public function test_it_reports_float_double_and_decimal_money_columns_in_migrations(): void
    {
        $expected = [];

        foreach ([16 => 'double', 17 => 'decimal', 22 => 'decimal', 23 => 'float', 24 => 'decimal', 29 => 'decimal'] as $line => $method) {
            $expected[] = [
                "Do not store a money value with {$method}(). Store an integer in the smallest whole unit, such as cents.",
                $line,
                'Read more: https://lintroller.ai/rules/integer-money-columns',
            ];
        }

        $this->analyse([__DIR__.'/data/database/migrations/2026_01_01_000000_create_products_table.php'], $expected);
    }

    public function test_it_reads_the_money_words_from_the_option(): void
    {
        $this->moneyWords = 'weight';

        $this->analyse([__DIR__.'/data/database/migrations/2026_01_01_000000_create_products_table.php'], [[
            'Do not store a money value with float(). Store an integer in the smallest whole unit, such as cents.',
            15,
            'Read more: https://lintroller.ai/rules/integer-money-columns',
        ]]);
    }

    public function test_it_does_not_report_outside_migrations(): void
    {
        $this->analyse([__DIR__.'/data/app/Support/NotAMigration.php'], []);
    }
}
