import { escapeHtml } from './html';

const keywords = new Set([
  'as',
  'async',
  'await',
  'break',
  'case',
  'catch',
  'class',
  'const',
  'continue',
  'default',
  'delete',
  'do',
  'else',
  'export',
  'extends',
  'finally',
  'for',
  'from',
  'function',
  'if',
  'import',
  'in',
  'instanceof',
  'interface',
  'let',
  'new',
  'of',
  'return',
  'switch',
  'throw',
  'try',
  'type',
  'typeof',
  'var',
  'void',
  'while',
  'yield',
]);
const literals = new Set(['true', 'false', 'null', 'undefined']);
const span = (kind: string, value: string) => `<span class="syntax-${kind}">${escapeHtml(value)}</span>`;

function quotedEnd(code: string, start: number, quote: string) {
  let index = start + 1;
  while (index < code.length) {
    if (code[index] === '\\') {
      index += 2;
      continue;
    }
    if (code[index++] === quote) break;
  }
  return index;
}

function regexEnd(code: string, start: number) {
  let index = start + 1;
  let inClass = false;
  while (index < code.length) {
    const char = code[index];
    if (char === '\\') {
      index += 2;
      continue;
    }
    if (char === '[') inClass = true;
    else if (char === ']') inClass = false;
    else if (char === '/' && !inClass) {
      index += 1;
      while (/[a-z]/i.test(code[index] || '')) index += 1;
      return index;
    }
    if (char === '\n') break;
    index += 1;
  }
  return start + 1;
}

export function highlightCode(code: string) {
  let output = '';
  let index = 0;
  let previousChar = '';
  let previousWord = '';
  while (index < code.length) {
    const char = code[index];
    const next = code[index + 1];
    if (char === '/' && next === '/') {
      const end = code.indexOf('\n', index);
      const stop = end < 0 ? code.length : end;
      output += span('comment', code.slice(index, stop));
      index = stop;
      continue;
    }
    if (char === '/' && next === '*') {
      const end = code.indexOf('*/', index + 2);
      const stop = end < 0 ? code.length : end + 2;
      output += span('comment', code.slice(index, stop));
      index = stop;
      continue;
    }
    if (char === '"' || char === "'" || char === '`') {
      const end = quotedEnd(code, index, char);
      output += span('string', code.slice(index, end));
      previousChar = char;
      previousWord = '';
      index = end;
      continue;
    }
    if (char === '/' && (previousWord === 'return' || /[=(:,\[!&|?;{}>]/.test(previousChar))) {
      const end = regexEnd(code, index);
      if (end > index + 1) {
        output += span('string', code.slice(index, end));
        previousChar = '/';
        previousWord = '';
        index = end;
        continue;
      }
    }
    if (/[A-Za-z_$]/.test(char)) {
      const match = /^[A-Za-z_$][\w$]*/.exec(code.slice(index))!;
      const word = match[0];
      const kind =
        word === 'hbSDK'
          ? 'sdk'
          : literals.has(word)
            ? 'literal'
            : keywords.has(word)
              ? 'keyword'
              : previousChar === '.'
                ? 'property'
                : '';
      output += kind ? span(kind, word) : escapeHtml(word);
      previousChar = word.at(-1) ?? '';
      previousWord = word;
      index += word.length;
      continue;
    }
    if (/\d/.test(char)) {
      const match = /^(?:0[xX][\da-fA-F]+|\d+(?:\.\d+)?(?:[eE][+-]?\d+)?n?)/.exec(code.slice(index))!;
      output += span('number', match[0]);
      previousChar = match[0].at(-1) ?? '';
      previousWord = '';
      index += match[0].length;
      continue;
    }
    output += escapeHtml(char);
    if (!/\s/.test(char)) {
      previousChar = char;
      previousWord = '';
    }
    index += 1;
  }
  return output;
}
