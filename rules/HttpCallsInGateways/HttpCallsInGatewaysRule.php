<?php

namespace LintRoller\Rules\HttpCallsInGateways;

use GuzzleHttp\Client;
use GuzzleHttp\ClientInterface;
use Illuminate\Http\Client\Factory;
use Illuminate\Http\Client\PendingRequest;
use Illuminate\Support\Facades\Http;
use LintRoller\Helpers\ProjectLayout;
use PhpParser\Node;
use PhpParser\Node\Expr\CallLike;
use PhpParser\Node\Expr\MethodCall;
use PhpParser\Node\Expr\New_;
use PhpParser\Node\Expr\StaticCall;
use PhpParser\Node\Identifier;
use PhpParser\Node\Name;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleErrorBuilder;
use PHPStan\Type\ObjectType;
use PHPStan\Type\TypeCombinator;

/** @implements Rule<CallLike> */
final class HttpCallsInGatewaysRule implements Rule
{
    private const CLIENT_TYPES = [PendingRequest::class, Factory::class, ClientInterface::class];

    public function __construct(private ProjectLayout $layout) {}

    public function getNodeType(): string
    {
        return CallLike::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        $file = $scope->getFile();

        if (! $this->layout->isInApp($file) || $this->layout->isIn('gateways', $file)) {
            return [];
        }

        $message = $this->message($node, $scope);

        if ($message === null) {
            return [];
        }

        return [
            RuleErrorBuilder::message($message.' Move the HTTP call into a gateway class.')
                ->identifier('lintroller.httpCallsInGateways')
                ->tip('Read more: https://lintroller.ai/rules/http-calls-in-gateways')
                ->build(),
        ];
    }

    private function message(Node $node, Scope $scope): ?string
    {
        $path = $this->layout->path('gateways');

        // PHPStan also sends a `?->` call to rules as a MethodCall, so MethodCall covers both forms.
        if ($node instanceof StaticCall) {
            return $this->isHttpFacade($node->class, $scope) && $node->name instanceof Identifier
                ? "Do not call Http::{$node->name->toString()}() outside {$path}."
                : null;
        }

        if ($node instanceof New_) {
            return $node->class instanceof Name && $scope->resolveName($node->class) === Client::class
                ? "Do not create a Guzzle client outside {$path}."
                : null;
        }

        if (! $node instanceof MethodCall || ! $node->name instanceof Identifier) {
            return null;
        }

        // A chain such as Http::withToken()->get() is reported once, on the facade call.
        if ($this->startsWithHttpFacade($node->var, $scope)) {
            return null;
        }

        $type = TypeCombinator::removeNull($scope->getType($node->var));

        foreach (self::CLIENT_TYPES as $class) {
            if ((new ObjectType($class))->isSuperTypeOf($type)->yes()) {
                return "Do not call {$node->name->toString()}() on an HTTP client outside {$path}.";
            }
        }

        return null;
    }

    private function isHttpFacade(Node $class, Scope $scope): bool
    {
        return $class instanceof Name && in_array($scope->resolveName($class), [Http::class, 'Http'], true);
    }

    private function startsWithHttpFacade(Node $expr, Scope $scope): bool
    {
        while ($expr instanceof MethodCall) {
            $expr = $expr->var;
        }

        return $expr instanceof StaticCall && $this->isHttpFacade($expr->class, $scope);
    }
}
