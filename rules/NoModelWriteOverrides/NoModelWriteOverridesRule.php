<?php

namespace LintRoller\Rules\NoModelWriteOverrides;

use LintRoller\Helpers\Eloquent;
use PhpParser\Node;
use PhpParser\Node\Stmt\ClassMethod;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleErrorBuilder;
use PHPStan\Type\ObjectType;

/** @implements Rule<ClassMethod> */
final class NoModelWriteOverridesRule implements Rule
{
    private const WRITES = [
        'save', 'update', 'delete', 'fill', 'forcefill', 'push', 'touch', 'increment', 'decrement',
        'forcedelete', 'restore', 'savequietly', 'updatequietly', 'deletequietly', 'forcefillquietly',
        'pushquietly', 'touchquietly', 'incrementquietly', 'decrementquietly', 'forcedeletequietly',
        'restorequietly', 'saveorfail', 'updateorfail', 'deleteorfail',
    ];

    public function getNodeType(): string
    {
        return ClassMethod::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        if (! in_array($node->name->toLowerString(), self::WRITES, true)) {
            return [];
        }

        $class = $scope->getClassReflection();

        if ($class === null || ! Eloquent::isModel(new ObjectType($class->getName()))) {
            return [];
        }

        return [
            RuleErrorBuilder::message(sprintf(
                'Do not override %s() in a model. Add a named state-change method that checks its rule and then writes.',
                $node->name->toString(),
            ))
                ->identifier('lintroller.noModelWriteOverrides')
                ->tip('Read more: https://lintroller.ai/rules/no-model-write-overrides')
                ->build(),
        ];
    }
}
