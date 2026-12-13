<?php

namespace LintRoller\Helpers;

use RuntimeException;

/**
 * Reads the project layout from lint-rules.json at the project root.
 * A key that the file does not set keeps its Laravel default.
 */
final class ProjectLayout
{
    private const DEFAULTS = [
        'models' => 'app/Models',
        'controllers' => 'app/Http/Controllers',
        'actions' => 'app/Actions',
        'gateways' => 'app/Gateways',
    ];

    /** @var array<string, string> */
    private array $paths;

    public function __construct(private string $root)
    {
        $this->root = rtrim($root, '/');
        $this->paths = self::DEFAULTS;

        $file = $this->root.'/lint-rules.json';

        if (! is_file($file)) {
            return;
        }

        $settings = json_decode((string) file_get_contents($file), true);

        if (! is_array($settings)) {
            throw new RuntimeException("{$file} is not valid JSON.");
        }

        foreach (self::DEFAULTS as $key => $default) {
            if (is_string($settings[$key] ?? null)) {
                $this->paths[$key] = trim($settings[$key], '/');
            }
        }
    }

    public function modelsPath(): string
    {
        return $this->paths['models'];
    }

    public function isInModels(string $file): bool
    {
        return $this->isInside($file, $this->paths['models']);
    }

    public function isInApp(string $file): bool
    {
        return $this->isInside($file, 'app');
    }

    /** The project path for a layout key: models, controllers, actions or gateways. */
    public function path(string $key): string
    {
        return $this->paths[$key] ?? throw new RuntimeException("Unknown layout key {$key}.");
    }

    public function isIn(string $key, string $file): bool
    {
        return $this->isInside($file, $this->path($key));
    }

    public function isInMigrations(string $file): bool
    {
        return $this->isInside($file, 'database/migrations');
    }

    public function isInTests(string $file): bool
    {
        return $this->isInside($file, 'tests');
    }

    private function isInside(string $file, string $path): bool
    {
        return str_starts_with($file, $this->root.'/'.$path.'/');
    }
}
