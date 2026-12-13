<?php

namespace LintRoller\Rules\NoServiceClasses\Tests;

use LintRoller\Helpers\ProjectLayout;
use LintRoller\Rules\NoServiceClasses\NoServiceClassesRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<NoServiceClassesRule> */
final class NoServiceClassesRuleTest extends RuleTestCase
{
    protected function getRule(): Rule
    {
        return new NoServiceClassesRule(new ProjectLayout(__DIR__.'/data'));
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    /** @return array{string, int, string} */
    private static function error(string $class, int $line): array
    {
        return [
            "Do not make the service class {$class}. Use an action with one handle() method, or a Gateway class for a third-party API.",
            $line,
            'Read more: https://lintroller.ai/rules/no-service-classes',
        ];
    }

    public function test_it_reports_classes_that_end_in_service(): void
    {
        $this->analyse([__DIR__.'/data/app/Services/InvoiceService.php'], [
            self::error('InvoiceService', 5),
            self::error('BaseService', 10),
            self::error('Service', 12),
        ]);
    }

    public function test_it_allows_service_providers_and_other_names(): void
    {
        $this->analyse([
            __DIR__.'/data/app/Providers/AppServiceProvider.php',
            __DIR__.'/data/app/Gateways/StripeGateway.php',
        ], []);
    }

    public function test_it_ignores_files_outside_the_app_path(): void
    {
        $this->analyse([__DIR__.'/data/tests/PaymentService.php'], []);
    }
}
