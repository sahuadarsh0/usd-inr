/**
 * Financial calculator expression sanitizer and safe recursive-descent evaluator.
 * Zero eval() / Function(). Supports +, -, *, /, ×, ÷, %, parentheses, and decimals.
 */

export interface EvalResult {
  value: number | null;
  isPartial: boolean;
  hasOperators: boolean;
  error: string | null;
}

const DISPLAY_OP_MAP: Record<string, string> = {
  '*': '×',
  '/': '÷',
  '−': '-',
};

const OPERATORS = new Set(['+', '-', '×', '÷', '*', '/']);

/**
 * Sanitizes raw keyboard or pasted text into strict numbers + calculator math format only.
 * Strips currency symbols ($), commas (,), spaces, and all non-numeric/non-math characters.
 */
export function sanitizeCalculatorInput(raw: string): string {
  if (!raw) return '';

  // Normalize visual/unicode variants and strip $, commas, whitespace, letters
  const cleaned = raw
    .replace(/\u2212/g, '-')
    .replace(/[*]/g, '×')
    .replace(/[/]/g, '÷')
    .replace(/[^0-9.+\-×÷%()]/g, '');

  let out = '';
  let currentNumberHasDot = false;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    const prev = out[out.length - 1] ?? '';

    if (ch >= '0' && ch <= '9') {
      out += ch;
      continue;
    }

    if (ch === '.') {
      if (currentNumberHasDot) continue;
      // Auto-prefix leading zero if dot starts a number
      if (!prev || OPERATORS.has(prev) || prev === '(') {
        out += '0.';
      } else if (prev === ')' || prev === '%') {
        out += '×0.';
      } else {
        out += '.';
      }
      currentNumberHasDot = true;
      continue;
    }

    if (ch === '%') {
      if (!prev || OPERATORS.has(prev) || prev === '(' || prev === '%') continue;
      out += '%';
      currentNumberHasDot = false;
      continue;
    }

    if (ch === '(') {
      if (prev && ((prev >= '0' && prev <= '9') || prev === ')' || prev === '%' || prev === '.')) {
        out += '×(';
      } else {
        out += '(';
      }
      currentNumberHasDot = false;
      continue;
    }

    if (ch === ')') {
      const openCount = (out.match(/\(/g) ?? []).length;
      const closeCount = (out.match(/\)/g) ?? []).length;
      if (openCount > closeCount && prev && !OPERATORS.has(prev) && prev !== '(') {
        out += ')';
        currentNumberHasDot = false;
      }
      continue;
    }

    if (OPERATORS.has(ch)) {
      const norm = DISPLAY_OP_MAP[ch] ?? ch;
      if (!prev || prev === '(') {
        // Allow unary minus at start or after '('
        if (norm === '-') {
          out += '-';
          currentNumberHasDot = false;
        }
        continue;
      }
      if (OPERATORS.has(prev)) {
        // Allow unary minus after × or ÷ (e.g. 100×-2), otherwise replace previous operator
        if (norm === '-' && (prev === '×' || prev === '÷')) {
          out += '-';
        } else {
          // Don't replace a lone unary minus at start or after '('
          const beforePrev = out[out.length - 2] ?? '';
          if (prev === '-' && (!beforePrev || beforePrev === '(' || beforePrev === '×' || beforePrev === '÷')) {
            continue;
          }
          out = out.slice(0, -1) + norm;
        }
        currentNumberHasDot = false;
        continue;
      }
      out += norm;
      currentNumberHasDot = false;
    }
  }

  return out;
}

export function normalizeOperatorChar(op: string): string {
  return DISPLAY_OP_MAP[op] ?? op;
}

type Token =
  | { type: 'num'; value: number }
  | { type: 'op'; value: '+' | '-' | '×' | '÷' }
  | { type: 'pct' }
  | { type: 'lparen' }
  | { type: 'rparen' };

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;

  while (i < expr.length) {
    const ch = expr[i];

    if ((ch >= '0' && ch <= '9') || ch === '.') {
      let numStr = '';
      while (i < expr.length && ((expr[i] >= '0' && expr[i] <= '9') || expr[i] === '.')) {
        numStr += expr[i];
        i++;
      }
      const parsed = Number(numStr);
      if (!Number.isFinite(parsed)) throw new Error('Invalid number');
      tokens.push({ type: 'num', value: parsed });
      continue;
    }

    if (ch === '+' || ch === '-' || ch === '×' || ch === '÷') {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }

    if (ch === '%') {
      tokens.push({ type: 'pct' });
      i++;
      continue;
    }

    if (ch === '(') {
      tokens.push({ type: 'lparen' });
      i++;
      continue;
    }

    if (ch === ')') {
      tokens.push({ type: 'rparen' });
      i++;
      continue;
    }

    throw new Error(`Unexpected character: ${ch}`);
  }

  return tokens;
}

function cleanFloat(n: number): number {
  if (!Number.isFinite(n)) return n;
  // Eliminate binary IEEE-754 noise like 0.1 + 0.2 = 0.30000000000000004
  return Number(Number(n.toPrecision(12)).toString());
}

