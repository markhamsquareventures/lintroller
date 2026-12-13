<?php

namespace LintRoller\Rules\NoServiceClasses;

use LintRoller\Helpers\ProjectLayout;
use PhpParser\Node;
use PhpParser\Node\Stmt\Class_;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleErrorBuilder;

/** @implements Rule<Class_> */
final class NoServiceClassesRule implements Rule
{
    public function __construct(private ProjectLayout $layout) {}

    public function getNodeType(): string
    {
        return Class_::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        if ($node->name === null || ! $this->layout->isInApp($scope->getFile())) {
            return [];
        }

        $class = $node->name->toString();

        if (! str_ends_with($class, 'Service') || str_starts_with($class, 'AnonymousClass')) {
            return [];
        }

        return [
            RuleErrorBuilder::message("Do not make the service class {$class}. Use an action with one handle() method, or a Gateway class for a third-party API.")
                ->line($node->getStartLine())
                ->identifier('lintroller.noServiceClasses')
                ->tip('Read more: https://lintroller.ai/rules/no-service-classes')
                ->build(),
        ];
    }
}
