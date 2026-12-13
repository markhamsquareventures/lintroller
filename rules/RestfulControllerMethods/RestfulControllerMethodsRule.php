<?php

namespace LintRoller\Rules\RestfulControllerMethods;

use LintRoller\Helpers\ProjectLayout;
use PhpParser\Node;
use PhpParser\Node\Stmt\ClassMethod;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleErrorBuilder;

/** @implements Rule<ClassMethod> */
final class RestfulControllerMethodsRule implements Rule
{
    private const ALLOWED = ['index', 'create', 'store', 'show', 'edit', 'update', 'destroy', '__invoke'];

    public function __construct(private ProjectLayout $layout) {}

    public function getNodeType(): string
    {
        return ClassMethod::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        $name = $node->name->toString();

        if (! $this->layout->isIn('controllers', $scope->getFile()) || ! $scope->getClassReflection()?->isClass()) {
            return [];
        }

        // Magic methods start with two underscores, and only __invoke is a controller action.
        if (! $node->isPublic() || in_array($name, self::ALLOWED, true) || str_starts_with($name, '__')) {
            return [];
        }

        return [
            RuleErrorBuilder::message(sprintf(
                'Public method %s() is not a resource method. Make a new controller for this verb.',
                $name,
            ))
                ->identifier('lintroller.restfulControllerMethods')
                ->tip('Read more: https://lintroller.ai/rules/restful-controller-methods')
                ->build(),
        ];
    }
}
