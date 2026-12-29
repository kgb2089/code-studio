import type { StudyLanguage as Language } from '../../types/ide';

/** 칸이나 노드의 뜻. 화면은 색과 함께 글자로도 알려 준다. */
export type LabTone = 'active' | 'seen' | 'good' | 'bad' | 'muted';

export interface LabCell { label?: string; text: string; tone?: LabTone; note?: string }
export interface LabRow { label: string; cells: LabCell[]; tone?: LabTone }
export interface LabTreeNode { id: number; text: string; sub?: string; left?: number; right?: number; tone?: LabTone }
export interface LabEdge { u: number; v: number; text: string; tone?: LabTone }

/** 한 단계의 그림. 실습마다 필요한 것만 채운다. */
export interface LabView {
  /** 번호가 붙은 배열 */
  arrays?: { title: string; cells: LabCell[] }[];
  /** 칸마다 길이가 다른 목록 */
  lists?: { title: string; rows: LabRow[] };
  tree?: { title: string; root?: number; nodes: LabTreeNode[] };
  graph?: { nodes: { id: number; tone?: LabTone; group?: string }[]; edges: LabEdge[] };
  table?: { title: string; corner: string; columns: string[]; rows: LabRow[] };
  facts?: [name: string, value: string][];
}

export interface LabQuestion { question: string; options: string[]; answer: number }

export interface LabStep {
  text: string;
  view: LabView;
  /** 다음 단계에서 일어날 일을 묻는다. */
  ask?: LabQuestion;
}

export interface LabRun {
  steps: LabStep[];
  /** 실제 프로그램이 출력해야 하는 줄 */
  output: string[];
}

export interface LabComparison {
  title: string;
  columns: string[];
  rows: { mode: string; values: string[] }[];
  note: string;
}

export interface DeepLab<T = unknown> {
  id: string;
  title: string;
  intro: string[];
  inputLabel: string;
  inputHint: string;
  /** 고를 수 있는 예. 첫 번째가 처음 입력이다. */
  examples: { label: string; value: string }[];
  modes: { id: string; label: string; note: string }[];
  /** 잘못된 입력이면 까닭을 돌려준다. */
  parse(raw: string): T | string;
  build(input: T, mode: string): LabRun;
  code(input: T, mode: string, lang: Language): string;
  compare?(input: T): LabComparison;
}

/** 답이 섞이도록 작은 값부터 늘어놓는다. 같은 보기는 하나만 남긴다. */
export function choices(question: string, answer: string, others: string[]): LabQuestion {
  const options = [...new Set([answer, ...others])].slice(0, 3).sort((a, b) => a.localeCompare(b, 'ko', { numeric: true }));
  return { question, options, answer: options.indexOf(answer) };
}

/** 프로그램의 출력이 실습의 결과와 한 줄도 다르지 않은지 확인한다. */
export const sameOutput = (stdout: string, expected: readonly string[]) =>
  stdout.replace(/\r\n/g, '\n').split('\n').map(line => line.trimEnd()).join('\n').trim() === expected.join('\n').trim();
