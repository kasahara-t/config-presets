import type { Plugin } from '@oxlint/plugins';

import { literalConstCase } from './rules/literal-const-case.ts';

export default {
  meta: { name: '@kasahara-t' },
  rules: { 'literal-const-case': literalConstCase },
} satisfies Plugin;
