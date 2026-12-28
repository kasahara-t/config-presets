import type { ESTree, Rule } from '@oxlint/plugins';

const UPPER_SNAKE_CASE = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$/u;

const isLiteral = (value: ESTree.Expression): boolean => {
  switch (value.type) {
    case 'Literal':
      return !('regex' in value);
    case 'TemplateLiteral':
      return !value.expressions.length;
    case 'UnaryExpression':
      return (
        (value.operator === '-' || value.operator === '+') &&
        value.argument.type === 'Literal' &&
        (typeof value.argument.value === 'number' || typeof value.argument.value === 'bigint')
      );
    case 'ParenthesizedExpression':
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
    case 'TSTypeAssertion':
      return isLiteral(value.expression);
    default:
      return false;
  }
};

const isModuleLevel = ({ parent }: ESTree.VariableDeclaration): boolean =>
  parent.type === 'Program' ||
  (parent.type === 'ExportNamedDeclaration' && parent.parent.type === 'Program');

export const literalConstCase: Rule = {
  create(context) {
    return {
      VariableDeclaration(declaration) {
        if (declaration.kind !== 'const' || !isModuleLevel(declaration)) {
          return;
        }

        for (const { id, init } of declaration.declarations) {
          if (
            id.type === 'Identifier' &&
            init &&
            isLiteral(init) &&
            !UPPER_SNAKE_CASE.test(id.name)
          ) {
            context.report({
              message: 'Use UPPER_SNAKE_CASE for a module-level literal constant.',
              node: id,
            });
          }
        }
      },
    };
  },
};
