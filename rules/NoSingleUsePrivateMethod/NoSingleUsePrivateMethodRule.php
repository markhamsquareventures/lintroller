<?php

namespace LintRoller\Rules\NoSingleUsePrivateMethod;

use PhpParser\Modifiers;
use PhpParser\Node;
use PhpParser\Node\Arg;
use PhpParser\Node\Expr\Array_;
use PhpParser\Node\Expr\ClassConstFetch;
use PhpParser\Node\Expr\MethodCall;
use PhpParser\Node\Expr\StaticCall;
use PhpParser\Node\Expr\Variable;
use PhpParser\Node\Identifier;
use PhpParser\Node\Name;
use PhpParser\Node\Scalar\String_;
use PhpParser\Node\Stmt;
use PhpParser\NodeFinder;
use PHPStan\Analyser\Scope;
use PHPStan\Node\ClassMethodsNode;
use PHPStan\Reflection\ClassReflection;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleErrorBuilder;

/** @implements Rule<ClassMethodsNode> */
final class NoSingleUsePrivateMethodRule implements Rule
{
    public function getNodeType(): string
    {
        return ClassMethodsNode::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        if (! $node->getClass() instanceof Stmt\Class_ && ! $node->getClass() instanceof Stmt\Enum_) {
            return [];
        }

        $class = $node->getClassReflection();

        /** @var array<string, Stmt\ClassMethod> $candidates */
        $candidates = [];

        foreach ($node->getMethods() as $method) {
            $methodNode = $method->getNode();

            if ($method->isDeclaredInTrait() || ! ($methodNode->flags & Modifiers::PRIVATE) || str_starts_with($methodNode->name->name, '__')) {
                continue;
            }

            $candidates[$methodNode->name->toLowerString()] = $methodNode;
        }

        if ($candidates === []) {
            return [];
        }

        $references = $this->countReferences($node, $class, array_keys($candidates));

        if ($references === null) {
            return [];
        }

        $errors = [];

        foreach ($candidates as $lowerName => $methodNode) {
            if (($references[$lowerName]['count'] ?? 0) !== 1 || ($references[$lowerName]['recursive'] ?? false)) {
                continue;
            }

            $errors[] = RuleErrorBuilder::message(sprintf(
                'Private method %s() has one caller. Inline it at the call site, and extract a method when a second caller appears.',
                $methodNode->name->name,
            ))
                ->line($methodNode->name->getStartLine())
                ->identifier('lintroller.noSingleUsePrivateMethod')
                ->tip('Read more: https://lintroller.ai/rules/no-single-use-private-method')
                ->build();
        }

        return $errors;
    }

    /**
     * @param  list<string>  $names
     * @return array<string, array{count: int, recursive: bool}>|null null when a dynamic call can reach any method
     */
    private function countReferences(ClassMethodsNode $node, ClassReflection $class, array $names): ?array
    {
        $references = [];

        $add = function (string $name, ?string $inMethod) use (&$references, $names): void {
            $name = strtolower($name);

            if (! in_array($name, $names, true)) {
                return;
            }

            $references[$name] ??= ['count' => 0, 'recursive' => false];

            if ($inMethod !== null && strtolower($inMethod) === $name) {
                $references[$name]['recursive'] = true;

                return;
            }

            $references[$name]['count']++;
        };

        foreach ($node->getMethodCalls() as $methodCall) {
            $call = $methodCall->getNode();
            $callScope = $methodCall->getScope();
            $inMethod = $callScope->getFunction()?->getName();

            if ($call instanceof Array_) {
                $name = $this->arrayCallableName($call, $class, $callScope);
                if ($name !== null) {
                    $add($name, $inMethod);
                }

                continue;
            }

            if (! $call instanceof MethodCall && ! $call instanceof StaticCall) {
                continue;
            }

            if (! $this->targetsClass($call, $class, $callScope)) {
                continue;
            }

            if (! $call->name instanceof Identifier) {
                return null;
            }

            $add($call->name->name, $inMethod);
        }

        // A string such as 'self::name' passed to a function like call_user_func().
        foreach ((new NodeFinder)->findInstanceOf($node->getClass()->stmts, Arg::class) as $arg) {
            if (! $arg->value instanceof String_) {
                continue;
            }

            $name = preg_replace('/^(self|static)::/i', '', $arg->value->value);
            $add((string) $name, $this->enclosingMethod($node->getClass(), $arg));
        }

        return $references;
    }

    private function targetsClass(MethodCall|StaticCall $call, ClassReflection $class, Scope $scope): bool
    {
        if ($call instanceof MethodCall) {
            return in_array($class->getName(), $scope->getType($call->var)->getObjectClassNames(), true);
        }

        return $call->class instanceof Name && $this->namesClass($call->class, $class, $scope);
    }

    private function namesClass(Name $name, ClassReflection $class, Scope $scope): bool
    {
        return in_array($name->toLowerString(), ['self', 'static'], true)
            || $scope->resolveName($name) === $class->getName();
    }

    private function arrayCallableName(Array_ $array, ClassReflection $class, Scope $scope): ?string
    {
        if (count($array->items) !== 2 || ! $array->items[1]?->value instanceof String_) {
            return null;
        }

        $target = $array->items[0]?->value;
        $targetsClass = ($target instanceof Variable && $target->name === 'this')
            || ($target instanceof ClassConstFetch
                && $target->name instanceof Identifier
                && $target->name->toLowerString() === 'class'
                && $target->class instanceof Name
                && $this->namesClass($target->class, $class, $scope));

        return $targetsClass ? $array->items[1]->value->value : null;
    }

    private function enclosingMethod(Stmt\ClassLike $class, Arg $arg): ?string
    {
        foreach ($class->getMethods() as $method) {
            if ($arg->getStartFilePos() >= $method->getStartFilePos() && $arg->getEndFilePos() <= $method->getEndFilePos()) {
                return $method->name->name;
            }
        }

        return null;
    }
}
