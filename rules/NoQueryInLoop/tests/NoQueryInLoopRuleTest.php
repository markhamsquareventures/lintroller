<?php

namespace LintRoller\Rules\NoQueryInLoop\Tests;

use LintRoller\Helpers\ProjectLayout;
use LintRoller\Rules\NoQueryInLoop\NoQueryInLoopRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<NoQueryInLoopRule> */
final class NoQueryInLoopRuleTest extends RuleTestCase
{
    protected function getRule(): Rule
    {
        return new NoQueryInLoopRule(new ProjectLayout(__DIR__.'/data'));
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    public function test_it_reports_queries_that_run_once_per_loop_pass(): void
    {
        $expected = [];
        $calls = [
            16 => 'count', 17 => 'get', 18 => 'find', 19 => 'first', 20 => 'exists',
            21 => 'doesntExist', 22 => 'pluck', 26 => 'count', 27 => 'value', 30 => 'exists',
            31 => 'sole', 35 => 'sum', 36 => 'max', 39 => 'firstOrFail', 41 => 'avg',
            42 => 'min', 45 => 'paginate', 78 => 'count',
        ];

        foreach ($calls as $line => $method) {
            $expected[] = [
                "Do not run {$method}() inside a loop. Load the data once before the loop with with(), load() or one whereIn query.",
                $line,
                'Read more: https://lintroller.ai/rules/no-query-in-loop',
            ];
        }

        $this->analyse([__DIR__.'/data/app/Http/Controllers/LoopReportController.php'], $expected);
    }

    public function test_it_reports_a_query_in_a_trait_loop(): void
    {
        $this->analyse([
            __DIR__.'/data/app/PostCounter.php',
            __DIR__.'/data/app/Concerns/CountsPosts.php',
        ], [
            [
                'Do not run count() inside a loop. Load the data once before the loop with with(), load() or one whereIn query.',
                13,
                'Read more: https://lintroller.ai/rules/no-query-in-loop',
            ],
        ]);
    }

    public function test_it_skips_files_outside_app(): void
    {
        $this->analyse([__DIR__.'/data/tests/Feature/report-helpers.php'], []);
    }
}
