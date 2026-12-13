<?php

namespace LintRoller\Rules\TimestampsOverBooleans;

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
final class TimestampsOverBooleansRule implements Rule
{
    /** @var list<string> */
    private array $prefixList;

    /** @param string $prefixes Space-separated column name prefixes. */
    public function __construct(private ProjectLayout $layout, string $prefixes = 'is_ has_')
    {
        $this->prefixList = array_values(array_filter(explode(' ', strtolower($prefixes))));
    }

    public function getNodeType(): string
    {
        return MethodCall::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        if (
            ! $this->layout->isInMigrations($scope->getFile())
            || ! $node->name instanceof Identifier
            || $node->name->toLowerString() !== 'boolean'
            || ! (new ObjectType(Blueprint::class))->isSuperTypeOf($scope->getType($node->var))->yes()
        ) {
            return [];
        }

        $arg = $node->getArgs()[0] ?? null;

        if ($arg === null) {
            return [];
        }

        $names = $scope->getType($arg->value)->getConstantStrings();

        if (count($names) !== 1) {
            return [];
        }

        $name = $names[0]->getValue();

        foreach ($this->prefixList as $prefix) {
            if (str_starts_with(strtolower($name), $prefix)) {
                return [
                    RuleErrorBuilder::message(
                        "The boolean column {$name} does not record when the state changed. Use a nullable timestamp, ".$this->suggestion($name, $prefix).'.',
                    )
                        ->identifier('lintroller.timestampsOverBooleans')
                        ->tip('Read more: https://lintroller.ai/rules/timestamps-over-booleans')
                        ->build(),
                ];
            }
        }

        return [];
    }

    private function suggestion(string $name, string $prefix): string
    {
        $rest = substr($name, strlen($prefix));

        return $prefix === 'is_' && $rest !== '' ? 'such as '.strtolower($rest).'_at' : 'with a name that ends in _at';
    }
}
