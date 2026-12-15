import { escapeHtml } from './format.js';

const SQL_KEYWORDS = new Set([
  'SELECT', 'FROM', 'WHERE', 'AND', 'OR', 'NOT', 'IN', 'IS', 'NULL', 'AS', 'ON', 'JOIN', 'LEFT', 'RIGHT', 'INNER', 'OUTER', 'FULL',
  'GROUP', 'BY', 'ORDER', 'HAVING', 'LIMIT', 'OFFSET', 'UNION', 'ALL', 'DISTINCT', 'CASE', 'WHEN', 'THEN', 'ELSE', 'END',
  'WITH', 'ASC', 'DESC', 'BETWEEN', 'LIKE', 'EXISTS', 'OVER', 'PARTITION', 'ROWS', 'RANGE', 'PRECEDING', 'FOLLOWING', 'CURRENT', 'ROW',
  'CAST', 'COALESCE', 'COUNT', 'SUM', 'AVG', 'MIN', 'MAX', 'ROUND', 'DATE', 'INTERVAL', 'TRUE', 'FALSE', 'INTERSECT', 'EXCEPT',
  'CREATE', 'VIEW', 'INSERT', 'INTO', 'VALUES', 'UPDATE', 'SET', 'DELETE', 'TABLE', 'IF', 'RECURSIVE', 'LATERAL',
]);

/** Small SQL highlighter. It tokenises raw code first, then escapes every token. */
export function highlightSql(sql) {
  const source = String(sql ?? '');
  const pattern = /(--[^\n]*|\/\*[\s\S]*?\*\/)|('(?:''|[^'])*')|(\b\d+(?:\.\d+)?\b)|([A-Za-z_][A-Za-z0-9_]*)/g;
  let output = '';
  let last = 0;
  let match;
  while ((match = pattern.exec(source))) {
    output += escapeHtml(source.slice(last, match.index));
    const [token, comment, string, number, word] = match;
    if (comment) output += `<span class="dr-tok-comment">${escapeHtml(token)}</span>`;
    else if (string) output += `<span class="dr-tok-string">${escapeHtml(token)}</span>`;
    else if (number) output += `<span class="dr-tok-number">${escapeHtml(token)}</span>`;
    else if (word && SQL_KEYWORDS.has(word.toUpperCase())) output += `<span class="dr-tok-keyword">${escapeHtml(token)}</span>`;
    else output += escapeHtml(token);
    last = match.index + token.length;
  }
  output += escapeHtml(source.slice(last));
  return output;
}

