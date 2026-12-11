<?php

namespace LintRoller\Helpers;

use Inertia\Inertia;
use Inertia\ResponseFactory;
use PhpParser\Node\Arg;
use PhpParser\Node\Expr;
use PhpParser\Node\Expr\CallLike;
use PhpParser\Node\Expr\FuncCall;
use PhpParser\Node\Expr\MethodCall;
use PhpParser\Node\Expr\StaticCall;
use PhpParser\Node\Identifier;
use PhpParser\Node\Name;
use PHPStan\Analyser\Scope;
use PHPStan\Type\ObjectType;

/**
 * Finds Inertia page renders: Inertia::render(), the inertia() helper, and render() on a ResponseFactory.
 */
final class InertiaRender
{
    public static function isRender(CallLike $node, Scope $scope): bool
    {
        if ($node instanceof FuncCall) {
            return $node->name instanceof Name && $node->name->toLowerString() === 'inertia';
        }

        if (! isset($node->name) || ! $node->name instanceof Identifier || $node->name->toLowerString() !== 'render') {
            return false;
        }

        if ($node instanceof StaticCall) {
            return $node->class instanceof Name && $scope->resolveName($node->class) === Inertia::class;
        }

        return $node instanceof MethodCall
            && (new ObjectType(ResponseFactory::class))->isSuperTypeOf($scope->getType($node->var))->yes();
    }

    /** The props argument of a page render, or null when the call passes no props. */
    public static function props(CallLike $node): ?Expr
    {
        foreach ($node->getArgs() as $position => $arg) {
            if ($arg->unpack) {
                return null;
            }

            if ($arg->name?->toString() === 'props' || ($arg->name === null && $position === 1)) {
                return $arg->value;
            }
        }

        return null;
    }
}
