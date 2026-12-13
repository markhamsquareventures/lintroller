<?php

namespace LintRoller\Rules\ActionsSkipHttp\Tests;

use LintRoller\Helpers\ProjectLayout;
use LintRoller\Rules\ActionsSkipHttp\ActionsSkipHttpRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<ActionsSkipHttpRule> */
final class ActionsSkipHttpRuleTest extends RuleTestCase
{
    private string $ignoredFolders = 'Fortify';

    protected function getRule(): Rule
    {
        return new ActionsSkipHttpRule(new ProjectLayout(__DIR__.'/data'), $this->ignoredFolders);
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    /** @return array{string, int, string} */
    private static function error(string $message, int $line): array
    {
        return [$message, $line, 'Read more: https://lintroller.ai/rules/actions-skip-http'];
    }

    public function test_it_reports_http_code_in_an_action(): void
    {
        $parameter = 'Do not take a request object in an action. Read and validate the request in the controller, then pass plain values or models to handle().';
        $helper = 'Do not call request() in an action. Read the request in the controller, then pass plain values or models to handle().';
        $facade = 'Do not call the %s facade in an action. Read the request or check the policy in the controller, then pass plain values or models to handle().';
        $authorize = 'Do not call authorize() in an action. Authorize in the controller, then pass plain values or models to handle().';

        $this->analyse([__DIR__.'/data/app/Actions/BadActions.php'], [
            self::error($parameter, 13),
            self::error($parameter, 15),
            self::error($parameter, 17),
            self::error($helper, 21),
            self::error($helper, 26),
            self::error(sprintf($facade, 'Gate'), 31),
            self::error(sprintf($facade, 'Request'), 36),
            self::error($authorize, 41),
            self::error($authorize, 46),
            self::error($parameter, 51),
        ]);
    }

    public function test_it_allows_actions_that_take_plain_values_and_models(): void
    {
        $this->analyse([__DIR__.'/data/app/Actions/GoodActions.php'], []);
    }

    public function test_it_skips_the_ignored_folders(): void
    {
        $this->analyse([__DIR__.'/data/app/Actions/Fortify/CreateNewUser.php'], []);
    }

    public function test_the_ignored_folders_are_an_option(): void
    {
        $this->ignoredFolders = 'Other';

        $this->analyse([__DIR__.'/data/app/Actions/Fortify/CreateNewUser.php'], [
            self::error('Do not take a request object in an action. Read and validate the request in the controller, then pass plain values or models to handle().', 9),
            self::error('Do not call request() in an action. Read the request in the controller, then pass plain values or models to handle().', 11),
        ]);
    }

    public function test_it_ignores_files_outside_the_actions_path(): void
    {
        $this->analyse([__DIR__.'/data/app/Http/Controllers/InvoiceController.php'], []);
    }
}
