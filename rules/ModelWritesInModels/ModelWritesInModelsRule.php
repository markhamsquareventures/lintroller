<?php

namespace LintRoller\Rules\ModelWritesInModels;

use LintRoller\Helpers\Eloquent;
use LintRoller\Helpers\ProjectLayout;
use PhpParser\Node;
use PhpParser\Node\Expr\CallLike;
use PhpParser\Node\Expr\MethodCall;
use PhpParser\Node\Expr\StaticCall;
use PhpParser\Node\Identifier;
use PhpParser\Node\Name;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleErrorBuilder;
use PHPStan\Type\ObjectType;

/** @implements Rule<CallLike> */
final class ModelWritesInModelsRule implements Rule
{
    private const MODEL_WRITES = [
        'update', 'save', 'delete', 'fill', 'increment', 'decrement', 'touch',
        'forcedelete', 'forcefill', 'updatequietly', 'savequietly', 'deletequietly',
        'incrementquietly', 'decrementquietly', 'touchquietly', 'forcedeletequietly',
        'restore', 'restorequietly', 'push', 'pushquietly', 'updateorcreate',
    ];

    private const QUERY_WRITES = ['update', 'delete', 'increment', 'decrement', 'upsert', 'updateorcreate'];

    public function __construct(private ProjectLayout $layout) {}

    public function getNodeType(): string
    {
        return CallLike::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        $file = $scope->getFile();

        if (! $this->layout->isInApp($file) || $this->layout->isInModels($file)) {
            return [];
        }

        // PHPStan also sends a `?->` call to rules as a MethodCall, so MethodCall covers both forms.
        if (! $node instanceof MethodCall && ! $node instanceof StaticCall) {
            return [];
        }

        if (! $node->name instanceof Identifier || ! $this->isWrite($node, $node->name->toLowerString(), $scope)) {
            return [];
        }

        return [
            RuleErrorBuilder::message(sprintf(
                'Do not call %s() on a model outside %s. Add a named state-change method to the model.',
                $node->name->toString(),
                $this->layout->modelsPath(),
            ))
                ->identifier('lintroller.modelWritesInModels')
                ->tip('Read more: https://lintroller.ai/rules/model-writes-in-models')
                ->build(),
        ];
    }

    private function isWrite(MethodCall|StaticCall $node, string $method, Scope $scope): bool
    {
        if ($node instanceof StaticCall) {
            // A static call on a model class, such as User::upsert(), goes to a new query.
            return $node->class instanceof Name
                && in_array($method, self::QUERY_WRITES, true)
                && Eloquent::isModel(new ObjectType($scope->resolveName($node->class)));
        }

        $type = $scope->getType($node->var);

        return (in_array($method, self::MODEL_WRITES, true) && Eloquent::isModel($type))
            || (in_array($method, self::QUERY_WRITES, true) && Eloquent::isQuery($type));
    }
}
