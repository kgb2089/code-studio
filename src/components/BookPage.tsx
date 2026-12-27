import { createElement, memo, useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import { paperWidth } from '../textbook/ink';
import { blockNode, sheetNode, type Node } from '../textbook/page';
import type { Block } from '../textbook/records';
import '../textbook/page.css';

const attrName = (name: string) => name.startsWith('aria-') ? name : name.replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase());
/** 내보낸 파일과 같은 조각을 화면에 그린다. HTML 글자를 넣지 않고 요소를 만든다. */
function draw(node: Node, key: number): ReactNode {
  if (typeof node === 'string') return node;
  const attrs = Object.fromEntries(Object.entries(node.attrs ?? {}).map(([name, value]) => [attrName(name), value]));
  return createElement(node.tag, { key, className: node.cls, ...attrs }, ...node.children.length ? [node.children.map(draw)] : []);
}
/** 종이의 폭은 그대로 두고 화면에 맞게 크기만 바꾼다. 휴대폰에서는 0.6배보다 작게 하지 않고 옆으로 넘긴다. */
export const SheetView = memo(function SheetView({ block, writing }: { block: Block; writing?: boolean }) {
  const frame = useRef<HTMLDivElement>(null), page = useRef<HTMLDivElement>(null), [size, setSize] = useState({ scale: 1, height: 0 });
  useLayoutEffect(() => {
    const fit = () => {
      const wide = frame.current?.clientWidth, height = page.current?.offsetHeight ?? 0, scale = wide ? Math.max(0.6, Math.min(1.2, wide / paperWidth)) : 1;
      setSize(old => old.scale === scale && old.height === height ? old : { scale, height });
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(fit);
    watch.observe(frame.current!); watch.observe(page.current!);
    return () => watch.disconnect();
  }, []);
  // 종이는 크기를 바꾸기 전의 폭으로 자리를 차지한다. 줄인 크기의 틀로 감싸 빈 곳까지 밀리지 않게 한다.
  return <div ref={frame} className="bk-inked ink-frame"><div className="ink-fit" style={size.height ? { width: paperWidth * size.scale, height: Math.ceil(size.height * size.scale) } : undefined}>
    <div ref={page} className="ink-scale" data-ink={writing ? block.id : undefined} style={{ width: paperWidth, transform: size.scale === 1 ? undefined : `scale(${size.scale})` }}>
      {draw(sheetNode(block), 0)}{writing && <svg className="bk-ink" aria-hidden><path data-live="" /></svg>}</div></div></div>;
});
export const BlockView = ({ block }: { block: Block }) => block.ink?.length || block.type === 'sheet' ? <SheetView block={block} /> : <>{draw(blockNode(block), 0)}</>;
