<?php

namespace LintRoller\Rules\ModelsStayQuiet;

use LintRoller\Helpers\ProjectLayout;
use PhpParser\Node;
use PhpParser\Node\Expr\CallLike;
use PhpParser\Node\Expr\FuncCall;
use PhpParser\Node\Expr\MethodCall;
use PhpParser\Node\Expr\New_;
use PhpParser\Node\Expr\StaticCall;
use PhpParser\Node\Identifier;
use PhpParser\Node\Name;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleErrorBuilder;
use PHPStan\Type\ObjectType;
use PHPStan\Type\Type;

/** @implements Rule<CallLike> */
final class ModelsStayQuietRule implements Rule
{
    private const HELPERS = ['dispatch', 'dispatch_sync', 'event', 'broadcast'];

    private const STATIC_DISPATCHES = ['dispatch', 'dispatchsync', 'dispatchif', 'dispatchunless'];

    private const NOTIFIES = ['notify', 'notifynow'];

    private const FACADES = ['notification', 'event', 'bus', 'queue'];

    public function __construct(private ProjectLayout $layout) {}

    public function getNodeType(): string
    {
        return CallLike::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        if (! $this->layout->isInModels($scope->getFile())) {
            return [];
        }

        $call = $this->sideEffect($node, $scope);

        if ($call !== null) {
            return [$this->error("Do not call {$call} in a model. Change state and return. Let the caller run side effects after the write.")];
        }

        $action = $this->action($node, $scope);

        if ($action !== null) {
            return [$this->error("Do not use the action {$action} in a model. Call the model method from the action instead.")];
        }

        return [];
    }

    /** The name of a job, event or notification call, or null. */
    private function sideEffect(Node $node, Scope $scope): ?string
    {
        if ($node instanceof FuncCall && $node->name instanceof Name) {
            $name = $node->name->getLast();

            return in_array(strtolower($name), self::HELPERS, true) ? "{$name}()" : null;
        }

        if (! $node instanceof MethodCall && ! $node instanceof StaticCall) {
            return null;
        }

        if (! $node->name instanceof Identifier) {
            return null;
        }

        $method = $node->name->toString();
        $lower = strtolower($method);

        // PHPStan also sends a `?->` call to rules as a MethodCall, so MethodCall covers both forms.
        if ($node instanceof MethodCall) {
            return in_array($lower, self::NOTIFIES, true) ? "{$method}()" : null;
        }

        if ($node->class instanceof Name && $this->isFacade($scope->resolveName($node->class))) {
            return $node->class->getLast()."::{$method}()";
        }

        return in_array($lower, self::STATIC_DISPATCHES, true) ? "{$method}()" : null;
    }

    /** The Laravel facade, or its global alias, so an app class with the same short name does not match. */
    private function isFacade(string $class): bool
    {
        $short = strtolower(str_starts_with($class, 'Illuminate\\Support\\Facades\\') ? substr($class, 27) : $class);

        return in_array($short, self::FACADES, true);
    }

    /** The class name of an action that the node uses, or null. */
    private function action(Node $node, Scope $scope): ?string
    {
        $type = match (true) {
            $node instanceof MethodCall => $scope->getType($node->var),
            $node instanceof New_ && $node->class instanceof Name,
            $node instanceof StaticCall && $node->class instanceof Name => new ObjectType($scope->resolveName($node->class)),
            default => null,
        };

        if ($type === null) {
            return null;
        }

        foreach ($type->getObjectClassReflections() as $reflection) {
            $file = $reflection->getFileName();

            if ($file !== null && $this->layout->isIn('actions', $file)) {
                return $reflection->getName();
            }
        }

        return null;
    }

    private function error(string $message): \PHPStan\Rules\IdentifierRuleError
    {
        return RuleErrorBuilder::message($message)
            ->identifier('lintroller.modelsStayQuiet')
            ->tip('Read more: https://lintroller.ai/rules/models-stay-quiet')
            ->build();
    }
}
