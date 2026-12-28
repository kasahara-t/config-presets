import type { Plugin } from '@oxlint/plugins';

import { literalConstCase } from './rules/literal-const-case.ts';
import { noUnvalidatedJsonParse } from './rules/no-unvalidated-json-parse.ts';

export default {
  meta: { name: '@kasahara-t' },
  rules: {
    'literal-const-case': literalConstCase,
    'no-unvalidated-json-parse': noUnvalidatedJsonParse,
  },
} satisfies Plugin;
