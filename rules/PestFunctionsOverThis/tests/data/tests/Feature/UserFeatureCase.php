<?php

namespace Tests\Feature;

use PHPUnit\Framework\TestCase;

final class UserFeatureCase extends TestCase
{
    public function test_it_creates_a_user(): void
    {
        $this->get('/users');

        $callback = function () {
            $this->post('/users');
        };
    }
}
