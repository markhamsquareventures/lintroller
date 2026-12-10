<?php

namespace LintRoller\Rules\ModelWritesInModels\Tests;

use LintRoller\Helpers\ProjectLayout;
use LintRoller\Rules\ModelWritesInModels\ModelWritesInModelsRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<ModelWritesInModelsRule> */
final class ModelWritesInModelsRuleTest extends RuleTestCase
{
    protected function getRule(): Rule
    {
        return new ModelWritesInModelsRule(new ProjectLayout(__DIR__.'/data'));
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    public function test_it_reports_model_and_query_writes_in_app_code(): void
    {
        $expected = [];
        $calls = [
            13 => 'update', 14 => 'save', 15 => 'Delete', 16 => 'fill', 17 => 'increment',
            18 => 'decrement', 19 => 'touch', 20 => 'forceDelete', 21 => 'forceFill',
            22 => 'updateQuietly', 23 => 'saveQuietly', 24 => 'deleteQuietly', 25 => 'restore',
            26 => 'push', 27 => 'update', 29 => 'update', 30 => 'delete', 31 => 'increment',
            32 => 'decrement', 33 => 'upsert', 34 => 'updateOrCreate', 35 => 'update',
        ];

        foreach ($calls as $line => $method) {
            $expected[] = [
                "Do not call {$method}() on a model outside app/Models. Add a named state-change method to the model.",
                $line,
                'Read more: https://lintroller.ai/rules/model-writes-in-models',
            ];
        }

        $this->analyse([__DIR__.'/data/app/Http/Controllers/UserController.php'], $expected);
    }

    public function test_it_allows_writes_in_the_models_path_tests_and_database(): void
    {
        $this->analyse([
            __DIR__.'/data/app/Models/Team.php',
            __DIR__.'/data/tests/helpers.php',
            __DIR__.'/data/database/seeders/UserSeeder.php',
        ], []);
    }
}
