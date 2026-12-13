<?php

namespace App\Actions;

interface Runnable
{
    public function run(): void;
}

trait Loud
{
    public function shout(): void {}
}

enum Kind
{
    case One;

    public function label(): string
    {
        return 'one';
    }
}

function build(): object
{
    return new class
    {
        public function anything(): void {}
    };
}
