<?php

use function Pest\Laravel\get;

it('creates a user', function () {
    $this->actingAs(new stdClass())->post('/users', ['name' => 'Ada'])->assertRedirect();
    $this->assertDatabaseHas('users', ['name' => 'Ada']);
    $this->withoutMiddleware();
    $this->freezeTime();
});

test('shows a user', fn () => $this->getJson('/users/1')->assertOk());

beforeEach(function () {
    $this->seed();
    $this->user = 'Ada';
    $this->expectException(RuntimeException::class);
    get('/users');
    $other = new stdClass();
    $other->get('/users');
});

function helper(): void
{
    $callback = function () {
        $this->get('/');
    };
}
