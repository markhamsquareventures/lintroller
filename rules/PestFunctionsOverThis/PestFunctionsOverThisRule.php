<?php

namespace LintRoller\Rules\PestFunctionsOverThis;

use LintRoller\Helpers\ProjectLayout;
use PhpParser\Node;
use PhpParser\Node\Expr\MethodCall;
use PhpParser\Node\Expr\Variable;
use PhpParser\Node\Identifier;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleErrorBuilder;

/** @implements Rule<MethodCall> */
final class PestFunctionsOverThisRule implements Rule
{
    // The functions in the Pest\Laravel namespace, from
    // https://github.com/pestphp/pest-plugin-laravel/tree/5.x/src
    private const PEST_FUNCTIONS = [
        'actingAs', 'artisan', 'assertAuthenticated', 'assertAuthenticatedAs', 'assertCredentials',
        'assertDatabaseCount', 'assertDatabaseEmpty', 'assertDatabaseHas', 'assertDatabaseMissing',
        'assertGuest', 'assertInvalidCredentials', 'assertModelExists', 'assertModelMissing',
        'assertNotSoftDeleted', 'assertSoftDeleted', 'be', 'call', 'castAsJson', 'delete', 'deleteJson',
        'disableCookieEncryption', 'expectsDatabaseQueryCount', 'flushHeaders', 'flushSession',
        'followingRedirects', 'forgetMock', 'freezeSecond', 'freezeTime', 'from', 'get', 'getConnection',
        'getJson', 'handleExceptions', 'handleValidationExceptions', 'hasCredentials', 'head', 'instance',
        'isAuthenticated', 'isSoftDeletableModel', 'json', 'mock', 'options', 'optionsJson', 'partialMock',
        'patch', 'patchJson', 'post', 'postJson', 'put', 'putJson', 'seed', 'session', 'spy',
        'startSession', 'swap', 'travel', 'travelBack', 'travelTo', 'withBasicAuth', 'withCookie',
        'withCookies', 'withCredentials', 'withDefer', 'withExceptionHandling', 'withHeader',
        'withHeaders', 'withMiddleware', 'withMix', 'withServerVariables', 'withSession', 'withToken',
        'withUnencryptedCookie', 'withUnencryptedCookies', 'withVite', 'withoutDefer',
        'withoutExceptionHandling', 'withoutMiddleware', 'withoutMix', 'withoutMockingConsoleOutput',
        'withoutToken', 'withoutVite',
    ];

    public function __construct(private ProjectLayout $layout) {}

    public function getNodeType(): string
    {
        return MethodCall::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        if (! $this->layout->isInTests($scope->getFile())) {
            return [];
        }

        // A Pest test closure sits at the top of the file, so it has no enclosing function or method.
        if (! $scope->isInAnonymousFunction() || $scope->getFunction() !== null) {
            return [];
        }

        if (! $node->var instanceof Variable || $node->var->name !== 'this' || ! $node->name instanceof Identifier) {
            return [];
        }

        $function = $this->pestFunction($node->name->toString());

        if ($function === null) {
            return [];
        }

        return [
            RuleErrorBuilder::message(sprintf(
                'Call the Pest function %1$s() instead of $this->%1$s(). Import it with: use function Pest\Laravel\%1$s;',
                $function,
            ))
                ->identifier('lintroller.pestFunctionsOverThis')
                ->tip('Read more: https://lintroller.ai/rules/pest-functions-over-this')
                ->build(),
        ];
    }

    private function pestFunction(string $method): ?string
    {
        foreach (self::PEST_FUNCTIONS as $function) {
            if (strcasecmp($function, $method) === 0) {
                return $function;
            }
        }

        return null;
    }
}
