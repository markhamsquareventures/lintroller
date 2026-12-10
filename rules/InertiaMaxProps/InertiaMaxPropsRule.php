<?php

namespace LintRoller\Rules\InertiaMaxProps;

use LintRoller\Helpers\InertiaRender;
use PhpParser\Node;
use PhpParser\Node\Expr\CallLike;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleErrorBuilder;

/** @implements Rule<CallLike> */
final class InertiaMaxPropsRule implements Rule
{
    public function __construct(private int $maxProps = 5) {}

    public function getNodeType(): string
    {
        return CallLike::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        if (! InertiaRender::isRender($node, $scope)) {
            return [];
        }

        $props = InertiaRender::props($node);

        if ($props === null) {
            return [];
        }

        // Props with keys that PHPStan cannot know give no constant arrays, so the rule does not report them.
        $counts = array_map(
            fn ($array) => count($array->getKeyTypes()),
            $scope->getType($props)->getConstantArrays(),
        );
        $count = max([0, ...$counts]);

        if ($count <= $this->maxProps) {
            return [];
        }

        return [
            RuleErrorBuilder::message(sprintf(
                'This page render sends %d props. The limit is %d. Pass a resource or the whole object instead.',
                $count,
                $this->maxProps,
            ))
                ->identifier('lintroller.inertiaMaxProps')
                ->tip('Read more: https://lintroller.ai/rules/inertia-max-props')
                ->build(),
        ];
    }
}
