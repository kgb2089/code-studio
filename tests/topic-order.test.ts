import { describe, expect, it } from 'vitest';
import { ALGORITHM_TOPICS, ALL_LEARNING_TOPICS, DATA_STRUCTURE_TOPICS } from '../src/learning';
import { ALGORITHM_TOPICS as algorithms } from '../src/learning/algorithms';
import { DATA_STRUCTURE_TOPICS as structures } from '../src/learning/dataStructures';
import { csSubjects, csTopics, loadCs } from '../src/learning/cs/subjects';
import { grammarTopics, languageOf, partnerOf } from '../src/learning/grammar/topics';

const ids = ALL_LEARNING_TOPICS.map(topic => topic.id), before = (list: readonly string[], ...pair: string[]) => { const at = pair.map(id => list.indexOf(id)); expect(at.every(place => place >= 0), pair.join()).toBe(true); expect(at, pair.join()).toEqual([...at].sort((a, b) => a - b)); };
describe('배우는 차례', () => {
  it('주제를 빠뜨리거나 겹치지 않는다', () => { for (const [now, all] of [[DATA_STRUCTURE_TOPICS, structures], [ALGORITHM_TOPICS, algorithms]] as const) { expect(now.every(Boolean)).toBe(true); expect(now.map(topic => topic.id).sort()).toEqual(all.map(topic => topic.id).sort()); } expect(new Set(ids).size).toBe(34); expect(csTopics).toHaveLength(96); expect(new Set(csTopics.map(topic => topic.id)).size).toBe(96); });
  it('자료구조와 알고리즘은 앞의 것을 알아야 읽을 수 있는 것을 뒤에 둔다', () => {
    before(ids, 'ds-array', 'ds-linked-list', 'ds-doubly-linked-list'); before(ids, 'ds-stack', 'ds-queue', 'ds-circular-queue'); before(ids, 'ds-linked-list', 'ds-hash-table'); before(ids, 'ds-binary-tree', 'ds-bst', 'ds-heap');
    before(ids, 'algo-insertion-sort', 'algo-shell-sort'); before(ids, 'algo-recursion', 'algo-merge-sort', 'algo-quick-sort'); before(ids, 'algo-recursion', 'algo-dfs', 'algo-backtracking', 'algo-branch-and-bound'); before(ids, 'algo-greedy', 'algo-huffman'); before(ids, 'algo-greedy', 'algo-dijkstra'); before(ids, 'algo-dijkstra', 'algo-floyd-warshall'); before(ids, 'algo-dp', 'algo-floyd-warshall'); before(ids, 'ds-heap', 'algo-heap-sort'); before(ids, 'ds-queue', 'algo-bfs');
  });
  it('CS 이론의 과목과 주제', () => {
    expect(csSubjects.map(subject => subject.title)).toEqual(['이산구조', '컴퓨터 구조', '프로그래밍 언어론', '시스템 프로그래밍', '운영체제', '네트워크', '데이터베이스', '소프트웨어공학', '인공지능', '정보통신윤리', '정보교과교육론']);
    const topics = csTopics.map(topic => topic.id); before(topics, 'OS-07', 'OS-01', 'OS-02'); before(topics, 'OS-03', 'OS-08'); before(topics, 'OS-04', 'OS-05', 'OS-09'); before(topics, 'CA-01', 'CA-07', 'CA-03', 'CA-08', 'CA-09'); before(topics, 'CA-04', 'CA-10', 'CA-11', 'CA-05'); before(topics, 'NW-01', 'NW-07', 'NW-08', 'NW-02', 'NW-09', 'NW-05', 'NW-03', 'NW-04'); before(topics, 'DB-01', 'DB-02', 'DB-08'); before(topics, 'DB-07', 'DB-03'); before(topics, 'DB-04', 'DB-05');
  });
  it('문법의 짝은 서로를 가리키고 언어가 다르다', () => { const paired = grammarTopics.filter(topic => partnerOf(topic.id)); expect(paired).toHaveLength(16); for (const { id } of paired) { const other = partnerOf(id)!; expect(partnerOf(other)).toBe(id); expect(languageOf(other)).not.toBe(languageOf(id)); expect(grammarTopics.some(topic => topic.id === other)).toBe(true); } expect(partnerOf('C-09')).toBeUndefined(); });
});

describe('옛 기출에서 찾은 빈칸', async () => {
  const [pipe, subnet] = await Promise.all(['CA-05', 'NW-02'].map(loadCs)), part = (content: typeof pipe, word: string) => content.parts.find(each => each.title.includes(word))!;
  const answers = (content: typeof pipe, id: string) => { const question = content.questions.find(each => each.id === id)!; return question.form === 'fill' ? question.blanks.map(blank => blank[0]) : question.form === 'word' ? question.answers : []; };
  it('단일 사이클은 가장 긴 명령어에, 파이프라인은 가장 긴 단계에 맞춘다', () => {
    const time = (rows: number[][], count: number) => { const long = Math.max(...rows.map(row => row.reduce((a, b) => a + b))), step = Math.max(...rows.flat()); return [long, long * count, step, step * (5 + count - 1)]; };
    const { table, text } = part(pipe, '클록 하나를'), rows = table!.rows.map(row => row.slice(1, 6).map(Number)); expect(table!.rows.map(row => Number(row[6]))).toEqual(rows.map(row => row.reduce((a, b) => a + b)));
    const [, single, , over] = time(rows, 3); expect(text[1]).toContain(`${single}ns`); expect(text[1]).toContain(`${over}ns`); expect(answers(pipe, 'CA-0512').map(Number)).toEqual(time([[25, 15, 20, 25, 10]], 4));
  });
  const number = (address: string) => address.split('.').reduce((sum, each) => sum * 256 + Number(each), 0), dotted = (value: number) => [24, 16, 8, 0].map(shift => Math.floor(value / 2 ** shift) % 256).join('.');
  /** 큰 것부터 앞에서 차례로 알맞은 덩어리를 준다. */
  const share = (start: string, hosts: number[]) => { let at = number(start); return hosts.map(host => { let bits = 0; while (2 ** bits < host + 2) bits++; expect(at % 2 ** bits).toBe(0); const block = `${dotted(at)}/${32 - bits}`; at += 2 ** bits; return block; }); };
  it('필요한 만큼 다르게 자른 주소', () => {
    expect(part(subnet, '큰 것부터').table!.rows.map(row => row[3])).toEqual(share('192.168.5.0', [60, 25, 10])); expect(answers(subnet, 'NW-0212')).toEqual(share('10.8.3.0', [110, 40, 12]).slice(1));
  });
  it('묶은 한 줄은 묶기 전의 네트워크와 꼭 같은 주소를 가리킨다', () => {
    const covers = (line: string, first: string, count: number) => { const [address, size] = line.split('/'), start = number(address), length = 2 ** (32 - Number(size)); expect(start % length).toBe(0); expect([start, length]).toEqual([number(first), count * 256]); };
    covers('172.20.8.0/22', '172.20.8.0', 4); expect(part(subnet, '한 줄로').text[1]).toContain('172.20.8.0/22'); covers(answers(subnet, 'NW-0213')[0], '172.30.16.0', 8);
    for (const [value, bits] of part(subnet, '한 줄로').table!.rows) expect(parseInt(bits.replace(' ', ''), 2)).toBe(Number(value));
  });
});
