<?php

namespace LintRoller\Rules\NoSingleUsePrivateMethod\tests\data;

final class Checkout
{
    public function __construct()
    {
        $this->boot();
    }

    public function total(): int
    {
        $sorted = [3, 1];
        usort($sorted, [$this, 'compare']);
        array_map([self::class, 'double'], $sorted);
        $format = $this->format(...);

        return $this->subtotal() + self::tax() + static::fee() + $this->shared() + $this->shared();
    }

    public function label(): string
    {
        return $this->stringCallable() ? 'yes' : 'no';
    }

    public function walk(int $depth): int
    {
        return $this->recurse($depth);
    }

    public function compareTo(self $other): bool
    {
        method_exists($this, 'sanitize') && $this->sanitize();

        return $this->weight() === $other->weight() && (new self)->configure();
    }

    private function weight(): int
    {
        return 1;
    }

    private function configure(): bool
    {
        return true;
    }

    private function sanitize(): void {}

    private function boot(): void {}

    #[\Deprecated]
    private function subtotal(): int
    {
        return 1;
    }

    private static function tax(): int
    {
        return 2;
    }

    private static function fee(): int
    {
        return 3;
    }

    private function shared(): int
    {
        return 4;
    }

    private function compare(int $a, int $b): int
    {
        return $a <=> $b;
    }

    private static function double(int $value): int
    {
        return $value * 2;
    }

    private function format(int $value): string
    {
        return (string) $value;
    }

    private function unused(): void {}

    private function recurse(int $depth): int
    {
        return $depth > 0 ? $this->recurse($depth - 1) : 0;
    }

    private function stringCallable(): bool
    {
        return is_callable([$this, 'helper']) && call_user_func('self::helper');
    }

    private function helper(): bool
    {
        return true;
    }

    private function __clone() {}

    public function __toString(): string
    {
        return $this->asString();
    }

    private function asString(): string
    {
        return 'checkout';
    }
}
