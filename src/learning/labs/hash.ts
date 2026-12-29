import type { StudyLanguage as Language } from '../../types/ide';
import { choices, type DeepLab, type LabRun, type LabStep, type LabTone } from './types';

export interface HashOp { kind: 'insert' | 'find' | 'remove'; key: number }
export interface HashInput { size: number; ops: HashOp[] }
type Method = 'chain' | 'linear' | 'quadratic' | 'double';

const sign = { insert: '+', find: '?', remove: '-' } as const;
const verb = { insert: '넣기', find: '찾기', remove: '지우기' } as const;

function parse(raw: string): HashInput | string {
  const match = /^\s*size\s+(\d+)\s*\|(.*)$/i.exec(raw);
  if (!match) return 'size 7 | 15, 22, ?22, -15처럼 칸 수와 할 일을 |로 나눠 적으세요.';
  const size = Number(match[1]);
  if (size < 3 || size > 13) return '칸 수는 3~13 사이로 적으세요.';
  const ops: HashOp[] = [];
  for (const token of match[2].split(',').map(text => text.trim())) {
    const op = /^([?-]?)\s*(\d{1,4})$/.exec(token);
    if (!op) return `${token || '빈 항목'}을(를) 읽을 수 없습니다. 0~9999의 숫자, 찾기 ?, 지우기 -만 쓸 수 있습니다.`;
    ops.push({ kind: op[1] === '?' ? 'find' : op[1] === '-' ? 'remove' : 'insert', key: Number(op[2]) });
  }
  return ops.length > 16 ? '할 일은 16개까지 적을 수 있습니다.' : { size, ops };
}

/** i번째로 살펴볼 칸 */
export function probe(method: Exclude<Method, 'chain'>, key: number, i: number, size: number) {
  return (key % size + (method === 'linear' ? i : method === 'quadratic' ? i * i : i * (1 + key % (size - 1)))) % size;
}
const formula = {
  linear: (key: number, i: number, size: number) => `(${key % size} + ${i}) % ${size}`,
  quadratic: (key: number, i: number, size: number) => `(${key % size} + ${i}×${i}) % ${size}`,
  double: (key: number, i: number, size: number) => `(${key % size} + ${i}×${1 + key % (size - 1)}) % ${size}`,
};

