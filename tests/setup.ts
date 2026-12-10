import { RuleTester } from 'eslint';
import { describe, it } from 'vitest';

// RuleTester needs the test framework's functions, or a failure fails the whole file with no named test.
RuleTester.describe = describe;
RuleTester.it = it;
RuleTester.itOnly = it.only;
