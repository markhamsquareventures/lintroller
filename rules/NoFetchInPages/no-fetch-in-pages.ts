import type { Rule } from 'eslint';
import { isPageFile } from '../../helpers/eslint/project-layout.ts';

const globalObjects = ['window', 'globalThis', 'self'];

function isAxios(source: unknown): boolean {
  return source === 'axios' || (typeof source === 'string' && source.startsWith('axios/'));
}

const rule: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'Inertia page files do not call fetch or import axios.',
      url: 'https://lintroller.ai/rules/no-fetch-in-pages',
    },
    messages: {
      noFetch: 'Do not call fetch() in a page. Use the Inertia Form component or the router.',
      noAxios: 'Do not import axios in a page. Use the Inertia Form component or the router.',
    },
    schema: [],
  },
  create(context) {
    if (!isPageFile(context.filename, context.cwd)) {
      return {};
    }

    return {
      CallExpression(node) {
        const callee = node.callee;
        const isGlobalFetch = callee.type === 'Identifier' && callee.name === 'fetch';
        const isMemberFetch =
          callee.type === 'MemberExpression' &&
          callee.object.type === 'Identifier' &&
          globalObjects.includes(callee.object.name) &&
          callee.property.type === 'Identifier' &&
          callee.property.name === 'fetch';

        if (isGlobalFetch || isMemberFetch) {
          context.report({ node, messageId: 'noFetch' });
        }
      },
      ImportDeclaration(node) {
        if (isAxios(node.source.value)) {
          context.report({ node, messageId: 'noAxios' });
        }
      },
      ImportExpression(node) {
        if (node.source.type === 'Literal' && isAxios(node.source.value)) {
          context.report({ node, messageId: 'noAxios' });
        }
      },
    };
  },
};

export default rule;
