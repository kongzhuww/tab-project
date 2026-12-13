export interface FormulaSecurityDecision {
  readonly mode: 'preserve' | 'downgrade-to-value' | 'reject';
  readonly formula?: string;
  readonly reason?: string;
  readonly functionNames: readonly string[];
}

export interface SharedFormulaMaster {
  readonly si: string;
  readonly baseRow: number;
  readonly baseCol: number;
  readonly formula: string;
  readonly range?: { startRow: number; endRow: number; startCol: number; endCol: number };
}

const MAX_FORMULA_LENGTH = 8192;
const MAX_PAREN_DEPTH = 64;

const BLOCKED_FUNCTIONS = new Set([
  'WEBSERVICE', 'FILTERXML', 'ENCODEURL', 'HYPERLINK', 'IMAGE',
  'IMPORTXML', 'IMPORTHTML', 'IMPORTRANGE', 'IMPORTDATA', 'IMPORTFEED',
  'CALL', 'REGISTER.ID', 'EXEC', 'RTD', 'CUBEVALUE', 'CUBEMEMBER',
  'CUBESET', 'CUBESETCOUNT', 'CUBERANKEDMEMBER', 'SQL.REQUEST',
]);

const SAFE_LOCAL_FUNCTIONS = new Set([
  'ABS', 'ACOS', 'AND', 'ASIN', 'ATAN', 'ATAN2', 'AVERAGE', 'AVERAGEIF', 'AVERAGEIFS',
  'CEILING', 'CHAR', 'CHOOSE', 'CLEAN', 'CODE', 'COLUMN', 'COLUMNS', 'CONCAT', 'CONCATENATE',
  'COS', 'COUNT', 'COUNTA', 'COUNTBLANK', 'COUNTIF', 'COUNTIFS',
  'DATE', 'DATEDIF', 'DATEVALUE', 'DAY', 'DAYS', 'EDATE', 'EOMONTH', 'EXACT', 'EXP',
  'FALSE', 'FIND', 'FLOOR', 'HOUR', 'IF', 'IFERROR', 'IFNA', 'IFS', 'INDEX', 'INT',
  'ISBLANK', 'ISERR', 'ISERROR', 'ISLOGICAL', 'ISNA', 'ISNUMBER', 'ISTEXT',
  'LARGE', 'LEFT', 'LEN', 'LN', 'LOG', 'LOG10', 'LOWER', 'MATCH', 'MAX', 'MAXIFS',
  'MEDIAN', 'MID', 'MIN', 'MINIFS', 'MINUTE', 'MOD', 'MONTH',
  'NOT', 'NOW', 'OR', 'PI', 'POWER', 'PRODUCT', 'PROPER',
  'QUOTIENT', 'RAND', 'RANDBETWEEN', 'REPLACE', 'REPT', 'RIGHT', 'ROUND', 'ROUNDDOWN', 'ROUNDUP', 'ROW', 'ROWS',
  'SEARCH', 'SECOND', 'SIGN', 'SIN', 'SMALL', 'SQRT', 'SUBSTITUTE', 'SUBTOTAL',
  'SUM', 'SUMIF', 'SUMIFS', 'SUMPRODUCT', 'SWITCH',
  'TAN', 'TEXT', 'TEXTJOIN', 'TIME', 'TODAY', 'TRIM', 'TRUE', 'TRUNC',
  'UPPER', 'VALUE', 'VLOOKUP', 'HLOOKUP', 'XLOOKUP', 'XMATCH', 'XOR', 'YEAR',
]);

function stripQuotedStrings(formula: string): string {
  let out = '';
  let inString = false;
  for (let i = 0; i < formula.length; i++) {
    const ch = formula[i];
    if (ch === '"') {
      if (inString && formula[i + 1] === '"') {
        i++;
        continue;
      }
      inString = !inString;
      out += ' ';
      continue;
    }
    if (!inString) out += ch;
  }
  return out;
}

