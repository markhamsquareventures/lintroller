<?php

require __DIR__.'/../vendor/autoload.php';

// Larastan boots a Laravel app (through Testbench), and the app sets its own error handlers.
// Boot it here, before the first test, so PHPUnit does not mark that test as risky.
require __DIR__.'/../vendor/larastan/larastan/bootstrap.php';
