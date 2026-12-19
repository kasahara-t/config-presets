import type { OxfmtConfig } from 'oxfmt';

type SortImports = Extract<OxfmtConfig['sortImports'], object>;

export const createSortImports = (layers: readonly string[]): SortImports => ({
  // 型の import も参照先のレイヤーにまとめる。
  customGroups: layers.map((layer) => ({
    elementNamePattern: [`@/${layer}`, `@/${layer}/**`, `~/${layer}`, `~/${layer}/**`],
    groupName: layer,
  })),
  groups: [
    'builtin',
    'external',
    ...layers,
    ['internal', 'subpath'],
    ['parent', 'sibling', 'index'],
    'style',
    'unknown',
  ],
  newlinesBetween: true,
});
