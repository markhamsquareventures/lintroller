import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import rule from '../no-hidden-inputs.ts';

const tester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
});

tester.run('no-hidden-inputs', rule, {
  valid: [
    { code: '<input type="text" name="title" />' },
    { code: '<input name="title" />' },
    { code: '<input type={kind} />' },
    { code: '<input type={`${kind}`} />' },
    { code: '<input {...props} />' },
    { code: '<input type="text" {...props} />' },
    { code: '<Input type="hidden" />' },
    { code: '<form.input type="hidden" />' },
    { code: '<div type="hidden" />' },
  ],
  invalid: [
    { code: '<input type="hidden" name="id" value={id} />', errors: [{ messageId: 'noHiddenInput' }] },
    { code: "<input type={'hidden'} />", errors: [{ messageId: 'noHiddenInput' }] },
    { code: '<input type={`hidden`} />', errors: [{ messageId: 'noHiddenInput' }] },
    { code: '<input type="hidden" {...props} />', errors: [{ messageId: 'noHiddenInput' }] },
    { code: '<input type="Hidden" />', errors: [{ messageId: 'noHiddenInput' }] },
    {
      code: 'const A = () => <form><input type="hidden" value="1" /><input type="hidden" value="2" /></form>;',
      errors: [{ messageId: 'noHiddenInput', column: 23 }, { messageId: 'noHiddenInput', column: 56 }],
    },
  ],
});