/** 할 일마다 살펴본 횟수도 함께 돌려준다. */
export function runHash({ size, ops }: HashInput, method: Method): LabRun & { looks: { op: HashOp; count: number; failed: boolean }[] } {
  const steps: LabStep[] = [];
  const output: string[] = [];
  const looks: { op: HashOp; count: number; failed: boolean }[] = [];
  let stored = 0;
  const facts = (count: number): [string, string][] => [['들어 있는 키', `${stored}개`], ['적재율', `${stored} / ${size} = ${(stored / size).toFixed(2)}`], ['이번에 살펴본 횟수', `${count}번`]];
  const near = (at: number) => [String((at + 1) % size), String((at + size - 1) % size), String((at + 2) % size)].map(text => text + '번');
  const hashText = (key: number) => `${key} % ${size} = ${key % size}`;

  if (method === 'chain') {
    const buckets: number[][] = Array.from({ length: size }, () => []);
    const record = (text: string, count: number, bucket?: number, at = -1, tone: LabTone = 'active') => steps.push({ text, view: {
      lists: { title: '칸마다 이어진 키', rows: buckets.map((keys, i) => ({ label: `${i}번`, tone: i === bucket ? 'active' : undefined,
        cells: keys.map((key, j) => ({ text: String(key), tone: i !== bucket ? undefined : j === at ? tone : j < at ? 'seen' : undefined })) })) },
      facts: facts(count) } });
    record('비어 있는 표에서 시작합니다. 같은 칸에 배정된 키는 한 줄로 잇습니다.', 0);
    for (const op of ops) {
      const { kind, key } = op;
      const bucket = key % size, keys = buckets[bucket];
      steps[steps.length - 1].ask = choices(`${key} ${verb[kind]} · 몇 번 칸을 볼까요?`, bucket + '번', near(bucket));
      record(`${key} ${verb[kind]} · ${hashText(key)}번 칸으로 갑니다. ${keys.length ? `이 칸에는 이미 ${keys.length}개가 있습니다.` : '비어 있습니다.'}`, 0, bucket);
      let count = 0, at = -1;
      for (let i = 0; i < keys.length; i++) {
        count++;
        const hit = keys[i] === key;
        record(`${i + 1}번째 키 ${keys[i]}와(과) 비교합니다. ${hit ? '찾았습니다.' : '다르므로 다음 키를 봅니다.'}`, count, bucket, i, hit ? 'good' : 'active');
        if (hit) { at = i; break; }
      }
      let result: string;
      if (kind === 'insert') {
        if (at >= 0) result = 'exists';
        else { keys.push(key); stored++; at = keys.length - 1; result = 'added'; }
      } else if (kind === 'find') result = at >= 0 ? 'found' : 'missing';
      else if (at >= 0) { keys.splice(at, 1); stored--; result = 'removed'; }
      else result = 'missing';
      const told = { exists: '이미 있는 키라 다시 넣지 않습니다.', added: '줄의 끝에 넣었습니다.', found: `${count}번 비교해 찾았습니다.`,
        missing: `${count}번 비교했지만 없습니다.`, removed: '줄에서 뺐습니다. 다른 칸에는 영향이 없습니다.' }[result]!;
      record(`${key} · ${told}`, count, bucket, result === 'removed' ? -1 : at, 'good');
      output.push(`${sign[kind]}${key} bucket ${bucket} compare ${count} ${result}`);
      looks.push({ op, count, failed: result === 'missing' });
    }
    output.push('table ' + buckets.map((keys, i) => `${i}:${keys.join(',') || '.'}`).join(' '));
    return { steps, output, looks };
  }

  const table: (number | 'gone' | undefined)[] = Array(size).fill(undefined);
  const record = (text: string, path: number[], tone: LabTone = 'active') => steps.push({ text, view: {
    arrays: [{ title: '해시 테이블', cells: table.map((value, i) => ({ label: String(i), text: value === undefined ? '' : value === 'gone' ? '삭제' : String(value),
      tone: i === path[path.length - 1] ? tone : path.includes(i) ? 'seen' : value === 'gone' ? 'muted' : undefined,
      note: path.includes(i) ? path.map((p, k) => p === i ? k + 1 : 0).filter(Boolean).join('·') + '째' : undefined })) }],
    facts: facts(path.length) } });
  record('비어 있는 표에서 시작합니다. 배정된 칸이 차 있으면 정해진 규칙으로 다음 칸을 봅니다.', []);
  for (const op of ops) {
    const { kind, key } = op;
    const path: number[] = [];
    let free = -1, found = -1;
    steps[steps.length - 1].ask = choices(`${key} ${verb[kind]} · 몇 번 칸부터 볼까요?`, key % size + '번', near(key % size));
    for (let i = 0; i < size; i++) {
      const at = probe(method, key, i, size);
      const value = table[at];
      path.push(at);
      const where = i ? `${formula[method](key, i, size)} = ${at}번 칸을 봅니다.` : `${key} ${verb[kind]} · ${hashText(key)}번 칸부터 봅니다.`;
      if (value === undefined) { record(`${where} 비어 있으므로 더 볼 필요가 없습니다.`, path, 'good'); if (free < 0) free = at; break; }
      if (value === key) { record(`${where} ${key}이(가) 있습니다.`, path, 'good'); found = at; break; }
      if (value === 'gone') {
        if (free < 0) free = at;
        record(`${where} 삭제 표시가 있습니다. 뒤에 ${key}이(가) 있을 수 있으므로 멈추지 않습니다.`, path, 'seen');
      } else record(`${where} ${value}이(가) 차지하고 있습니다. 충돌입니다.`, path, 'bad');
      if (i + 1 < size) steps[steps.length - 1].ask = choices(`${key} · 다음에는 몇 번 칸을 볼까요?`, probe(method, key, i + 1, size) + '번', near(probe(method, key, i + 1, size)));
    }
    let result: string;
    if (kind === 'insert') {
      if (found >= 0) result = 'exists';
      else if (free < 0) result = 'full';
      else { table[free] = key; stored++; result = 'at ' + free; }
    } else if (kind === 'find') result = found >= 0 ? 'found' : 'missing';
    else if (found >= 0) { table[found] = 'gone'; stored--; result = 'removed'; }
    else result = 'missing';
    const told = result === 'exists' ? '이미 있는 키라 다시 넣지 않습니다.' : result === 'full' ? `${size}번 살펴봤지만 넣을 칸을 찾지 못했습니다.`
      : result === 'found' ? `${path.length}칸을 보고 찾았습니다.` : result === 'missing' ? `${path.length}칸을 보고 없다는 것을 확인했습니다.`
        : result === 'removed' ? '빈칸으로 되돌리지 않고 삭제 표시를 남깁니다. 비워 두면 뒤에 밀려난 키를 찾지 못합니다.'
          : `${free}번 칸에 넣었습니다.${free === path[path.length - 1] ? '' : ' 앞에서 본 삭제 표시를 다시 씁니다.'}`;
    record(`${key} · ${told}`, result.startsWith('at ') && free !== path[path.length - 1] ? [...path, free] : path, result === 'full' ? 'bad' : 'good');
    output.push(`${sign[kind]}${key} path ${path.join(' ')} ${result}`);
    looks.push({ op, count: path.length, failed: result === 'missing' });
  }
  output.push('table ' + table.map((value, i) => `${i}:${value === undefined ? '.' : value === 'gone' ? 'x' : value}`).join(' '));
  return { steps, output, looks };
}

