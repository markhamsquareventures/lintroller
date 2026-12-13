import type { Rule } from 'eslint';

function isHiddenValue(value: any): boolean {
  if (!value) {
    return false;
  }

  if (value.type === 'JSXExpressionContainer') {
    return isHiddenValue(value.expression);
  }

  if (value.type === 'Literal') {
    return typeof value.value === 'string' && value.value.toLowerCase() === 'hidden';
  }

  return value.type === 'TemplateLiteral' && value.expressions.length === 0 && value.quasis[0].value.cooked?.toLowerCase() === 'hidden';
}

const rule: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description: 'Do not render a hidden input. Keep the value on the server.',
      url: 'https://lintroller.ai/rules/no-hidden-inputs',
    },
    messages: {
      noHiddenInput:
        'Do not use <input type="hidden">. Move the value to the server, for example a route parameter or the session.',
    },
    schema: [],
  },
  create(context) {
    return {
      JSXOpeningElement(node: any) {
        if (node.name.type !== 'JSXIdentifier' || node.name.name !== 'input') {
          return;
        }

        const type = node.attributes.find(
          (attribute: any) => attribute.type === 'JSXAttribute' && attribute.name.type === 'JSXIdentifier' && attribute.name.name === 'type',
        );

        if (type && isHiddenValue(type.value)) {
          context.report({ node, messageId: 'noHiddenInput' });
        }
      },
    };
  },
};

export default rule;
