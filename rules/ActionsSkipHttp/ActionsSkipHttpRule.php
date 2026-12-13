<?php

namespace LintRoller\Rules\ActionsSkipHttp;

use Illuminate\Http\Request;
use LintRoller\Helpers\ProjectLayout;
use PhpParser\Node;
use PhpParser\Node\Expr\FuncCall;
use PhpParser\Node\Expr\MethodCall;
use PhpParser\Node\Expr\StaticCall;
use PhpParser\Node\Name;
use PhpParser\Node\Param;
use PHPStan\Analyser\Scope;
use PHPStan\Rules\Rule;
use PHPStan\Rules\RuleError;
use PHPStan\Rules\RuleErrorBuilder;
use PHPStan\Type\ObjectType;
use PHPStan\Type\TypeUtils;

/** @implements Rule<Node> */
final class ActionsSkipHttpRule implements Rule
{
    private const FACADES = [
        'illuminate\support\facades\gate' => 'Gate',
        'illuminate\support\facades\request' => 'Request',
    ];

    public function __construct(
        private ProjectLayout $layout,
        private string $ignoredFolders = 'Fortify',
    ) {}

    public function getNodeType(): string
    {
        return Node::class;
    }

    public function processNode(Node $node, Scope $scope): array
    {
        if (! $node instanceof Param && ! $node instanceof FuncCall && ! $node instanceof StaticCall && ! $node instanceof MethodCall) {
            return [];
        }

        $file = $scope->getFile();

        if (! $this->layout->isIn('actions', $file) || $this->isIgnored($file)) {
            return [];
        }

        $message = match (true) {
            $node instanceof Param => $this->isRequestParameter($node, $scope)
                ? 'Do not take a request object in an action. Read and validate the request in the controller, then pass plain values or models to handle().'
                : null,
            $node instanceof FuncCall => $node->name instanceof Name && $node->name->getLast() === 'request' && count($node->name->getParts()) === 1
                ? 'Do not call request() in an action. Read the request in the controller, then pass plain values or models to handle().'
                : null,
            $node instanceof StaticCall => $this->facadeMessage($node),
            $node instanceof MethodCall => $node->name instanceof Node\Identifier && $node->name->toLowerString() === 'authorize'
                ? 'Do not call authorize() in an action. Authorize in the controller, then pass plain values or models to handle().'
                : null,
        };

        return $message === null ? [] : [$this->error($message, $node->getStartLine())];
    }

    private function isRequestParameter(Param $param, Scope $scope): bool
    {
        if ($param->type === null) {
            return false;
        }

        $request = new ObjectType(Request::class);
        $type = $scope->getFunctionType($param->type, false, false);

        foreach (TypeUtils::flattenTypes($type) as $part) {
            if ($request->isSuperTypeOf($part)->yes()) {
                return true;
            }
        }

        return false;
    }

    private function facadeMessage(StaticCall $call): ?string
    {
        if (! $call->class instanceof Name) {
            return null;
        }

        $facade = self::FACADES[strtolower($call->class->toString())] ?? null;

        return $facade === null
            ? null
            : "Do not call the {$facade} facade in an action. Read the request or check the policy in the controller, then pass plain values or models to handle().";
    }

    private function isIgnored(string $file): bool
    {
        $marker = '/'.$this->layout->path('actions').'/';
        $relative = substr($file, strpos($file, $marker) + strlen($marker));
        $parts = explode('/', $relative);
        $ignored = preg_split('/\s+/', trim($this->ignoredFolders), -1, PREG_SPLIT_NO_EMPTY);

        return count($parts) > 1 && in_array($parts[0], $ignored, true);
    }

    private function error(string $message, int $line): RuleError
    {
        return RuleErrorBuilder::message($message)
            ->line($line)
            ->identifier('lintroller.actionsSkipHttp')
            ->tip('Read more: https://lintroller.ai/rules/actions-skip-http')
            ->build();
    }
}