function hasExternalWorkbookLink(unquoted: string): boolean {
  if (/\[[^\]]+\]/.test(unquoted)) return true;
  if (/\\\\|https?:\/\/|file:\/\/|ftp:\/\//i.test(unquoted)) return true;
  if (/\|/.test(unquoted)) return true;
  return false;
}

function maxParenDepth(unquoted: string): number {
  let depth = 0, max = 0;
  for (const ch of unquoted) {
    if (ch === '(') {
      depth++;
      if (depth > max) max = depth;
    } else if (ch === ')') {
      depth--;
      if (depth < 0) return -1;
    }
  }
  return depth === 0 ? max : -1;
}

function extractFunctionNames(unquoted: string): string[] {
  const names: string[] = [];
  const seen = new Set<string>();
  const re = /(?:_xlfn\.)?([A-Z][A-Z0-9_.]{0,63})\s*\(/gi;
  for (const match of unquoted.matchAll(re)) {
    const name = match[1].toUpperCase();
    if (!seen.has(name)) {
      seen.add(name);
      names.push(name);
    }
  }
  return names;
}

/**
 * Evaluate whether an OOXML formula is safe and supported for local preservation,
 * or must downgrade to its cached value (or be rejected if uncached).
 */
export function evaluateFormulaSecurity(
  rawFormula: string,
  options: { hasCachedValue: boolean }
): FormulaSecurityDecision {
  const trimmed = rawFormula.trim();
  const normalized = trimmed.startsWith('=') ? trimmed.slice(1).trim() : trimmed;
  if (!normalized) {
    return options.hasCachedValue
      ? { mode: 'downgrade-to-value', reason: '空公式已降级为缓存值', functionNames: [] }
      : { mode: 'reject', reason: '公式为空且缺少缓存值', functionNames: [] };
  }
  if (normalized.length > MAX_FORMULA_LENGTH) {
    return options.hasCachedValue
      ? { mode: 'downgrade-to-value', reason: '公式超过长度上限，已降级为缓存值', functionNames: [] }
      : { mode: 'reject', reason: '公式超过长度上限且缺少缓存值', functionNames: [] };
  }

  const unquoted = stripQuotedStrings(normalized);
  const depth = maxParenDepth(unquoted);
  if (depth < 0 || depth > MAX_PAREN_DEPTH) {
    return options.hasCachedValue
      ? { mode: 'downgrade-to-value', reason: '公式括号不匹配或嵌套过深，已降级为缓存值', functionNames: [] }
      : { mode: 'reject', reason: '公式语法无效且缺少缓存值', functionNames: [] };
  }

  const functionNames = extractFunctionNames(unquoted);
  if (hasExternalWorkbookLink(unquoted) || hasExternalWorkbookLink(normalized)) {
    return options.hasCachedValue
      ? { mode: 'downgrade-to-value', reason: '检测到外部工作簿链接、网络路径或 DDE，已安全降级为缓存值', functionNames }
      : { mode: 'reject', reason: '禁止导入无缓存值的外部链接或 DDE 公式', functionNames };
  }

  for (const fn of functionNames) {
    if (BLOCKED_FUNCTIONS.has(fn)) {
      return options.hasCachedValue
        ? { mode: 'downgrade-to-value', reason: `高风险函数 ${fn} 已安全降级为缓存值`, functionNames }
        : { mode: 'reject', reason: `禁止导入无缓存值的高风险函数 ${fn}`, functionNames };
    }
    if (!SAFE_LOCAL_FUNCTIONS.has(fn)) {
      return options.hasCachedValue
        ? { mode: 'downgrade-to-value', reason: `未收录函数 ${fn} 已降级为缓存值`, functionNames }
        : { mode: 'reject', reason: `未收录函数 ${fn} 缺少缓存值，未导入`, functionNames };
    }
  }

  return { mode: 'preserve', formula: `=${normalized}`, functionNames };
}

export function colLettersToIndex(letters: string): number {
  let index = 0;
  for (let i = 0; i < letters.length; i++) {
    index = index * 26 + (letters.charCodeAt(i) - 64);
  }
  return index - 1;
}

export function indexToColLetters(index: number): string {
  if (!Number.isInteger(index) || index < 0) throw new Error('列索引超出公式范围');
  return (index >= 26 ? indexToColLetters(Math.floor(index / 26) - 1) : '') + String.fromCharCode(65 + (index % 26));
}

export function parseA1Address(ref: string): { row: number; col: number } {
  const match = /^([A-Z]{1,3})([1-9]\d{0,6})$/.exec(ref.trim().toUpperCase());
  if (!match) throw new Error(`无效单元格地址：${ref}`);
  return { row: Number(match[2]) - 1, col: colLettersToIndex(match[1]) };
}

export function parseA1Range(rangeRef: string): { startRow: number; endRow: number; startCol: number; endCol: number } {
  const [left, right] = rangeRef.split(':');
  const start = parseA1Address(left);
  const end = right ? parseA1Address(right) : start;
  return {
    startRow: Math.min(start.row, end.row),
    endRow: Math.max(start.row, end.row),
    startCol: Math.min(start.col, end.col),
    endCol: Math.max(start.col, end.col),
  };
}

/**
 * Expand an OOXML shared formula from its master cell to a target cell,
 * shifting relative row/column coordinates while keeping `$` anchors and string literals intact.
 */
export function expandSharedFormula(
  master: SharedFormulaMaster,
  targetRow: number,
  targetCol: number,
  limits: { maxRows?: number; maxCols?: number } = {}
): string {
  const maxRows = limits.maxRows ?? 50000;
  const maxCols = limits.maxCols ?? 256;
  if (master.range) {
    const r = master.range;
    if (targetRow < r.startRow || targetRow > r.endRow || targetCol < r.startCol || targetCol > r.endCol) {
      throw new Error('共享公式目标单元格超出主公式范围');
    }
  }

  const deltaRow = targetRow - master.baseRow;
  const deltaCol = targetCol - master.baseCol;
  const body = master.formula.startsWith('=') ? master.formula : `=${master.formula}`;
  let out = '';
  let i = 0;

  while (i < body.length) {
    const ch = body[i];
    if (ch === '"' || ch === "'") {
      // Skip double-quoted string literals (`"Q1!A1"`) and single-quoted sheet names (`'Q1'!A1`, `'Bob''s'!B2`) verbatim.
      const quote = ch;
      const start = i++;
      while (i < body.length) {
        if (body[i] === quote) {
          i++;
          if (body[i] === quote) i++;
          else break;
        } else i++;
      }
      out += body.slice(start, i);
      continue;
    }

    const rest = body.slice(i);
    const prev = i > 0 ? body[i - 1] : '';
    // Unquoted sheet prefixes (`Q1!A1`, `Sheet1:Sheet3!A1`) end with `!` and must never shift as cell references.
    const sheetPrefixMatch = !/[A-Z0-9_]/i.test(prev) ? /^([A-Z0-9_.:]+!)/i.exec(rest) : null;
    if (sheetPrefixMatch) {
      out += sheetPrefixMatch[1];
      i += sheetPrefixMatch[1].length;
      continue;
    }

    const refMatch = /^(\$?)([A-Z]{1,3})(\$?)([1-9]\d{0,6})(?!\s*\(|[A-Z0-9_!])/i.exec(rest);
    if (refMatch && !/[A-Z0-9_]/i.test(prev)) {
      const [, absCol, colStr, absRow, rowStr] = refMatch;
      const col = colLettersToIndex(colStr.toUpperCase());
      const row = Number(rowStr) - 1;
      const nextCol = absCol ? col : col + deltaCol;
      const nextRow = absRow ? row : row + deltaRow;
      if (nextCol < 0 || nextCol >= maxCols || nextRow < 0 || nextRow >= maxRows) {
        throw new Error('共享公式展开后单元格引用越界');
      }
      out += `${absCol}${indexToColLetters(nextCol)}${absRow}${nextRow + 1}`;
      i += refMatch[0].length;
      continue;
    }

    out += ch;
    i++;
  }

  return out;
}
