import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import rule from '../img-has-dimensions.ts';

const tester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
});

tester.run('img-has-dimensions', rule, {
  valid: [
    { code: '<img src="/a.png" alt="" width={40} height={40} />' },
    { code: '<img src="/a.png" alt="" width="40" height="40" />' },
    { code: '<img src={url} alt="" height={size} width={size} />' },
    { code: '<img src="/a.png" alt="" {...props} />' },
    { code: '<img src="/a.png" alt="" width={40} {...props} />' },
    { code: '<Img src="/a.png" />' },
    { code: '<picture.img src="/a.png" />' },
    { code: '<div width={40} />' },
  ],
  invalid: [
    { code: '<img src="/a.png" alt="" />', errors: [{ messageId: 'missingSize' }] },
    { code: '<img src="/a.png" alt="" width={40} />', errors: [{ messageId: 'missingSize' }] },
    { code: '<img src="/a.png" alt="" height={40} />', errors: [{ messageId: 'missingSize' }] },
    { code: '<img src="/a.png" alt="" className="w-10 h-10" />', errors: [{ messageId: 'missingSize' }] },
    {
      code: 'const A = () => <div><img src="/a.png" alt="" /><img src="/b.png" alt="" /></div>;',
      errors: [{ messageId: 'missingSize', column: 22 }, { messageId: 'missingSize', column: 49 }],
    },
  ],
});
