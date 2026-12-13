<?php

namespace LintRoller\Rules\NoQueryInLoop;

use Illuminate\Support\Enumerable;
use LintRoller\Helpers\Eloquent;
use LintRoller\Helpers\ProjectLayout;
use PhpParser\Node;
use PhpParser\Node\Expr\ArrowFunction;
use PhpParser\Node\Expr\Closure;
use PhpParser\Node\Expr\MethodCall;
use PhpParser\Node\Expr\NullsafeMethodCall;
use PhpParser\Node\Expr\StaticCall;
use PhpParser\Node\Identifier;
use PhpParser\Node\Name;
use PhpParser\Node\Stmt;
use PHPStan\Analyser\Scope;
use PHPStan\Node\FileNode;
use PHPStan\Node\InTraitNode;
use PHPStan\Reflection\MethodReflection;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleErrorBuilder;
use PHPStan\Type\ObjectType;

/**
 * A rule gets an expression with its own scope but without its parent nodes,
 * so the FileNode pass first marks each call with its loop context.
 *
 * @implements Rule<Node>
 */
final class NoQueryInLoopRule implements Rule
{
    private const TERMINALS = [
        'get', 'first', 'firstorfail', 'firstwhere', 'find', 'findorfail', 'findmany', 'sole',
        'value', 'pluck', 'count', 'exists', 'doesntexist', 'sum', 'avg', 'min', 'max',
        'paginate', 'simplepaginate', 'cursor', 'chunk', 'lazy',
    ];

    /** Enumerable methods that call their closure once, not once for each item. */
    private const RUNS_ONCE = [
        'pipe', 'pipeinto', 'pipethrough', 'tap', 'when', 'unless', 'whenempty', 'whennotempty',
        'unlessempty', 'unlessnotempty', 'get', 'getorput', 'pull',
    ];

    private const IN_LOOP = 'lintroller.noQueryInLoop.inLoop';

    private const CLOSURE_OWNERS = 'lintroller.noQueryInLoop.closureOwners';

    private const OWNER = 'lintroller.noQueryInLoop.owner';

    public function __construct(private ProjectLayout $layout) {}

    public function getNodeType(): string
    {
        return Node::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        if (! $this->layout->isInApp($scope->getFile())) {
            return [];
        }

        // PHPStan walks a trait body again for each class that uses the trait, from a tree the FileNode pass may not have marked.
        if ($node instanceof FileNode || $node instanceof InTraitNode) {
            $this->mark($node instanceof FileNode ? $node->getNodes() : $node->getOriginalNode(), false, []);

            return [];
        }

        // PHPStan also sends a `?->` call to rules as a MethodCall, so MethodCall covers both forms.
        if (! $node instanceof MethodCall && ! $node instanceof StaticCall) {
            return [];
        }

        if (! $node->name instanceof Identifier || ! in_array($node->name->toLowerString(), self::TERMINALS, true)) {
            return [];
        }

        if (! $this->isQuery($node, $scope) || ! $this->runsPerPass($node, $scope)) {
            return [];
        }

        return [
            RuleErrorBuilder::message(sprintf(
                'Do not run %s() inside a loop. Load the data once before the loop with with(), load() or one whereIn query.',
                $node->name->toString(),
            ))
                ->identifier('lintroller.noQueryInLoop')
                ->tip('Read more: https://lintroller.ai/rules/no-query-in-loop')
                ->build(),
        ];
    }

    /**
     * @param  Node|array<mixed>|mixed  $node
     * @param  list<string>  $owners  the method names that take each enclosing closure as an argument
     */
    private function mark(mixed $node, bool $inLoop, array $owners): void
    {
        if (is_array($node)) {
            foreach ($node as $child) {
                $this->mark($child, $inLoop, $owners);
            }

            return;
        }

        if (! $node instanceof Node) {
            return;
        }

        if ($node instanceof Stmt\ClassLike || $node instanceof Stmt\Function_ || $node instanceof Stmt\ClassMethod) {
            $inLoop = false;
            $owners = [];
        } elseif ($node instanceof Closure || $node instanceof ArrowFunction) {
            $inLoop = false;
            $owner = $node->getAttribute(self::OWNER);
            if (is_string($owner)) {
                $owners[] = $owner;
            }
        }

        if ($node instanceof MethodCall || $node instanceof NullsafeMethodCall || $node instanceof StaticCall) {
            $node->setAttribute(self::IN_LOOP, $inLoop);
            $node->setAttribute(self::CLOSURE_OWNERS, $owners);

            if (! $node instanceof StaticCall && $node->name instanceof Identifier && ! $node->isFirstClassCallable()) {
                foreach ($node->getArgs() as $arg) {
                    if ($arg->value instanceof Closure || $arg->value instanceof ArrowFunction) {
                        $arg->value->setAttribute(self::OWNER, $node->name->toLowerString());
                    }
                }
            }
        }

        // The expression a foreach loops over and the init part of a for loop run once.
        $perPassParts = match (true) {
            $node instanceof Stmt\Foreach_ => ['keyVar', 'valueVar', 'stmts'],
            $node instanceof Stmt\For_ => ['cond', 'loop', 'stmts'],
            $node instanceof Stmt\While_, $node instanceof Stmt\Do_ => ['cond', 'stmts'],
            default => [],
        };

        foreach ($node->getSubNodeNames() as $name) {
            $this->mark($node->{$name}, $inLoop || in_array($name, $perPassParts, true), $owners);
        }
    }

    private function isQuery(MethodCall|StaticCall $node, Scope $scope): bool
    {
        if ($node instanceof StaticCall) {
            return $node->class instanceof Name
                && Eloquent::isModel(new ObjectType($scope->resolveName($node->class)));
        }

        return Eloquent::isQuery($scope->getType($node->var));
    }

    private function runsPerPass(MethodCall|StaticCall $node, Scope $scope): bool
    {
        if ($node->getAttribute(self::IN_LOOP) === true) {
            return true;
        }

        $owners = $node->getAttribute(self::CLOSURE_OWNERS, []);

        if (! is_array($owners) || $owners === []) {
            return false;
        }

        foreach ($scope->getFunctionCallStack() as $call) {
            if (! $call instanceof MethodReflection) {
                continue;
            }

            $method = strtolower($call->getName());
            $class = $call->getDeclaringClass();

            if (
                in_array($method, $owners, true)
                && ! in_array($method, self::RUNS_ONCE, true)
                && ($class->getName() === Enumerable::class || $class->implementsInterface(Enumerable::class))
            ) {
                return true;
            }
        }

        return false;
    }
}
