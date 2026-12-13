<?php

namespace LintRoller\Rules\ConstrainedForeignIds\Tests;

use LintRoller\Helpers\ProjectLayout;
use LintRoller\Rules\ConstrainedForeignIds\ConstrainedForeignIdsRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<ConstrainedForeignIdsRule> */
final class ConstrainedForeignIdsRuleTest extends RuleTestCase
{
    private const TIP = 'Read more: https://lintroller.ai/rules/constrained-foreign-ids';

    protected function getRule(): Rule
    {
        return new ConstrainedForeignIdsRule(new ProjectLayout(__DIR__.'/data'));
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    public function test_it_reports_foreign_columns_without_a_constraint_in_migrations(): void
    {
        $expected = [];

        foreach ([14 => 'foreignId', 15 => 'foreignId', 16 => 'foreignIdFor', 17 => 'foreignUuid', 18 => 'foreignUlid', 38 => 'foreignId'] as $line => $method) {
            $expected[] = [
                "This {$method}() column has no foreign key constraint. Chain constrained() on it.",
                $line,
                self::TIP,
            ];
        }

        $columns = [
            19 => ['unsignedBigInteger', 'author_id'], 20 => ['bigInteger', 'reviewer_id'],
            21 => ['integer', 'section_id'], 22 => ['unsignedInteger', 'category_id'],
            23 => ['uuid', 'parent_id'], 24 => ['ulid', 'source_id'],
            34 => ['unsignedInteger', 'legacy_id'], 42 => ['unsignedBigInteger', 'linked_id'],
        ];

        foreach ($columns as $line => [$method, $name]) {
            $expected[] = [
                "The {$method}() column {$name} has no foreign key constraint. Use foreignId()->constrained() or add \$table->foreign('{$name}').",
                $line,
                self::TIP,
            ];
        }

        usort($expected, fn ($a, $b) => $a[1] <=> $b[1]);

        $this->analyse([__DIR__.'/data/database/migrations/2026_01_01_000000_create_posts_table.php'], $expected);
    }

    public function test_it_does_not_report_outside_migrations(): void
    {
        $this->analyse([__DIR__.'/data/app/Support/NotAMigration.php'], []);
    }
}
