<?php

namespace LintRoller\Rules\HttpCallsInGateways\Tests;

use LintRoller\Helpers\ProjectLayout;
use LintRoller\Rules\HttpCallsInGateways\HttpCallsInGatewaysRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<HttpCallsInGatewaysRule> */
final class HttpCallsInGatewaysRuleTest extends RuleTestCase
{
    private const TIP = 'Read more: https://lintroller.ai/rules/http-calls-in-gateways';

    protected function getRule(): Rule
    {
        return new HttpCallsInGatewaysRule(new ProjectLayout(__DIR__.'/data'));
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    public function test_it_reports_http_calls_outside_the_gateways_path(): void
    {
        $facade = fn (string $method) => "Do not call Http::{$method}() outside app/Gateways. Move the HTTP call into a gateway class.";
        $client = fn (string $method) => "Do not call {$method}() on an HTTP client outside app/Gateways. Move the HTTP call into a gateway class.";

        $this->analyse([__DIR__.'/data/app/Services/Billing.php'], [
            [$facade('get'), 22, self::TIP],
            [$facade('withToken'), 23, self::TIP],
            [$client('get'), 24, self::TIP],
            [$client('post'), 25, self::TIP],
            [$client('get'), 26, self::TIP],
            [$client('request'), 27, self::TIP],
            ['Do not create a Guzzle client outside app/Gateways. Move the HTTP call into a gateway class.', 28, self::TIP],
            [$client('get'), 29, self::TIP],
        ]);
    }

    public function test_it_allows_http_calls_in_the_gateways_path_and_other_calls(): void
    {
        $this->analyse([
            __DIR__.'/data/app/Gateways/StripeGateway.php',
            __DIR__.'/data/app/Services/Allowed.php',
        ], []);
    }

    public function test_it_ignores_files_outside_app(): void
    {
        $this->analyse([__DIR__.'/data/tests/fake-spec.php'], []);
    }
}
