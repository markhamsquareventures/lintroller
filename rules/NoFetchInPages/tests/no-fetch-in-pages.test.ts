import { join } from 'node:path';
import tsParser from '@typescript-eslint/parser';
import { RuleTester } from 'eslint';
import rule from '../no-fetch-in-pages.ts';

const page = join(process.cwd(), 'resources/js/pages/Users/Show.tsx');
const lib = join(process.cwd(), 'resources/js/lib/http.ts');

const tester = new RuleTester({
  languageOptions: { parser: tsParser, parserOptions: { ecmaFeatures: { jsx: true } } },
});

tester.run('no-fetch-in-pages', rule, {
  valid: [
    { filename: lib, code: 'fetch("/api/users");' },
    { filename: lib, code: 'import axios from "axios";' },
    { filename: page, code: 'import { router } from "@inertiajs/react"; router.reload();' },
    { filename: page, code: 'const user = { fetch: () => 1 }; user.fetch();' },
  ],
  invalid: [
    { filename: page, code: 'fetch("/api/users");', errors: [{ messageId: 'noFetch' }] },
    { filename: page, code: 'window.fetch("/api/users");', errors: [{ messageId: 'noFetch' }] },
    { filename: page, code: 'globalThis.fetch("/api/users");', errors: [{ messageId: 'noFetch' }] },
    { filename: page, code: 'import axios from "axios";', errors: [{ messageId: 'noAxios' }] },
    { filename: page, code: 'import { get } from "axios/lib/axios";', errors: [{ messageId: 'noAxios' }] },
    { filename: page, code: 'const http = await import("axios");', errors: [{ messageId: 'noAxios' }] },
    {
      filename: join(process.cwd(), 'resources/js/pages/Users/Partials/Table.tsx'),
      code: 'export default function Table() { const load = () => fetch("/x"); return <button onClick={load}>Go</button>; }',
      errors: [{ messageId: 'noFetch', line: 1, column: 54 }],
    },
  ],
});
