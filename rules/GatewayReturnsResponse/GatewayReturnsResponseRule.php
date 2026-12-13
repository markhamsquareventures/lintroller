<?php

namespace LintRoller\Rules\GatewayReturnsResponse;

use Illuminate\Http\Client\Response;
use LintRoller\Helpers\ProjectLayout;
use PhpParser\Node;
use PhpParser\Node\Name;
use PhpParser\Node\Stmt\ClassMethod;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleErrorBuilder;

/** @implements Rule<ClassMethod> */
final class GatewayReturnsResponseRule implements Rule
{
    public function __construct(private ProjectLayout $layout) {}

    public function getNodeType(): string
    {
        return ClassMethod::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        $class = $scope->getClassReflection();

        if (
            ! $this->layout->isIn('gateways', $scope->getFile())
            || $class === null
            || ! $class->isClass()
            || ! $node->isPublic()
            || str_starts_with($node->name->toString(), '__')
            || ($node->returnType instanceof Name && $scope->resolveName($node->returnType) === Response::class)
        ) {
            return [];
        }

        return [
            RuleErrorBuilder::message(sprintf(
                'Gateway method %s::%s() must return %s. Return the raw response and let the caller handle it.',
                $class->getNativeReflection()->getShortName(),
                $node->name->toString(),
                Response::class,
            ))
                ->identifier('lintroller.gatewayReturnsResponse')
                ->tip('Read more: https://lintroller.ai/rules/gateway-returns-response')
                ->build(),
        ];
    }
}
