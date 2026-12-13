<?php

namespace LintRoller\Rules\ConstrainedForeignIds;

use Illuminate\Database\Schema\Blueprint;
use LintRoller\Helpers\ProjectLayout;
use PhpParser\Node;
use PhpParser\Node\Expr\MethodCall;
use PhpParser\Node\Expr\NullsafeMethodCall;
use PhpParser\Node\Expr\Variable;
use PhpParser\Node\Identifier;
use PhpParser\NodeFinder;
use PHPStan\Analyser\Scope;
use PHPStan\Node\InClosureNode;
use PHPStan\Rules\IdentifierRuleError;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleErrorBuilder;
use PHPStan\Type\ObjectType;
use PHPStan\Type\Type;

/**
 * The rule reads a whole migration closure at once, because it must see the
 * fluent chain after a column call and the foreign() calls next to it.
 *
 * @implements Rule<InClosureNode>
 */
final class ConstrainedForeignIdsRule implements Rule
{
    private const FOREIGN_COLUMNS = ['foreignid', 'foreignidfor', 'foreignuuid', 'foreignulid', 'foreignuuidfor', 'foreignulidfor'];

    private const KEY_COLUMNS = ['unsignedbiginteger', 'biginteger', 'integer', 'unsignedinteger', 'uuid', 'ulid'];

    public function __construct(private ProjectLayout $layout) {}

    public function getNodeType(): string
    {
        return InClosureNode::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        if (! $this->layout->isInMigrations($scope->getFile())) {
            return [];
        }

        $calls = (new NodeFinder)->find(
            $node->getOriginalNode()->stmts,
            fn (Node $found) => $found instanceof MethodCall || $found instanceof NullsafeMethodCall,
        );

        $parents = [];
        $foreignColumns = [];

        foreach ($calls as $call) {
            $parents[spl_object_id($call->var)] = $call;

            if ($call->name instanceof Identifier && $call->name->toLowerString() === 'foreign') {
                $arg = $call->getArgs()[0]->value ?? null;

                if ($arg !== null) {
                    array_push($foreignColumns, ...$this->columnNames($scope->getType($arg)));
                }
            }
        }

        $errors = [];

        foreach ($calls as $call) {
            if (! $call instanceof MethodCall || ! $call->name instanceof Identifier || ! $this->isBlueprint($call->var, $scope)) {
                continue;
            }

            $method = $call->name->toLowerString();
            $name = $call->name->toString();

            if (in_array($method, self::FOREIGN_COLUMNS, true)) {
                if (! $this->chainHasConstraint($call, $parents)) {
                    $errors[] = $this->error(
                        "This {$name}() column has no foreign key constraint. Chain constrained() on it.",
                        $call,
                    );
                }

                continue;
            }

            if (! in_array($method, self::KEY_COLUMNS, true)) {
                continue;
            }

            $arg = $call->getArgs()[0] ?? null;
            $column = $arg === null ? [] : $this->columnNames($scope->getType($arg->value));

            if (count($column) !== 1 || ! str_ends_with($column[0], '_id') || in_array($column[0], $foreignColumns, true)) {
                continue;
            }

            $errors[] = $this->error(
                "The {$name}() column {$column[0]} has no foreign key constraint. "
                ."Use foreignId()->constrained() or add \$table->foreign('{$column[0]}').",
                $call,
            );
        }

        return $errors;
    }

    private function isBlueprint(Node\Expr $expr, Scope $scope): bool
    {
        return $expr instanceof Variable
            && (new ObjectType(Blueprint::class))->isSuperTypeOf($scope->getType($expr))->yes();
    }

    private function error(string $message, MethodCall $call): IdentifierRuleError
    {
        return RuleErrorBuilder::message($message)
            ->identifier('lintroller.constrainedForeignIds')
            ->tip('Read more: https://lintroller.ai/rules/constrained-foreign-ids')
            ->line($call->getStartLine())
            ->build();
    }

    /** @param array<int, Node\Expr> $parents The call that uses each expression as its receiver. */
    private function chainHasConstraint(MethodCall $call, array $parents): bool
    {
        $current = $call;

        while (isset($parents[spl_object_id($current)])) {
            $current = $parents[spl_object_id($current)];

            if ($current->name instanceof Identifier && in_array($current->name->toLowerString(), ['constrained', 'references'], true)) {
                return true;
            }
        }

        return false;
    }

    /** @return list<string> */
    private function columnNames(Type $type): array
    {
        $names = array_map(fn ($string) => $string->getValue(), $type->getConstantStrings());

        foreach ($type->getConstantArrays() as $array) {
            foreach ($array->getValueTypes() as $value) {
                array_push($names, ...$this->columnNames($value));
            }
        }

        return $names;
    }
}
