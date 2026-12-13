import type { Rule } from 'eslint';

const rule: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'An img element sets width and height so the page does not shift when the image loads.',
      url: 'https://lintroller.ai/rules/img-has-dimensions',
    },
    messages: {
      missingSize: 'Set width and height on <img> so the browser reserves the space before the image loads.',
    },
    schema: [],
  },
  create(context) {
    return {
      JSXOpeningElement(node: any) {
        if (node.name.type !== 'JSXIdentifier' || node.name.name !== 'img') {
          return;
        }

        if (node.attributes.some((attribute: any) => attribute.type === 'JSXSpreadAttribute')) {
          return;
        }

        const names = node.attributes
          .filter((attribute: any) => attribute.name.type === 'JSXIdentifier')
          .map((attribute: any) => attribute.name.name);

        if (!names.includes('width') || !names.includes('height')) {
          context.report({ node, messageId: 'missingSize' });
        }
      },
    };
  },
};

export default rule;
