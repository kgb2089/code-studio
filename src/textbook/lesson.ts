import type { ConceptGuide } from '../learning/guides/types';
import type { AlgoStep, LearningTopic } from '../types/learning';
import type { Language } from '../types/ide';
import type { NewBlock } from './records';

/** 학습 주제의 설명과 예제 코드를 교재의 조각으로 옮긴다. */
export function lessonBlocks(topic: LearningTopic, guide: ConceptGuide | undefined, code: string, language: Language): NewBlock[] {
  const { best, average, worst, space } = topic.complexity;
  const text = [`# ${topic.title}`, topic.summary, topic.concept.map(line => '- ' + line).join('\n'),
    ...(guide ? [`## ${guide.easy.title}`, guide.easy.text.join('\n\n'), '## 용어', guide.terms.map(({ word, means }) => `- **${word}** — ${means}`).join('\n')] : []),
    '## 효율', [best && `- 최선 시간: ${best}`, `- 평균 시간: ${average}`, `- 최악 시간: ${worst}`, `- 공간: ${space}`].filter(Boolean).join('\n')].join('\n\n');
  return [{ type: 'text', text }, { type: 'code', language, name: topic.title, code }];
}

/** 그림을 언제나 흰 종이에 어울리는 밝은 색으로 그린다. */
const light = { '--bg-root': '#f8fafc', '--bg-panel': '#f1f5f9', '--bg-surface': '#ffffff', '--bg-elevated': '#e2e8f0', '--bg-hover': '#cbd5e1', '--border-subtle': '#e2e8f0', '--border-strong': '#cbd5e1', '--text-primary': '#0f172a', '--text-secondary': '#475569', '--text-muted': '#64748b' };
const looks = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-dasharray', 'stroke-opacity', 'stroke-linecap', 'opacity', 'font-family', 'font-size', 'font-weight', 'text-anchor', 'dominant-baseline'];
/** 화면의 SVG 그림을 PNG로 바꾼다. 모양을 정한 CSS는 그림 안에 옮겨 적는다. */
export async function pictureOf(svg: SVGSVGElement): Promise<string> {
  const width = Number(svg.getAttribute('width')) || svg.clientWidth, height = Number(svg.getAttribute('height')) || svg.clientHeight, scale = Math.min(2, 1600 / width);
  const place = document.createElement('div'), copy = svg.cloneNode(true) as SVGSVGElement;
  Object.assign(place.style, { position: 'fixed', left: '-9999px', top: '0', color: light['--text-primary'] });
  for (const [name, value] of Object.entries(light)) place.style.setProperty(name, value);
  place.append(copy); document.body.append(place);
  try {
    for (const element of [copy, ...copy.querySelectorAll<SVGElement>('*')]) {
      const style = getComputedStyle(element);
      element.setAttribute('style', looks.map(name => `${name}:${style.getPropertyValue(name).replace(/"/g, "'")}`).join(';'));
      element.removeAttribute('class');
    }
  } finally { place.remove(); }
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  if (!copy.getAttribute('viewBox')) copy.setAttribute('viewBox', `0 0 ${width} ${height}`);
  copy.setAttribute('width', String(width * scale)); copy.setAttribute('height', String(height * scale));
  const image = new Image();
  image.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(new XMLSerializer().serializeToString(copy));
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(width * scale); canvas.height = Math.round(height * scale);
  const pen = canvas.getContext('2d')!;
  pen.fillStyle = 'white'; pen.fillRect(0, 0, canvas.width, canvas.height); pen.drawImage(image, 0, 0);
  return canvas.toDataURL('image/png');
}
/** 배낭 문제처럼 표로 그린 단계는 글자 표로 옮긴다. */
function tableText(rows: number[][], active: unknown) {
  const [r, c] = Array.isArray(active) ? active as number[] : [-1, -1], cells = [['', ...rows[0].map((_, i) => String(i))], ...rows.map((row, i) => [String(i), ...row.map((value, j) => i === r && j === c ? `[${value}]` : String(value))])];
  const wide = Math.max(...cells.flat().map(text => text.length));
  return cells.map(row => row.map(text => text.padStart(wide)).join(' ')).join('\n');
}
/** 재귀는 화면에서 상자로 그린다. 열린 호출을 바깥부터 한 줄씩 적는다. */
function callText(frames: { id: number; label: string; status: string; result?: number; left?: number }[]) {
  return frames.map(({ id, label, status, result, left }, depth) => `${'  '.repeat(depth)}#${id} ${label} · ${result !== undefined ? `${result} 반환` : status === 'base' ? '더 부르지 않고 답을 정함' : left !== undefined ? `왼쪽 값 ${left}, 오른쪽을 기다림` : '안쪽 호출을 기다림'}`).join('\n');
}
/** 지금 보는 단계의 그림. SVG로 그리지 않는 표와 재귀는 글자로 담는다. */
export async function stepBlocks(topic: LearningTopic, step: AlgoStep, index: number, count: number, svg: SVGSVGElement | null | undefined): Promise<NewBlock[]> {
  const caption = `${topic.title} · ${index + 1}/${count}단계 · ${step.description}`, { dp, activeCell, frames } = step.state;
  const drawn = Array.isArray(dp) && Array.isArray(dp[0]) ? tableText(dp as number[][], activeCell) : topic.visualKind === 'recursion' && Array.isArray(frames) ? callText(frames as Parameters<typeof callText>[0]) || '모든 호출이 끝났습니다.' : undefined;
  if (drawn !== undefined) return [{ type: 'text', text: `**${topic.title}** · ${index + 1}/${count}단계\n\n${step.description}\n\n\`\`\`\n${drawn}\n\`\`\`` }];
  if (!svg) throw new Error('담을 그림이 없습니다.');
  return [{ type: 'figure', image: await pictureOf(svg), caption }];
}
