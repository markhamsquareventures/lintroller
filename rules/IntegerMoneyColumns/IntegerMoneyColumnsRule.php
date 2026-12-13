<?php

namespace LintRoller\Rules\IntegerMoneyColumns;

use Illuminate\Database\Schema\Blueprint;
use LintRoller\Helpers\ProjectLayout;
use PhpParser\Node;
use PhpParser\Node\Expr\MethodCall;
use PhpParser\Node\Identifier;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleErrorBuilder;
use PHPStan\Type\ObjectType;

/** @implements Rule<MethodCall> */
final class IntegerMoneyColumnsRule implements Rule
{
    private const METHODS = ['float', 'double', 'decimal'];

    public function __construct(
        private ProjectLayout $layout,
        private string $moneyWords = 'price amount total subtotal cost fee balance tax discount salary wage revenue payment refund',
    ) {}

    public function getNodeType(): string
    {
        return MethodCall::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        if (! $this->layout->isInMigrations($scope->getFile()) || ! $node->name instanceof Identifier) {
            return [];
        }

        $method = $node->name->toLowerString();

        if (! in_array($method, self::METHODS, true)) {
            return [];
        }

        if (! (new ObjectType(Blueprint::class))->isSuperTypeOf($scope->getType($node->var))->yes()) {
            return [];
        }

        if (! $this->isMoneyColumn($node, $scope)) {
            return [];
        }

        return [
            RuleErrorBuilder::message(
                "Do not store a money value with {$method}(). Store an integer in the smallest whole unit, such as cents.",
            )
                ->identifier('lintroller.integerMoneyColumns')
                ->tip('Read more: https://lintroller.ai/rules/integer-money-columns')
                ->build(),
        ];
    }

    /** True when a word of the column name, split on underscores, is a money word. A name that PHPStan cannot resolve is not reported. */
    private function isMoneyColumn(MethodCall $node, Scope $scope): bool
    {
        $name = $node->getArgs()[0] ?? null;

        if ($name === null) {
            return false;
        }

        $words = preg_split('/\s+/', strtolower(trim($this->moneyWords))) ?: [];

        foreach ($scope->getType($name->value)->getConstantStrings() as $column) {
            if (array_intersect(explode('_', strtolower($column->getValue())), $words) !== []) {
                return true;
            }
        }

        return false;
    }
}
