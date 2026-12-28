import type { ESTree, Rule, SourceCode } from '@oxlint/plugins';

const MESSAGE = 'Pass JSON.parse() directly to a schema with parse() or safeParse().';

const propertyName = (key: ESTree.Node, computed: boolean) => {
  if (!computed && key.type === 'Identifier') {
    return key.name;
  }
  if (key.type === 'Literal' && typeof key.value === 'string') {
    return key.value;
  }
  if (key.type === 'TemplateLiteral' && !key.expressions.length) {
    const [text] = key.quasis;
    return text.value.cooked;
  }
};

const bindingOf = (node: ESTree.Node, source: SourceCode) => {
  const reference = source.getScope(node).references.find((ref) => ref.identifier === node);
  const [binding] = reference?.resolved?.defs ?? [];
  return binding?.node;
};

const isGlobal = (node: ESTree.Node, name: string, source: SourceCode): boolean => {
  if (node.type === 'Identifier') {
    return node.name === name && !bindingOf(node, source);
  }
  return (
    node.type === 'MemberExpression' &&
    propertyName(node.property, node.computed) === name &&
    node.object.type === 'Identifier' &&
    node.object.name === 'globalThis' &&
    !bindingOf(node.object, source)
  );
};

const validatorImport = (node: ESTree.Node, source: SourceCode) => {
  if (node.type !== 'Identifier') {
    return;
  }
  const binding = bindingOf(node, source);
  if (binding?.parent?.type === 'ImportDeclaration') {
    const library = binding.parent.source.value;
    if (library === 'zod' || library === 'valibot') {
      return binding;
    }
  }
};

const isParser = (name?: string | null): boolean => name === 'parse' || name === 'safeParse';

const inputOf = (
  { callee, arguments: [first, second] }: ESTree.CallExpression,
  source: SourceCode,
) => {
  if (callee.type === 'MemberExpression') {
    if (
      !isParser(propertyName(callee.property, callee.computed)) ||
      isGlobal(callee.object, 'JSON', source) ||
      isGlobal(callee.object, 'Date', source)
    ) {
      return;
    }
    if (validatorImport(callee.object, source)) {
      return second;
    }
    return first;
  }
  const binding = validatorImport(callee, source);
  if (binding?.type === 'ImportSpecifier' && isParser(propertyName(binding.imported, false))) {
    return second;
  }
};

const isValidated = (member: ESTree.MemberExpression, source: SourceCode): boolean => {
  const call = member.parent;
  return (
    call.type === 'CallExpression' &&
    call.callee === member &&
    call.parent.type === 'CallExpression' &&
    inputOf(call.parent, source) === call
  );
};

const destructuresJson = (parent: ESTree.Node, source: SourceCode): boolean => {
  if (parent.type === 'VariableDeclarator' && parent.init) {
    return isGlobal(parent.init, 'JSON', source);
  }
  return parent.type === 'AssignmentExpression' && isGlobal(parent.right, 'JSON', source);
};

export const noUnvalidatedJsonParse: Rule = {
  create(context) {
    const { sourceCode } = context;
    return {
      MemberExpression(node) {
        if (
          propertyName(node.property, node.computed) === 'parse' &&
          isGlobal(node.object, 'JSON', sourceCode) &&
          !isValidated(node, sourceCode)
        ) {
          context.report({ message: MESSAGE, node });
        }
      },
      Property(node) {
        if (
          node.parent.type === 'ObjectPattern' &&
          propertyName(node.key, node.computed) === 'parse' &&
          destructuresJson(node.parent.parent, sourceCode)
        ) {
          context.report({ message: MESSAGE, node });
        }
      },
    };
  },
};
