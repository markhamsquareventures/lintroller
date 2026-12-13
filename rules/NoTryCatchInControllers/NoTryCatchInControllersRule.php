<?php

namespace LintRoller\Rules\NoTryCatchInControllers;

use LintRoller\Helpers\ProjectLayout;
use PhpParser\Node;
use PhpParser\Node\Stmt\TryCatch;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleErrorBuilder;

/** @implements Rule<TryCatch> */
final class NoTryCatchInControllersRule implements Rule
{
    public function __construct(private ProjectLayout $layout) {}

    public function getNodeType(): string
    {
        return TryCatch::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        // A try block with only a finally clause has no catches and is allowed.
        if ($node->catches === [] || ! $this->layout->isIn('controllers', $scope->getFile())) {
            return [];
        }

        return [
            RuleErrorBuilder::message(
                'Do not catch an exception in a controller. Throw a framework exception and let the exception handler render it.',
            )
                ->identifier('lintroller.noTryCatchInControllers')
                ->tip('Read more: https://lintroller.ai/rules/no-try-catch-in-controllers')
                ->build(),
        ];
    }
}
