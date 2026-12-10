<?php

namespace LintRoller\Helpers;

use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\Relation;
use PHPStan\Type\ObjectType;
use PHPStan\Type\Type;
use PHPStan\Type\TypeCombinator;

final class Eloquent
{
    public static function isModel(Type $type): bool
    {
        return (new ObjectType(Model::class))->isSuperTypeOf(TypeCombinator::removeNull($type))->yes();
    }

    /** True for an Eloquent query builder or a relation, which sends its calls to a query builder. */
    public static function isQuery(Type $type): bool
    {
        $type = TypeCombinator::removeNull($type);

        return (new ObjectType(Builder::class))->isSuperTypeOf($type)->yes()
            || (new ObjectType(Relation::class))->isSuperTypeOf($type)->yes();
    }
}
