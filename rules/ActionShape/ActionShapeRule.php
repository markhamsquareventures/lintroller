<?php

namespace LintRoller\Rules\ActionShape;

use LintRoller\Helpers\ProjectLayout;
use PhpParser\Node;
use PhpParser\Node\Stmt\Class_;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleErrorBuilder;

/** @implements Rule<Class_> */
final class ActionShapeRule implements Rule
{
    public function __construct(
        private ProjectLayout $layout,
        private string $ignoredFolders = 'Fortify',
    ) {}

    public function getNodeType(): string
    {
        return Class_::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        $file = $scope->getFile();

        if ($node->name === null || str_starts_with($node->name->toString(), 'AnonymousClass') || ! $this->layout->isIn('actions', $file) || $this->isIgnored($file)) {
            return [];
        }

        $class = $node->name->toString();
        $errors = [];

        if (! $node->isFinal()) {
            $errors[] = $this->error("Make the action class {$class} final. Every action has the same shape.", $node->getStartLine());
        }

        if (! $node->isReadonly()) {
            $errors[] = $this->error("Make the action class {$class} readonly. Every action has the same shape.", $node->getStartLine());
        }

        $hasHandle = false;
        $extras = [];

        foreach ($node->getMethods() as $method) {
            if (! $method->isPublic()) {
                continue;
            }

            $name = $method->name->toString();

            if (strtolower($name) === 'handle') {
                $hasHandle = true;
            } elseif (strtolower($name) !== '__construct') {
                $extras[] = $this->error(
                    "Make {$name}() private or move it out of the action class {$class}. An action has one public method, handle().",
                    $method->getStartLine(),
                );
            }
        }

        if (! $hasHandle) {
            $errors[] = $this->error("Give the action class {$class} a public handle() method. Every action has the same shape.", $node->getStartLine());
        }

        return [...$errors, ...$extras];
    }

    private function isIgnored(string $file): bool
    {
        $marker = '/'.$this->layout->path('actions').'/';
        $relative = substr($file, strpos($file, $marker) + strlen($marker));
        $parts = explode('/', $relative);
        $ignored = preg_split('/\s+/', trim($this->ignoredFolders), -1, PREG_SPLIT_NO_EMPTY);

        return count($parts) > 1 && in_array($parts[0], $ignored, true);
    }

    private function error(string $message, int $line): \PHPStan\Rules\RuleError
    {
        return RuleErrorBuilder::message($message)
            ->line($line)
            ->identifier('lintroller.actionShape')
            ->tip('Read more: https://lintroller.ai/rules/action-shape')
            ->build();
    }
}
