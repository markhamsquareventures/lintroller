<?php

namespace LintRoller\Rules\ModelsStayQuiet\Tests;

use LintRoller\Helpers\ProjectLayout;
use LintRoller\Rules\ModelsStayQuiet\ModelsStayQuietRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<ModelsStayQuietRule> */
final class ModelsStayQuietRuleTest extends RuleTestCase
{
    private const TIP = 'Read more: https://lintroller.ai/rules/models-stay-quiet';

    public static function setUpBeforeClass(): void
    {
        // The fixtures sit in the layout root, so Composer does not autoload them.
        foreach (['Actions/ChargeInvoiceCard', 'Models/ChattyInvoice', 'Models/QuietInvoice'] as $file) {
            require_once __DIR__."/data/app/{$file}.php";
        }
    }

    protected function getRule(): Rule
    {
        return new ModelsStayQuietRule(new ProjectLayout(__DIR__.'/data'));
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    public function test_it_reports_side_effects_and_action_use_in_a_model(): void
    {
        $expected = [];
        $calls = [
            16 => 'dispatch()', 17 => 'dispatch_sync()', 18 => 'event()', 19 => 'broadcast()',
            20 => 'dispatch()', 21 => 'dispatchSync()', 22 => 'dispatchIf()', 23 => 'dispatchUnless()',
            24 => 'notify()', 25 => 'notifyNow()', 26 => 'Notification::send()', 27 => 'Event::dispatch()',
            28 => 'Bus::dispatch()', 29 => 'Queue::push()',
        ];

        foreach ($calls as $line => $call) {
            $expected[] = ["Do not call {$call} in a model. Change state and return. Let the caller run side effects after the write.", $line, self::TIP];
        }

        foreach ([30, 31, 32] as $line) {
            $expected[] = ['Do not use the action App\Actions\ChargeInvoiceCard in a model. Call the model method from the action instead.', $line, self::TIP];
        }

        $this->analyse([
            __DIR__.'/data/app/Actions/ChargeInvoiceCard.php',
            __DIR__.'/data/app/Models/ChattyInvoice.php',
        ], $expected);
    }

    public function test_it_allows_a_quiet_model_and_side_effects_outside_the_models_path(): void
    {
        $this->analyse([
            __DIR__.'/data/app/Actions/ChargeInvoiceCard.php',
            __DIR__.'/data/app/Models/QuietInvoice.php',
            __DIR__.'/data/app/Http/Controllers/InvoiceController.php',
        ], []);
    }
}