/**
 * Evaluates a tokenized arithmetic expression using recursive descent.
 * Supports financial percentage semantics for + and -:
 *   A + B% -> A + (A * B / 100)
 *   A - B% -> A - (A * B / 100)
 * Standalone or multiplicative B% -> B / 100
 */
function parseExpression(tokens: Token[]): number {
  let pos = 0;

  const peek = (): Token | undefined => tokens[pos];
  const consume = (): Token => tokens[pos++];

  function parseAddSub(): number {
    let left = parseMulDiv();

    while (true) {
      const tok = peek();
      if (!tok || tok.type !== 'op' || (tok.value !== '+' && tok.value !== '-')) {
        break;
      }
      consume();

      // Check if RHS is a simple percentage term like "18%" (num followed by pct, not followed by ×/÷)
      const next0 = tokens[pos];
      const next1 = tokens[pos + 1];
      const next2 = tokens[pos + 2];
      const isSimplePercentRHS =
        next0?.type === 'num' &&
        next1?.type === 'pct' &&
        !(next2?.type === 'op' && (next2.value === '×' || next2.value === '÷'));

      if (isSimplePercentRHS && next0.type === 'num') {
        consume(); // num
        consume(); // pct
        const delta = (left * next0.value) / 100;
        left = tok.value === '+' ? left + delta : left - delta;
      } else {
        const right = parseMulDiv();
        left = tok.value === '+' ? left + right : left - right;
      }
    }

    return left;
  }

  function parseMulDiv(): number {
    let left = parseUnary();

    while (true) {
      const tok = peek();
      if (!tok || tok.type !== 'op' || (tok.value !== '×' && tok.value !== '÷')) {
        break;
      }
      consume();
      const right = parseUnary();
      if (tok.value === '×') {
        left = left * right;
      } else {
        if (right === 0) throw new Error("Can't divide by 0");
        left = left / right;
      }
    }

    return left;
  }

  function parseUnary(): number {
    const tok = peek();
    if (tok?.type === 'op' && (tok.value === '+' || tok.value === '-')) {
      consume();
      const val = parseUnary();
      return tok.value === '-' ? -val : val;
    }
    return parsePostfix();
  }

  function parsePostfix(): number {
    let val = parsePrimary();
    while (peek()?.type === 'pct') {
      consume();
      val = val / 100;
    }
    return val;
  }

  function parsePrimary(): number {
    const tok = peek();
    if (!tok) throw new Error('Incomplete expression');

    if (tok.type === 'num') {
      consume();
      return tok.value;
    }

    if (tok.type === 'lparen') {
      consume();
      const inner = parseAddSub();
      if (peek()?.type === 'rparen') {
        consume();
      }
      return inner;
    }

    throw new Error('Invalid syntax');
  }

  const result = parseAddSub();
  if (pos < tokens.length) {
    throw new Error('Unexpected token');
  }
  return result;
}

/**
 * Evaluates a user-entered USD calculator string cleanly, including live partial states
 * (e.g. "150+" smoothly evaluates to 150 with isPartial: true while typing).
 */
export function evaluateExpression(rawInput: string): EvalResult {
  const sanitized = sanitizeCalculatorInput(rawInput);
  if (!sanitized) {
    return { value: null, isPartial: false, hasOperators: false, error: null };
  }

  const hasOperators = /[+\-×÷%()]/.test(sanitized.replace(/^-/, ''));

  // Trim trailing dangling operators for smooth live conversion while typing
  let expr = sanitized;
  let isPartial = false;

  while (expr.length > 0 && (OPERATORS.has(expr[expr.length - 1]) || expr[expr.length - 1] === '(')) {
    expr = expr.slice(0, -1);
    isPartial = true;
  }

  if (!expr) {
    return { value: null, isPartial: true, hasOperators, error: null };
  }

  // Auto-close unclosed parentheses during live preview
  const openCount = (expr.match(/\(/g) ?? []).length;
  const closeCount = (expr.match(/\)/g) ?? []).length;
  if (openCount > closeCount) {
    expr += ')'.repeat(openCount - closeCount);
    isPartial = true;
  }

  try {
    const tokens = tokenize(expr);
    if (tokens.length === 0) {
      return { value: null, isPartial, hasOperators, error: null };
    }
    const result = cleanFloat(parseExpression(tokens));
    if (!Number.isFinite(result)) {
      return { value: null, isPartial: false, hasOperators, error: 'Overflow' };
    }
    return { value: result, isPartial, hasOperators, error: null };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid expression';
    return { value: null, isPartial: false, hasOperators, error: message };
  }
}

export function formatCalculatorNumber(n: number): string {
  if (!Number.isFinite(n)) return '0';
  const cleaned = cleanFloat(n);
  // Keep up to 6 decimal places without trailing zeros
  const fixed = Number(cleaned.toFixed(6));
  return fixed.toString();
}
