<?php

namespace LintRoller\Rules\NoQueryInLoop\tests\data\app;

use LintRoller\Rules\NoQueryInLoop\tests\data\app\Concerns\CountsPosts;

final class PostCounter
{
    use CountsPosts;
}
