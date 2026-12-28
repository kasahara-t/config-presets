import type { ESTree, Rule } from '@oxlint/plugins';

const UPPER_SNAKE_CASE = /^[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)*$/u;

const unwrapExpression = (value: ESTree.Expression): ESTree.Expression => {
  switch (value.type) {
    case 'ParenthesizedExpression':
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
    case 'TSTypeAssertion':
      return unwrapExpression(value.expression);
    default:
      return value;
  }
};

const isLiteral = (expression: ESTree.Expression): boolean => {
  const value = unwrapExpression(expression);
  switch (value.type) {
    case 'Literal':
      return !('regex' in value);
    case 'TemplateLiteral':
      return !value.expressions.length;
    case 'UnaryExpression': {
      const argument = unwrapExpression(value.argument);
      return (
        (value.operator === '-' || value.operator === '+') &&
        argument.type === 'Literal' &&
        (typeof argument.value === 'number' || typeof argument.value === 'bigint')
      );
    }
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
