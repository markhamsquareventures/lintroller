<?php

namespace LintRoller\Rules\ActionShape\Tests;

use LintRoller\Helpers\ProjectLayout;
use LintRoller\Rules\ActionShape\ActionShapeRule;
use PHPStan\Rules\Rule;
use PHPStan\Testing\RuleTestCase;

/** @extends RuleTestCase<ActionShapeRule> */
final class ActionShapeRuleTest extends RuleTestCase
{
    private string $ignoredFolders = 'Fortify';

    protected function getRule(): Rule
    {
        return new ActionShapeRule(new ProjectLayout(__DIR__.'/data'), $this->ignoredFolders);
    }

    public static function getAdditionalConfigFiles(): array
    {
        return [__DIR__.'/../../../vendor/larastan/larastan/extension.neon'];
    }

    /** @return array{string, int, string} */
    private static function error(string $message, int $line): array
    {
        return [$message, $line, 'Read more: https://lintroller.ai/rules/action-shape'];
    }

    public function test_it_reports_a_class_that_is_not_final(): void
    {
        $this->analyse([__DIR__.'/data/app/Actions/NotFinal.php'], [
            self::error('Make the action class NotFinal final. Every action has the same shape.', 5),
        ]);
    }

    public function test_it_reports_a_class_that_is_not_readonly(): void
    {
        $this->analyse([__DIR__.'/data/app/Actions/NotReadonly.php'], [
            self::error('Make the action class NotReadonly readonly. Every action has the same shape.', 5),
        ]);
    }

    public function test_it_reports_a_class_with_no_public_handle_method(): void
    {
        $this->analyse([__DIR__.'/data/app/Actions/NoHandle.php'], [
            self::error('Give the action class NoHandle a public handle() method. Every action has the same shape.', 5),
        ]);
    }

    public function test_it_reports_each_public_method_that_is_not_handle(): void
    {
        $this->analyse([__DIR__.'/data/app/Actions/ExtraMethods.php'], [
            self::error('Make run() private or move it out of the action class ExtraMethods. An action has one public method, handle().', 9),
            self::error('Make make() private or move it out of the action class ExtraMethods. An action has one public method, handle().', 11),
        ]);
    }

    public function test_it_reports_one_message_for_each_problem(): void
    {
        $this->analyse([__DIR__.'/data/app/Actions/Everything.php'], [
            self::error('Make the action class Everything final. Every action has the same shape.', 5),
            self::error('Make the action class Everything readonly. Every action has the same shape.', 5),
            self::error('Give the action class Everything a public handle() method. Every action has the same shape.', 5),
            self::error('Make run() private or move it out of the action class Everything. An action has one public method, handle().', 7),
        ]);
    }

    public function test_it_allows_a_well_formed_action_and_other_declarations(): void
    {
        $this->analyse([
            __DIR__.'/data/app/Actions/CreateInvoice.php',
            __DIR__.'/data/app/Actions/helpers.php',
        ], []);
    }

    public function test_it_skips_the_ignored_folders(): void
    {
        $this->analyse([__DIR__.'/data/app/Actions/Fortify/CreateNewUser.php'], []);
    }

    public function test_the_ignored_folders_are_an_option(): void
    {
        $this->ignoredFolders = 'Other';

        $this->analyse([__DIR__.'/data/app/Actions/Fortify/CreateNewUser.php'], [
            self::error('Make the action class CreateNewUser final. Every action has the same shape.', 5),
            self::error('Make the action class CreateNewUser readonly. Every action has the same shape.', 5),
            self::error('Give the action class CreateNewUser a public handle() method. Every action has the same shape.', 5),
            self::error('Make create() private or move it out of the action class CreateNewUser. An action has one public method, handle().', 7),
        ]);
    }

    public function test_it_ignores_files_outside_the_actions_path(): void
    {
        $this->analyse([__DIR__.'/data/app/Services/Loose.php'], []);
    }
}