const list = (values: (string | number)[]) => values.join(', ');

function code({ size, ops }: HashInput, method: string, lang: Language): string {
  if (lang === 'python') {
    const calls = `for op, key in [${list(ops.map(({ kind, key }) => `("${sign[kind]}", ${key})`))}]:`;
    if (method === 'chain') return `# 체이닝 · 같은 칸의 키를 리스트로 잇습니다.
SIZE = ${size}
buckets = [[] for _ in range(SIZE)]

${calls}
    bucket = key % SIZE
    keys = buckets[bucket]
    count = 0
    at = -1
    for i, other in enumerate(keys):
        count += 1
        if other == key:
            at = i
            break
    if op == "+":
        if at >= 0:
            result = "exists"
        else:
            keys.append(key)
            result = "added"
    elif op == "?":
        result = "found" if at >= 0 else "missing"
    elif at >= 0:
        keys.pop(at)
        result = "removed"
    else:
        result = "missing"
    print(f"{op}{key} bucket {bucket} compare {count} {result}")

print("table", *[f"{i}:{','.join(map(str, keys)) or '.'}" for i, keys in enumerate(buckets)])
`;
    const next = { linear: 'key % SIZE + i', quadratic: 'key % SIZE + i * i', double: 'key % SIZE + i * (1 + key % (SIZE - 1))' }[method];
    return `# ${{ linear: '선형 조사 · 바로 다음 칸을 차례로 봅니다.', quadratic: '이차 조사 · 1, 4, 9칸처럼 건너뛰며 봅니다.', double: '이중 해싱 · 키마다 건너뛰는 폭이 다릅니다.' }[method]}
SIZE = ${size}
EMPTY, GONE = None, "x"
table = [EMPTY] * SIZE

def probe(key, i):
    return (${next}) % SIZE

${calls}
    path = []
    free = found = -1
    for i in range(SIZE):
        at = probe(key, i)
        path.append(at)
        if table[at] is EMPTY:
            if free < 0:
                free = at
            break
        if table[at] == key:
            found = at
            break
        if table[at] == GONE and free < 0:
            free = at
    if op == "+":
        if found >= 0:
            result = "exists"
        elif free < 0:
            result = "full"
        else:
            table[free] = key
            result = f"at {free}"
    elif op == "?":
        result = "found" if found >= 0 else "missing"
    elif found >= 0:
        table[found] = GONE
        result = "removed"
    else:
        result = "missing"
    print(f"{op}{key} path", *path, result)

print("table", *[f"{i}:{'.' if v is EMPTY else v}" for i, v in enumerate(table)])
`;
  }
  const data = `char op[] = {${list(ops.map(({ kind }) => `'${sign[kind]}'`))}};
int keys[] = {${list(ops.map(({ key }) => key))}};`;
  if (method === 'chain') return `#include <stdio.h>
#include <stdlib.h>

#define SIZE ${size}
#define COUNT ${ops.length}

// 체이닝 · 같은 칸의 키를 연결 리스트로 잇습니다.
typedef struct Node {
    int key;
    struct Node *next;
} Node;

Node *buckets[SIZE];
${data}

int main(void) {
    for (int k = 0; k < COUNT; k++) {
        int key = keys[k];
        int bucket = key % SIZE;
        int count = 0;
        const char *result = "missing";
        Node **link = &buckets[bucket];
        while (*link != NULL) {
            count++;
            if ((*link)->key == key) {
                break;
            }
            link = &(*link)->next;
        }
        if (op[k] == '+') {
            if (*link != NULL) {
                result = "exists";
            } else {
                Node *node = malloc(sizeof(Node));
                node->key = key;
                node->next = NULL;
                *link = node;
                result = "added";
            }
        } else if (*link != NULL && op[k] == '?') {
            result = "found";
        } else if (*link != NULL) {
            Node *old = *link;
            *link = old->next;
            free(old);
            result = "removed";
        }
        printf("%c%d bucket %d compare %d %s\\n", op[k], key, bucket, count, result);
    }
    printf("table");
    for (int i = 0; i < SIZE; i++) {
        printf(" %d:", i);
        if (buckets[i] == NULL) {
            printf(".");
        }
        for (Node *node = buckets[i]; node != NULL; node = node->next) {
            printf(node->next != NULL ? "%d," : "%d", node->key);
        }
    }
    printf("\\n");
    return 0;
}
`;
  const next = { linear: 'key % SIZE + i', quadratic: 'key % SIZE + i * i', double: 'key % SIZE + i * (1 + key % (SIZE - 1))' }[method];
  return `#include <stdio.h>

#define SIZE ${size}
#define COUNT ${ops.length}
#define EMPTY -1
#define GONE -2

int table[SIZE];
${data}

// ${{ linear: '선형 조사', quadratic: '이차 조사', double: '이중 해싱' }[method]}으로 i번째에 볼 칸
int probe(int key, int i) {
    return (${next}) % SIZE;
}

int main(void) {
    for (int i = 0; i < SIZE; i++) {
        table[i] = EMPTY;
    }
    for (int k = 0; k < COUNT; k++) {
        int key = keys[k];
        int free_at = -1;
        int found = -1;
        printf("%c%d path", op[k], key);
        for (int i = 0; i < SIZE; i++) {
            int at = probe(key, i);
            printf(" %d", at);
            if (table[at] == EMPTY) {
                if (free_at < 0) {
                    free_at = at;
                }
                break;
            }
            if (table[at] == key) {
                found = at;
                break;
            }
            if (table[at] == GONE && free_at < 0) {
                free_at = at;
            }
        }
        if (op[k] == '+') {
            if (found >= 0) {
                printf(" exists\\n");
            } else if (free_at < 0) {
                printf(" full\\n");
            } else {
                table[free_at] = key;
                printf(" at %d\\n", free_at);
            }
        } else if (found < 0) {
            printf(" missing\\n");
        } else if (op[k] == '?') {
            printf(" found\\n");
        } else {
            table[found] = GONE;
            printf(" removed\\n");
        }
    }
    printf("table");
    for (int i = 0; i < SIZE; i++) {
        if (table[i] == EMPTY) {
            printf(" %d:.", i);
        } else if (table[i] == GONE) {
            printf(" %d:x", i);
        } else {
            printf(" %d:%d", i, table[i]);
        }
    }
    printf("\\n");
    return 0;
}
`;
}

