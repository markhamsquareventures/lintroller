<?php

namespace LintRoller\Rules\GatewayReturnsResponse\Tests;

use LintRoller\Helpers\ProjectLayout;
use LintRoller\Rules\GatewayReturnsResponse\GatewayReturnsResponseRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<GatewayReturnsResponseRule> */
final class GatewayReturnsResponseRuleTest extends RuleTestCase
{
    private const TIP = 'Read more: https://lintroller.ai/rules/gateway-returns-response';

    protected function getRule(): Rule
    {
        return new GatewayReturnsResponseRule(new ProjectLayout(__DIR__.'/data'));
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    public function test_it_reports_public_methods_that_do_not_return_a_response(): void
    {
        $message = fn (string $class, string $method) => "Gateway method {$class}::{$method}() must return Illuminate\\Http\\Client\\Response. Return the raw response and let the caller handle it.";

        $this->analyse([__DIR__.'/data/app/Gateways/StripeGateway.php'], [
            [$message('StripeGateway', 'listCharges'), 17, self::TIP],
            [$message('StripeGateway', 'refund'), 22, self::TIP],
            [$message('StripeGateway', 'findCustomer'), 27, self::TIP],
            [$message('StripeGateway', 'void'), 32, self::TIP],
        ]);
    }

    public function test_it_checks_static_methods_and_skips_interfaces_and_traits(): void
    {
        $this->analyse([__DIR__.'/data/app/Gateways/SlackGateway.php'], [
            ['Gateway method SlackGateway::channels() must return Illuminate\Http\Client\Response. Return the raw response and let the caller handle it.', 28, self::TIP],
        ]);
    }

    public function test_it_ignores_files_outside_the_gateways_path(): void
    {
        $this->analyse([__DIR__.'/data/app/Services/Billing.php'], []);
    }
}
