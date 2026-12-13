<?php

namespace LintRoller\Rules\NoTraitsInControllers;

use LintRoller\Helpers\ProjectLayout;
use PhpParser\Node;
use PhpParser\Node\Stmt\TraitUse;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleErrorBuilder;

/** @implements Rule<TraitUse> */
final class NoTraitsInControllersRule implements Rule
{
    public function __construct(private ProjectLayout $layout) {}

    public function getNodeType(): string
    {
        return TraitUse::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        if (! $this->layout->isIn('controllers', $scope->getFile()) || ! $scope->getClassReflection()?->isClass()) {
            return [];
        }

        $errors = [];

        foreach ($node->traits as $trait) {
            $name = $scope->resolveName($trait);

            // Older Laravel base controllers use the framework's own traits.
            if (str_starts_with($name, 'Illuminate\\')) {
                continue;
            }

            $errors[] = RuleErrorBuilder::message(sprintf(
                'Do not use the trait %s in a controller. Move the shared code to an action or a base controller.',
                $name,
            ))
                ->line($trait->getStartLine())
                ->identifier('lintroller.noTraitsInControllers')
                ->tip('Read more: https://lintroller.ai/rules/no-traits-in-controllers')
                ->build();
        }

        return $errors;
    }
}
