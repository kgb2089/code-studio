/** 문자열, 백틱, 주석과 정규식을 건너뛰며 괄호만 센다. 여러 줄 백틱 안의 줄은 글의 일부라 손대지 않는다. */
export function formatJavaScript(code: string, tabSize: number): string {
  const unit = ' '.repeat(tabSize), out: string[] = [], opened: { ch: string; depth: number }[] = [];
  // 지금 들어 있는 것: 백틱 글은 'text', 그 안의 ${ }은 괄호 묶음에 '$'로 넣는다.
  let mode: 'code' | 'text' | 'comment' = 'code', blank = 0, before = '';
  code.replace(/\r\n/g, '\n').split('\n').forEach(raw => {
    const started = mode, trimmed = raw.trim();
    if (started === 'code' && !trimmed) { if (++blank <= 1) out.push(''); return; }
    blank = 0;
    const line = started === 'text' ? raw : trimmed;
    const lead = started === 'code' ? /^[)\]}]*/.exec(line)![0].length : 0;
    // 닫는 괄호로 시작하면 짝이 열린 줄에, 아니면 마지막으로 열린 줄보다 한 단계 안쪽에 맞춘다.
    const pair = lead ? opened[Math.max(0, opened.length - lead)] : undefined, last = opened[opened.length - 1];
    let depth = lead ? pair?.depth ?? 0 : last ? last.depth + 1 : 0;
    if (/^(?:case\b.*:|default\s*:)/.test(trimmed) && last?.ch === '{') depth = Math.max(0, depth - 1);
    if (/^(?:\.(?!\.)|\?\.)/.test(trimmed)) depth++;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i], next = line[i + 1];
      if (mode === 'comment') { if (ch === '*' && next === '/') { mode = 'code'; i++; } continue; }
      if (mode === 'text') { if (ch === '\\') i++; else if (ch === '`') { mode = 'code'; before = '`'; } else if (ch === '$' && next === '{') { opened.push({ ch: '$', depth }); mode = 'code'; before = '{'; i++; } continue; }
      if (/\s/.test(ch)) continue;
      if (ch === '/' && next === '/') break;
      if (ch === '/' && next === '*') { mode = 'comment'; i++; continue; }
      if (ch === '`') { mode = 'text'; continue; }
      if (ch === '"' || ch === "'") { for (i++; i < line.length && line[i] !== ch; i++) if (line[i] === '\\') i++; before = ch; continue; }
      if (ch === '/' && (/^$|[(,=:[!&|?{};+\-*%<>~^]/.test(before) || /(?:^|\W)(?:return|typeof|case|of|in|delete|void|throw|new)\s*$/.test(line.slice(0, i)))) {
        let inSet = false; for (i++; i < line.length && (inSet || line[i] !== '/'); i++) { if (line[i] === '\\') i++; else if (line[i] === '[') inSet = true; else if (line[i] === ']') inSet = false; }
        before = '/'; continue;
      }
      if ('([{'.includes(ch)) opened.push({ ch, depth });
      else if (')]}'.includes(ch)) { if (opened.pop()?.ch === '$' && ch === '}') mode = 'text'; }
      before = ch;
    }
    out.push(started === 'text' ? raw : unit.repeat(depth) + (started === 'comment' && trimmed.startsWith('*') ? ' ' : '') + (mode === 'text' ? raw.replace(/^\s+/, '') : trimmed));
  });
  return out.join('\n').trimEnd() + '\n';
}
