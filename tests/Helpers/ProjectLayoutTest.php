<?php

use LintRoller\Helpers\ProjectLayout;

function projectWith(?string $json): string
{
    $root = sys_get_temp_dir().'/lintroller-'.bin2hex(random_bytes(4));
    mkdir($root);

    if ($json !== null) {
        file_put_contents($root.'/lint-rules.json', $json);
    }

    return $root;
}

test('it uses the Laravel defaults when lint-rules.json is missing', function () {
    $root = projectWith(null);
    $layout = new ProjectLayout($root);

    expect($layout->isInModels($root.'/app/Models/User.php'))->toBeTrue()
        ->and($layout->modelsPath())->toBe('app/Models');
});

test('it reads the models path from lint-rules.json', function () {
    $root = projectWith('{"models": "src/Domain/Models"}');
    $layout = new ProjectLayout($root);

    expect($layout->isInModels($root.'/src/Domain/Models/User.php'))->toBeTrue()
        ->and($layout->isInModels($root.'/app/Models/User.php'))->toBeFalse();
});

test('it keeps the default for a key that lint-rules.json leaves out', function () {
    $root = projectWith('{"pages": "resources/js/Pages"}');

    expect((new ProjectLayout($root))->modelsPath())->toBe('app/Models');
});

test('it fails on a lint-rules.json that is not valid JSON', function () {
    new ProjectLayout(projectWith('{"models": '));
})->throws(RuntimeException::class, 'lint-rules.json');

test('a folder that only starts with the same name is not inside the path', function () {
    $root = projectWith(null);
    $layout = new ProjectLayout($root);

    expect($layout->isInModels($root.'/app/ModelsExtra/User.php'))->toBeFalse()
        ->and($layout->isInApp($root.'/application/User.php'))->toBeFalse()
        ->and($layout->isInApp($root.'/app/Http/Kernel.php'))->toBeTrue();
});

test('a models path with slashes at the ends still matches', function () {
    $root = projectWith('{"models": "/app/Models/"}');

    expect((new ProjectLayout($root))->isInModels($root.'/app/Models/User.php'))->toBeTrue();
});
