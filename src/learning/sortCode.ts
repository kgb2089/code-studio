import type { StudyLanguage as Language } from '../types/ide';

// 각 언어의 예제가 입력의 사본 여섯 개를 독립적으로 정렬한다.
export function sortCode(values:number[],lang:Language) {
  const input=values.join(', ');
  return lang==='python' ? `# 출력 순서 · 이름, 비교, 교환, 이동, 정렬 결과
source = [${input}]

def swap(a, i, j):
    global swaps
    if i != j:
        a[i], a[j] = a[j], a[i]
        swaps += 1

def bubble(a):
    global comparisons
    for end in range(len(a) - 1, 0, -1):
        old = swaps
        for i in range(end):
            comparisons += 1
            if a[i] > a[i + 1]:
                swap(a, i, i + 1)
        if swaps == old:
            break

def selection(a):
    global comparisons
    for i in range(len(a) - 1):
        least = i
        for j in range(i + 1, len(a)):
            comparisons += 1
            if a[j] < a[least]:
                least = j
        swap(a, i, least)

def insertion(a):
    global comparisons, moves
    for i in range(1, len(a)):
        key = a[i]
        j = i
        while j > 0:
            comparisons += 1
            if a[j - 1] <= key:
                break
            a[j] = a[j - 1]
            moves += 1
            j -= 1
        a[j] = key

def merge(a):
    global comparisons, moves
    if len(a) < 2:
        return
    mid = (len(a) + 1) // 2
    left, right = a[:mid], a[mid:]
    merge(left)
    merge(right)
    i = j = 0
    for k in range(len(a)):
        if i < len(left) and j < len(right):
            comparisons += 1
        if j == len(right) or (i < len(left) and left[i] <= right[j]):
            a[k] = left[i]
            i += 1
        else:
            a[k] = right[j]
            j += 1
        moves += 1

def quick(a):
    def partition(lo, hi):
        global comparisons
        if lo >= hi:
            return
        p = lo
        for j in range(lo, hi):
            comparisons += 1
            if a[j] <= a[hi]:
                swap(a, p, j)
                p += 1
        swap(a, p, hi)
        partition(lo, p - 1)
        partition(p + 1, hi)
    partition(0, len(a) - 1)

def heap(a):
    def down(i, size):
        global comparisons
        while 2 * i + 1 < size:
            best = i
            for j in (2 * i + 1, 2 * i + 2):
                if j < size:
                    comparisons += 1
                    if a[j] > a[best]:
                        best = j
            if i == best:
                break
            swap(a, i, best)
            i = best
    for i in range(len(a) // 2 - 1, -1, -1):
        down(i, len(a))
    for end in range(len(a) - 1, 0, -1):
        swap(a, 0, end)
        down(0, end)

print("input", *source)
for sort in (bubble, selection, insertion, merge, quick, heap):
    a = source.copy()
    comparisons = swaps = moves = 0
    sort(a)
    print(sort.__name__, comparisons, swaps, moves, *a)
` : `#include <stdio.h>

// 출력 순서 · 이름, 비교, 교환, 이동, 정렬 결과
int comparisons, swaps, moves;

void swap(int a[], int i, int j) {
    if (i == j) return;
    int temp = a[i];
    a[i] = a[j];
    a[j] = temp;
    swaps++;
}

void bubble(int a[], int n) {
    for (int end = n - 1; end > 0; end--) {
        int old = swaps;
        for (int i = 0; i < end; i++) {
            comparisons++;
            if (a[i] > a[i + 1]) swap(a, i, i + 1);
        }
        if (swaps == old) break;
    }
}

void selection(int a[], int n) {
    for (int i = 0; i < n - 1; i++) {
        int least = i;
        for (int j = i + 1; j < n; j++) {
            comparisons++;
            if (a[j] < a[least]) least = j;
        }
        swap(a, i, least);
    }
}

void insertion(int a[], int n) {
    for (int i = 1; i < n; i++) {
        int key = a[i], j = i;
        while (j > 0) {
            comparisons++;
            if (a[j - 1] <= key) break;
            a[j] = a[j - 1];
            moves++;
            j--;
        }
        a[j] = key;
    }
}

void merge(int a[], int n) {
    if (n < 2) return;
    int mid = (n + 1) / 2;
    merge(a, mid);
    merge(a + mid, n - mid);
    int temp[n], i = 0, j = mid;
    for (int k = 0; k < n; k++) {
        if (i < mid && j < n) comparisons++;
        if (j == n || (i < mid && a[i] <= a[j]))
            temp[k] = a[i++];
        else
            temp[k] = a[j++];
        moves++;
    }
    for (int k = 0; k < n; k++) a[k] = temp[k];
}

void quick(int a[], int n) {
    if (n < 2) return;
    int p = 0;
    for (int j = 0; j < n - 1; j++) {
        comparisons++;
        if (a[j] <= a[n - 1]) {
            swap(a, p, j);
            p++;
        }
    }
    swap(a, p, n - 1);
    quick(a, p);
    quick(a + p + 1, n - p - 1);
}

void down(int a[], int i, int size) {
    while (2 * i + 1 < size) {
        int best = i;
        for (int j = 2 * i + 1; j <= 2 * i + 2 && j < size; j++) {
            comparisons++;
            if (a[j] > a[best]) best = j;
        }
        if (i == best) break;
        swap(a, i, best);
        i = best;
    }
}

void heap(int a[], int n) {
    for (int i = n / 2 - 1; i >= 0; i--) down(a, i, n);
    for (int end = n - 1; end > 0; end--) {
        swap(a, 0, end);
        down(a, 0, end);
    }
}

int main(void) {
    int source[] = {${input}};
    int n = sizeof source / sizeof source[0];
    void (*sorts[])(int *, int) = {bubble, selection, insertion, merge, quick, heap};
    const char *names[] = {"bubble", "selection", "insertion", "merge", "quick", "heap"};
    printf("input");
    for (int i = 0; i < n; i++) printf(" %d", source[i]);
    printf("\\n");
    for (int k = 0; k < 6; k++) {
        int a[n];
        for (int i = 0; i < n; i++) a[i] = source[i];
        comparisons = swaps = moves = 0;
        sorts[k](a, n);
        printf("%s %d %d %d", names[k], comparisons, swaps, moves);
        for (int i = 0; i < n; i++) printf(" %d", a[i]);
        printf("\\n");
    }
    return 0;
}
`;
}