export const hashLab: DeepLab<HashInput> = {
  id: 'hash',
  title: '해시 충돌 처리 비교',
  intro: ['서로 다른 키가 같은 칸에 배정되는 것을 충돌이라고 합니다. 줄로 이을지, 다른 빈칸을 찾을지에 따라 저장하고 찾는 길이 달라집니다.',
    '숫자는 넣기, ?는 찾기, -는 지우기입니다.'],
  inputLabel: '칸 수와 할 일',
  inputHint: 'size 7 | 15, 22, 8, ?8, -22, ?8 · 칸 3~13개, 할 일 16개까지',
  examples: [
    { label: '충돌이 이어지는 경우', value: 'size 7 | 15, 22, 8, 35, 29, ?29, ?36' },
    { label: '지운 뒤 찾기', value: 'size 7 | 15, 22, 8, -22, ?8, 36' },
    { label: '한곳에 몰리는 키', value: 'size 11 | 1, 12, 2, 13, 3, 14, 23, ?23' },
  ],
  modes: [
    { id: 'chain', label: '체이닝', note: '같은 칸의 키를 한 줄로 잇습니다. 표가 가득 차지 않지만 한 칸에 몰리면 줄이 길어집니다.' },
    { id: 'linear', label: '선형 조사', note: '바로 다음 칸을 봅니다. 간단하지만 찬 칸이 이어져 덩어리(1차 군집)가 생깁니다.' },
    { id: 'quadratic', label: '이차 조사', note: '1, 4, 9칸씩 떨어진 곳을 봅니다. 덩어리는 줄지만 처음 칸이 같은 키는 같은 길을 갑니다(2차 군집). 빈칸이 있어도 찾지 못할 수 있습니다.' },
    { id: 'double', label: '이중 해싱', note: '키마다 건너뛰는 폭이 1 + 키 % (칸 수 - 1)로 다릅니다. 칸 수가 소수여야 모든 칸을 볼 수 있습니다.' },
  ],
  parse,
  build: (input, mode) => runHash(input, mode as Method),
  code,
  compare(input) {
    const rows = hashLab.modes.map(({ id }) => {
      const { looks } = runHash(input, id as Method);
      const sum = (kind: HashOp['kind']) => looks.filter(look => look.op.kind === kind).reduce((total, look) => total + look.count, 0);
      return { mode: id, values: [sum('insert'), sum('find'), sum('remove'), Math.max(0, ...looks.map(look => look.count))].map(String) };
    });
    return { title: '방법별로 살펴본 횟수', columns: ['넣기', '찾기', '지우기', '가장 긴 길'], rows,
      note: '체이닝은 비교한 키, 나머지는 살펴본 칸을 셉니다. 체이닝은 빈 칸에 넣을 때 0번입니다.' };
  },
};
