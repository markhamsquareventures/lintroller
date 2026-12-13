<?php

namespace LintRoller\Rules\TimestampsOverBooleans\Tests;

use LintRoller\Helpers\ProjectLayout;
use LintRoller\Rules\TimestampsOverBooleans\TimestampsOverBooleansRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<TimestampsOverBooleansRule> */
final class TimestampsOverBooleansRuleTest extends RuleTestCase
{
    private const TIP = 'Read more: https://lintroller.ai/rules/timestamps-over-booleans';

    private const MIGRATION = __DIR__.'/data/database/migrations/2026_01_01_000000_create_articles_table.php';

    private string $prefixes = 'is_ has_';

    protected function getRule(): Rule
    {
        return new TimestampsOverBooleansRule(new ProjectLayout(__DIR__.'/data'), $this->prefixes);
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    private function message(string $name, string $hint): string
    {
        return "The boolean column {$name} does not record when the state changed. Use a nullable timestamp, {$hint}.";
    }

    public function test_it_reports_booleans_with_the_default_prefixes(): void
    {
        $this->analyse([self::MIGRATION], [
            [$this->message('is_published', 'such as published_at'), 13, self::TIP],
            [$this->message('has_comments', 'with a name that ends in _at'), 14, self::TIP],
            [$this->message('IS_FEATURED', 'such as featured_at'), 15, self::TIP],
            [$this->message('is_pinned', 'such as pinned_at'), 21, self::TIP],
            [$this->message('is_archived', 'such as archived_at'), 26, self::TIP],
        ]);
    }

    public function test_it_uses_the_prefixes_option(): void
    {
        $this->prefixes = 'enabled';

        $this->analyse([self::MIGRATION], [
            [$this->message('enabled', 'with a name that ends in _at'), 16, self::TIP],
        ]);
    }

    public function test_it_does_not_report_outside_migrations(): void
    {
        $this->analyse([__DIR__.'/data/app/Support/NotAMigration.php'], []);
    }
}
