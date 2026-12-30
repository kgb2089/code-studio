import { defaultGraph } from './graphComparison';
import { bagCode, defaultKnapsack, parseBag } from './knapsack';
import { recursionCode, recursionHint } from './recursion';
import type { LearningTopic } from '../types/learning';

export const ALGORITHM_TOPICS: LearningTopic[] = [
  {
    id: 'algo-linear-search',
    category: 'algorithm',
    title: '선형 탐색',
    englishTitle: 'Linear Search',
    summary: '배열의 첫 번째 원소부터 마지막 원소까지 순서대로 목표 값을 확인하는 가장 기본적인 탐색',
    concept: [
      '데이터가 정렬되어 있지 않아도 바로 사용할 수 있습니다.',
      '목표 값을 찾으면 즉시 인덱스를 반환하고, 끝까지 없으면 -1을 반환합니다.',
      '데이터 크기가 작거나 한 번만 탐색할 때 단순하고 효과적입니다.',
    ],
    visualKind: 'array',
    complexity: { best: 'O(1)', average: 'O(n)', worst: 'O(n)', space: 'O(1)' },
    defaultInput: '14, 7, 29, 3, 18, 42, 11 | target 18',
    inputLabel: '배열 | 찾을 값 (target 값)',
    inputHint: '예: 14, 7, 29, 3, 18, 42 | target 18',
    pythonCode: `def linear_search(arr, target):
    for i, val in enumerate(arr):
        if val == target:
            return i
    return -1

arr = [14, 7, 29, 3, 18, 42, 11]
target = 18
idx = linear_search(arr, target)
print(f"target={target} -> 인덱스: {idx}")
`,
    cCode: `#include <stdio.h>

int linear_search(const int *arr, int n, int target) {
    for (int i = 0; i < n; i++) {
        if (arr[i] == target) return i;
    }
    return -1;
}

int main(void) {
    int arr[] = {14, 7, 29, 3, 18, 42, 11};
    int idx = linear_search(arr, 7, 18);
    printf("target=18 -> 인덱스: %d\\n", idx);
    return 0;
}
`,
    practice: {
      title: '특정 값의 모든 위치 찾기',
      difficulty: '입문',
      prompt: '배열에서 target과 같은 원소가 등장하는 모든 인덱스를 출력하세요.',
      hint: '발견해도 즉시 return 하지 않고 결과 목록에 추가합니다.',
      sampleInput: '5 2 5 8 5\n5',
      expectedOutput: '0 2 4',
      starterPython: `arr = [5, 2, 5, 8, 5]\ntarget = 5\n# 모든 인덱스를 찾아 출력하세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    int arr[] = {5, 2, 5, 8, 5}, target = 5;\n    // 모든 인덱스를 출력하세요\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-binary-search',
    category: 'algorithm',
    title: '이진 탐색',
    englishTitle: 'Binary Search',
    summary: '정렬된 배열의 가운데 원소와 비교해 탐색 범위를 매 단계 절반으로 줄이는 고속 탐색',
    concept: [
      '반드시 오름차순(또는 내림차순)으로 정렬된 배열에서만 사용할 수 있습니다.',
      '매 비교마다 남은 후보가 절반으로 줄어 100만 개 데이터도 최대 20번 비교 안에 찾을 수 있습니다.',
      'mid = left + (right - left) // 2 를 사용하면 C언어에서 정수 오버플로우를 방지할 수 있습니다.',
    ],
    visualKind: 'array',
    complexity: { best: 'O(1)', average: 'O(log n)', worst: 'O(log n)', space: 'O(1)' },
    defaultInput: '3, 9, 14, 21, 28, 35, 42, 56, 68 | target 35',
    inputLabel: '정렬된 배열 | 찾을 값 (target 값)',
    inputHint: '예: 3, 9, 14, 21, 28, 35, 42 | target 35',
    pythonCode: `def binary_search(arr, target):
    left, right = 0, len(arr) - 1
    while left <= right:
        mid = left + (right - left) // 2
        if arr[mid] == target:
            return mid
        elif arr[mid] < target:
            left = mid + 1
        else:
            right = mid - 1
    return -1

arr = [3, 9, 14, 21, 28, 35, 42, 56, 68]
print("35 위치:", binary_search(arr, 35))
`,
    cCode: `#include <stdio.h>

int binary_search(const int *arr, int n, int target) {
    int left = 0, right = n - 1;
    while (left <= right) {
        int mid = left + (right - left) / 2;
        if (arr[mid] == target) return mid;
        if (arr[mid] < target) left = mid + 1;
        else right = mid - 1;
    }
    return -1;
}

int main(void) {
    int arr[] = {3, 9, 14, 21, 28, 35, 42, 56, 68};
    printf("35 위치: %d\\n", binary_search(arr, 9, 35));
    return 0;
}
`,
    practice: {
      title: 'Lower Bound 구현하기',
      difficulty: '기초',
      prompt: '정렬된 배열에서 target 이상인 값이 처음 등장하는 인덱스를 이진 탐색으로 찾으세요.',
      hint: 'arr[mid] >= target 이면 right = mid, 아니면 left = mid + 1 로 범위를 좁힙니다.',
      sampleInput: '1 3 3 3 5 7\n3',
      expectedOutput: '1',
      starterPython: `arr = [1, 3, 3, 3, 5, 7]\ntarget = 3\n# lower_bound를 구현해 보세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    int arr[] = {1, 3, 3, 3, 5, 7}, target = 3;\n    // lower_bound를 구현해 보세요\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-bubble-sort',
    category: 'algorithm',
    title: '버블 정렬',
    englishTitle: 'Bubble Sort',
    summary: '인접한 두 원소를 비교해 크기가 뒤바뀌어 있으면 교환하며 큰 값을 끝으로 보내는 정렬',
    concept: [
      '한 번의 패스(Pass)가 끝날 때마다 가장 큰 원소가 배열 맨 뒤 확정 위치에 놓입니다.',
      '구현이 매우 단순하고 안정 정렬(Stable Sort)이며 제자리(In-place)에서 동작합니다.',
      '이미 정렬된 배열에서 교환이 발생하지 않으면 조기 종료하여 최선 O(n)까지 개선할 수 있습니다.',
    ],
    visualKind: 'bars',
    complexity: { best: 'O(n) (조기 종료 시)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
    defaultInput: '38, 19, 45, 12, 27, 8, 33',
    inputLabel: '정렬할 정수 배열',
    inputHint: '쉼표 또는 공백으로 구분한 정수 1~12개',
    pythonCode: `def bubble_sort(arr):
    n = len(arr)
    for i in range(n - 1):
        swapped = False
        for j in range(n - 1 - i):
            if arr[j] > arr[j + 1]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]
                swapped = True
        if not swapped:
            break
    return arr

nums = [38, 19, 45, 12, 27, 8, 33]
print("정렬 결과:", bubble_sort(nums))
`,
    cCode: `#include <stdio.h>

int main(void) {
    int arr[] = {38, 19, 45, 12, 27, 8, 33};
    int n = 7;
    for (int i = 0; i < n - 1; i++) {
        int swapped = 0;
        for (int j = 0; j < n - 1 - i; j++) {
            if (arr[j] > arr[j + 1]) {
                int tmp = arr[j];
                arr[j] = arr[j + 1];
                arr[j + 1] = tmp;
                swapped = 1;
            }
        }
        if (!swapped) break;
    }
    for (int i = 0; i < n; i++) printf("%d ", arr[i]);
    printf("\\n");
    return 0;
}
`,
    practice: {
      title: '내림차순 버블 정렬과 교환 횟수 세기',
      difficulty: '입문',
      prompt: '배열을 내림차순으로 버블 정렬하고 총 교환(swap) 횟수를 함께 출력하세요.',
      hint: '비교 조건을 arr[j] < arr[j + 1]로 바꾸고 swap할 때마다 count를 1 증가시킵니다.',
      sampleInput: '4 1 3 2',
      expectedOutput: '4 3 2 1 (교환: 4회)',
      starterPython: `arr = [4, 1, 3, 2]\n# 내림차순 버블 정렬과 교환 횟수를 출력하세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    int arr[] = {4, 1, 3, 2};\n    // 내림차순 버블 정렬\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-selection-sort',
    category: 'algorithm',
    title: '선택 정렬',
    englishTitle: 'Selection Sort',
    summary: '정렬되지 않은 구간에서 최솟값을 찾아 현재 맨 앞 원소와 교환하는 정렬',
    concept: [
      '매 단계마다 최솟값의 인덱스(min_idx)를 찾고 단 한 번만 교환(swap)합니다.',
      '총 교환 횟수가 최대 n-1번으로 매우 적어 쓰기(write) 비용이 큰 환경에 유리합니다.',
      '비교 횟수는 항상 n(n-1)/2번이므로 최선/최악 모두 O(n²)이며 불안정 정렬입니다.',
    ],
    visualKind: 'bars',
    complexity: { best: 'O(n²)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
    defaultInput: '29, 10, 14, 37, 13, 22, 6',
    inputLabel: '정렬할 정수 배열',
    inputHint: '쉼표로 구분된 숫자',
    pythonCode: `def selection_sort(arr):
    n = len(arr)
    for i in range(n - 1):
        min_idx = i
        for j in range(i + 1, n):
            if arr[j] < arr[min_idx]:
                min_idx = j
        arr[i], arr[min_idx] = arr[min_idx], arr[i]
    return arr

print("정렬 결과:", selection_sort([29, 10, 14, 37, 13, 22, 6]))
`,
    cCode: `#include <stdio.h>

int main(void) {
    int arr[] = {29, 10, 14, 37, 13, 22, 6};
    int n = 7;
    for (int i = 0; i < n - 1; i++) {
        int min_idx = i;
        for (int j = i + 1; j < n; j++) {
            if (arr[j] < arr[min_idx]) min_idx = j;
        }
        int tmp = arr[i];
        arr[i] = arr[min_idx];
        arr[min_idx] = tmp;
    }
    for (int i = 0; i < n; i++) printf("%d ", arr[i]);
    printf("\\n");
    return 0;
}
`,
    practice: {
      title: 'K단계 후의 선택 정렬 상태 출력',
      difficulty: '입문',
      prompt: '선택 정렬을 딱 3단계만 수행했을 때 배열의 중간 상태를 출력하세요.',
      hint: '바깥 반복문 i가 2일 때(3번째 패스 완료 후) 배열을 출력합니다.',
      sampleInput: '29 10 14 37 13',
      expectedOutput: '10 13 14 37 29',
      starterPython: `arr = [29, 10, 14, 37, 13]\n# 3단계 후의 상태를 출력하세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    int arr[] = {29, 10, 14, 37, 13};\n    // 3단계 후 상태를 출력하세요\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-insertion-sort',
    category: 'algorithm',
    title: '삽입 정렬',
    englishTitle: 'Insertion Sort',
    summary: '앞쪽 정렬된 구간에 새 원소(key)를 알맞은 위치에 끼워 넣으며 정렬하는 알고리즘',
    concept: [
      '손에 든 카드를 정렬하는 방식과 동일하며, 거의 정렬된 데이터에서 O(n)에 가깝게 매우 빠릅니다.',
      '안정 정렬(Stable Sort)이며 작은 배열(n <= 32)에서는 퀵/병합 정렬의 보조 정렬로도 쓰입니다.',
      'key보다 큰 원소들을 오른쪽으로 한 칸씩 밀어 자리를 만든 뒤 key를 삽입합니다.',
    ],
    visualKind: 'bars',
    complexity: { best: 'O(n)', average: 'O(n²)', worst: 'O(n²)', space: 'O(1)' },
    defaultInput: '24, 15, 31, 9, 18, 42, 12',
    inputLabel: '정렬할 정수 배열',
    inputHint: '쉼표로 구분된 숫자',
    pythonCode: `def insertion_sort(arr):
    for i in range(1, len(arr)):
        key = arr[i]
        j = i - 1
        while j >= 0 and arr[j] > key:
            arr[j + 1] = arr[j]
            j -= 1
        arr[j + 1] = key
    return arr

print("정렬 결과:", insertion_sort([24, 15, 31, 9, 18, 42, 12]))
`,
    cCode: `#include <stdio.h>

int main(void) {
    int arr[] = {24, 15, 31, 9, 18, 42, 12};
    int n = 7;
    for (int i = 1; i < n; i++) {
        int key = arr[i];
        int j = i - 1;
        while (j >= 0 && arr[j] > key) {
            arr[j + 1] = arr[j];
            j--;
        }
        arr[j + 1] = key;
    }
    for (int i = 0; i < n; i++) printf("%d ", arr[i]);
    printf("\\n");
    return 0;
}
`,
    practice: {
      title: '거의 정렬된 배열에서 이동 횟수 비교',
      difficulty: '기초',
      prompt: '삽입 정렬에서 원소 이동(shift)이 몇 번 일어나는지 카운트해 출력하세요.',
      hint: 'while 루프 내부에서 arr[j+1] = arr[j]가 실행될 때마다 shifts += 1 합니다.',
      sampleInput: '1 2 4 3 5',
      expectedOutput: '정렬: 1 2 3 4 5, 이동: 1회',
      starterPython: `arr = [1, 2, 4, 3, 5]\n# 이동 횟수를 세어 보세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    int arr[] = {1, 2, 4, 3, 5};\n    // 이동 횟수를 세어 보세요\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-merge-sort',
    category: 'algorithm',
    title: '병합 정렬',
    englishTitle: 'Merge Sort',
    summary: '배열을 절반으로 분할한 뒤 각각 정렬하고 두 정렬된 배열을 하나로 병합하는 분할 정복 정렬',
    concept: [
      '분할(Divide) → 정복(Conquer) → 병합(Combine)의 전형적인 분할 정복 알고리즘입니다.',
      '최악의 경우에도 항상 O(n log n)을 보장하는 안정 정렬(Stable Sort)입니다.',
      '병합을 위한 O(n) 크기의 임시 배열 공간이 추가로 필요합니다.',
    ],
    visualKind: 'bars',
    complexity: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)' },
    defaultInput: '38, 27, 43, 3, 9, 82, 10',
    inputLabel: '정렬할 정수 배열',
    inputHint: '쉼표로 구분된 숫자',
    pythonCode: `def merge_sort(arr):
    if len(arr) <= 1:
        return arr
    mid = len(arr) // 2
    left = merge_sort(arr[:mid])
    right = merge_sort(arr[mid:])
    merged = []
    i = j = 0
    while i < len(left) and j < len(right):
        if left[i] <= right[j]:
            merged.append(left[i]); i += 1
        else:
            merged.append(right[j]); j += 1
    return merged + left[i:] + right[j:]

print("정렬 결과:", merge_sort([38, 27, 43, 3, 9, 82, 10]))
`,
    cCode: `#include <stdio.h>

void merge(int *a, int l, int m, int r) {
    int tmp[64], i = l, j = m + 1, k = 0;
    while (i <= m && j <= r) tmp[k++] = (a[i] <= a[j]) ? a[i++] : a[j++];
    while (i <= m) tmp[k++] = a[i++];
    while (j <= r) tmp[k++] = a[j++];
    for (int t = 0; t < k; t++) a[l + t] = tmp[t];
}

void merge_sort(int *a, int l, int r) {
    if (l >= r) return;
    int m = l + (r - l) / 2;
    merge_sort(a, l, m);
    merge_sort(a, m + 1, r);
    merge(a, l, m, r);
}

int main(void) {
    int a[] = {38, 27, 43, 3, 9, 82, 10};
    merge_sort(a, 0, 6);
    for (int i = 0; i < 7; i++) printf("%d ", a[i]);
    printf("\\n");
    return 0;
}
`,
    practice: {
      title: '두 정렬 배열 병합하기',
      difficulty: '기초',
      prompt: '이미 정렬된 두 배열 A, B를 O(n + m) 시간에 하나의 정렬된 배열로 합치세요.',
      hint: '두 인덱스 i, j를 비교해 더 작은 값을 결과 배열에 추가합니다.',
      sampleInput: '1 4 7\n2 3 8 9',
      expectedOutput: '1 2 3 4 7 8 9',
      starterPython: `a = [1, 4, 7]\nb = [2, 3, 8, 9]\n# 두 정렬 배열을 병합하세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    int a[] = {1, 4, 7}, b[] = {2, 3, 8, 9};\n    // 두 배열을 병합하세요\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-quick-sort',
    category: 'algorithm',
    title: '퀵 정렬',
    englishTitle: 'Quick Sort',
    summary: '피벗(Pivot)을 기준으로 작은 값은 왼쪽, 큰 값은 오른쪽으로 분할(Partition)하며 정렬하는 고속 알고리즘',
    concept: [
      '평균 O(n log n)이며 캐시 효율이 뛰어나 실무에서 가장 빠른 범용 정렬 중 하나입니다.',
      '추가 배열 없이 제자리(In-place)에서 동작하지만, 피벗이 계속 최솟값/최댓값이면 최악 O(n²)이 됩니다.',
      'Lomuto 분할 또는 Hoare 분할 방식으로 구현합니다.',
    ],
    visualKind: 'bars',
    complexity: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n²)', space: 'O(log n)' },
    defaultInput: '35, 12, 48, 7, 25, 19, 41, 22',
    inputLabel: '정렬할 정수 배열',
    inputHint: '쉼표로 구분된 숫자',
    pythonCode: `def quick_sort(arr, low, high):
    if low < high:
        pivot = arr[high]
        i = low - 1
        for j in range(low, high):
            if arr[j] <= pivot:
                i += 1
                arr[i], arr[j] = arr[j], arr[i]
        arr[i + 1], arr[high] = arr[high], arr[i + 1]
        p = i + 1
        quick_sort(arr, low, p - 1)
        quick_sort(arr, p + 1, high)

nums = [35, 12, 48, 7, 25, 19, 41, 22]
quick_sort(nums, 0, len(nums) - 1)
print("정렬 결과:", nums)
`,
    cCode: `#include <stdio.h>

void swap(int *a, int *b) { int t = *a; *a = *b; *b = t; }

int partition(int *a, int lo, int hi) {
    int pivot = a[hi], i = lo - 1;
    for (int j = lo; j < hi; j++) {
        if (a[j] <= pivot) {
            i++;
            swap(&a[i], &a[j]);
        }
    }
    swap(&a[i + 1], &a[hi]);
    return i + 1;
}

void quick_sort(int *a, int lo, int hi) {
    if (lo < hi) {
        int p = partition(a, lo, hi);
        quick_sort(a, lo, p - 1);
        quick_sort(a, p + 1, hi);
    }
}

int main(void) {
    int a[] = {35, 12, 48, 7, 25, 19, 41, 22};
    quick_sort(a, 0, 7);
    for (int i = 0; i < 8; i++) printf("%d ", a[i]);
    printf("\\n");
    return 0;
}
`,
    practice: {
      title: 'Quickselect로 K번째 작은 원소 찾기',
      difficulty: '중급',
      prompt: 'Partition 함수를 활용해 전체를 정렬하지 않고 평균 O(n) 시간에 K번째 작은 수를 찾으세요.',
      hint: '분할 후 피벗 인덱스 p가 k-1보다 크면 왼쪽만, 작으면 오른쪽만 재귀 호출합니다.',
      sampleInput: '7 10 4 3 20 15\n3',
      expectedOutput: '7',
      starterPython: `arr = [7, 10, 4, 3, 20, 15]\nk = 3\n# Quickselect를 구현해 보세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    int arr[] = {7, 10, 4, 3, 20, 15};\n    // Quickselect 구현\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-heap-sort',
    category: 'algorithm',
    title: '힙 정렬',
    englishTitle: 'Heap Sort',
    summary: '최대 힙(Max Heap)을 구성한 뒤 루트(최댓값)를 끝 원소와 교환하며 크기를 줄여가는 정렬',
    concept: [
      '1단계: 주어진 배열을 O(n) 시간에 최대 힙으로 구성합니다(Build-Max-Heap).',
      '2단계: 루트(최댓값)와 힙의 마지막 원소를 교환하고 힙 크기를 1 줄인 뒤 heapify를 반복합니다.',
      '최악의 경우에도 O(n log n)을 보장하면서 추가 메모리가 O(1)인 제자리 정렬입니다.',
    ],
    visualKind: 'bars',
    complexity: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)', space: 'O(1)' },
    defaultInput: '19, 36, 12, 45, 8, 27, 31',
    inputLabel: '정렬할 정수 배열',
    inputHint: '쉼표로 구분된 숫자',
    pythonCode: `def heapify(arr, n, i):
    largest = i
    l, r = 2 * i + 1, 2 * i + 2
    if l < n and arr[l] > arr[largest]: largest = l
    if r < n and arr[r] > arr[largest]: largest = r
    if largest != i:
        arr[i], arr[largest] = arr[largest], arr[i]
        heapify(arr, n, largest)

def heap_sort(arr):
    n = len(arr)
    for i in range(n // 2 - 1, -1, -1):
        heapify(arr, n, i)
    for i in range(n - 1, 0, -1):
        arr[0], arr[i] = arr[i], arr[0]
        heapify(arr, i, 0)
    return arr

print("정렬 결과:", heap_sort([19, 36, 12, 45, 8, 27, 31]))
`,
    cCode: `#include <stdio.h>

void swap(int *a, int *b) { int t = *a; *a = *b; *b = t; }

void heapify(int *a, int n, int i) {
    int lg = i, l = 2 * i + 1, r = 2 * i + 2;
    if (l < n && a[l] > a[lg]) lg = l;
    if (r < n && a[r] > a[lg]) lg = r;
    if (lg != i) {
        swap(&a[i], &a[lg]);
        heapify(a, n, lg);
    }
}

int main(void) {
    int a[] = {19, 36, 12, 45, 8, 27, 31}, n = 7;
    for (int i = n / 2 - 1; i >= 0; i--) heapify(a, n, i);
    for (int i = n - 1; i > 0; i--) {
        swap(&a[0], &a[i]);
        heapify(a, i, 0);
    }
    for (int i = 0; i < n; i++) printf("%d ", a[i]);
    printf("\\n");
    return 0;
}
`,
    practice: {
      title: '최소 힙을 이용한 내림차순 힙 정렬',
      difficulty: '기초',
      prompt: '최소 힙(Min Heap)을 사용해 배열을 내림차순으로 정렬해 보세요.',
      hint: 'heapify에서 더 작은 자식을 선택하도록 부등호 방향을 바꿉니다.',
      sampleInput: '19 36 12 45 8',
      expectedOutput: '45 36 19 12 8',
      starterPython: `arr = [19, 36, 12, 45, 8]\n# 최소 힙으로 내림차순 힙 정렬을 구현하세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    int a[] = {19, 36, 12, 45, 8};\n    // 최소 힙 내림차순 정렬\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-shell-sort',
    category: 'algorithm',
    title: '셸 정렬',
    englishTitle: 'Shell Sort',
    summary: '멀리 떨어진 값끼리 먼저 정렬하고 간격을 줄여 가며, 마지막에 간격 1의 삽입 정렬로 끝내는 정렬',
    concept: [
      '간격(gap)만큼 떨어진 값들을 한 무리로 보고 무리마다 삽입 정렬을 합니다.',
      '간격을 반씩 줄이다가 1이 되면 보통의 삽입 정렬입니다. 그때는 이미 거의 정렬되어 있어 조금만 밀면 됩니다.',
      '추가 메모리가 거의 없는 제자리 정렬이지만, 떨어진 값끼리 옮기므로 안정 정렬이 아닙니다.',
    ],
    visualKind: 'bars',
    complexity: { best: 'O(n log n)', average: '간격에 따라 다름', worst: 'O(n²)', space: 'O(1)' },
    defaultInput: '31, 12, 27, 8, 19, 5, 24, 10',
    inputLabel: '정렬할 정수 배열',
    inputHint: '쉼표로 구분된 숫자',
    pythonCode: `def shell_sort(arr):
    n = len(arr)
    gap = n // 2
    while gap > 0:
        for i in range(gap, n):
            key = arr[i]
            j = i
            while j >= gap and arr[j - gap] > key:
                arr[j] = arr[j - gap]
                j -= gap
            arr[j] = key
        print("간격", gap, arr)
        gap //= 2
    return arr

print("정렬 결과:", shell_sort([31, 12, 27, 8, 19, 5, 24, 10]))
`,
    cCode: `#include <stdio.h>

void shell_sort(int a[], int n) {
    for (int gap = n / 2; gap > 0; gap /= 2) {
        for (int i = gap; i < n; i++) {
            int key = a[i], j = i;
            while (j >= gap && a[j - gap] > key) {
                a[j] = a[j - gap];
                j -= gap;
            }
            a[j] = key;
        }
        printf("간격 %d: ", gap);
        for (int i = 0; i < n; i++) printf("%d ", a[i]);
        printf("\\n");
    }
}

int main(void) {
    int a[] = {31, 12, 27, 8, 19, 5, 24, 10};
    shell_sort(a, 8);
    return 0;
}
`,
    practice: {
      title: '간격이 줄어드는 차례',
      difficulty: '입문',
      prompt: '값이 20개일 때 셸 정렬이 쓰는 간격을 차례대로 출력하세요. 간격은 길이의 절반에서 시작해 1이 될 때까지 반씩 줄이고, 소수점 아래는 버립니다.',
      hint: '2로 나눈 몫을 되풀이해 구하고, 0이 되기 전까지 출력합니다.',
      sampleInput: '20',
      expectedOutput: '10 5 2 1',
      starterPython: `n = 20\n# 간격을 차례대로 출력하세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    int n = 20;\n    // 간격을 차례대로 출력하세요\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-radix-sort',
    category: 'algorithm',
    title: '기수 정렬',
    englishTitle: 'Radix Sort',
    summary: '값끼리 견주지 않고, 일의 자리부터 차례로 열 개의 통에 나누어 담았다가 모으는 정렬',
    concept: [
      '일의 자리, 십의 자리, 백의 자리 순서로 자릿수마다 0번부터 9번까지의 통(큐)에 담고, 0번 통부터 다시 모읍니다.',
      '통에서 먼저 넣은 것을 먼저 꺼내야 앞에서 맞춘 순서가 지켜집니다. 그래서 큐를 쓰고, 안정 정렬입니다.',
      '자릿수가 정해져 있으면 값의 수에 비례하는 시간이면 됩니다. 그 대신 통을 둘 자리가 더 필요합니다.',
    ],
    visualKind: 'buckets',
    complexity: { best: 'O(d·n)', average: 'O(d·n)', worst: 'O(d·n)', space: 'O(n)' },
    defaultInput: '53, 204, 7, 431, 126, 84, 350, 62',
    inputLabel: '정렬할 수 (0~999)',
    inputHint: '쉼표로 구분된 0부터 999까지의 정수',
    pythonCode: `from collections import deque

def radix_sort(arr):
    buckets = [deque() for _ in range(10)]
    place = 1
    while max(arr) // place > 0:
        for value in arr:
            buckets[value // place % 10].append(value)
        arr = []
        for bucket in buckets:
            while bucket:
                arr.append(bucket.popleft())
        print(place, "의 자리까지:", arr)
        place *= 10
    return arr

print("정렬 결과:", radix_sort([53, 204, 7, 431, 126, 84, 350, 62]))
`,
    cCode: `#include <stdio.h>

#define SIZE 8

void radix_sort(int a[], int digits) {
    int bucket[10][SIZE], place = 1;
    for (int d = 0; d < digits; d++, place *= 10) {
        int count[10] = {0}, k = 0;
        for (int i = 0; i < SIZE; i++) {
            int b = a[i] / place % 10;
            bucket[b][count[b]++] = a[i];
        }
        for (int b = 0; b < 10; b++) {
            for (int i = 0; i < count[b]; i++) a[k++] = bucket[b][i];
        }
        printf("%d의 자리까지: ", place);
        for (int i = 0; i < SIZE; i++) printf("%d ", a[i]);
        printf("\\n");
    }
}

int main(void) {
    int a[SIZE] = {53, 204, 7, 431, 126, 84, 350, 62};
    radix_sort(a, 3);
    return 0;
}
`,
    practice: {
      title: '일의 자리로 한 번 모으기',
      difficulty: '기초',
      prompt: '일의 자리만 보고 0번부터 9번까지의 통에 차례로 담은 뒤, 0번 통부터 먼저 넣은 것을 먼저 꺼내 한 줄로 출력하세요.',
      hint: '10으로 나눈 나머지가 통의 번호입니다. 통마다 넣은 순서를 지키세요.',
      sampleInput: '42 17 30 25 12 7',
      expectedOutput: '30 42 12 25 17 7',
      starterPython: `arr = [42, 17, 30, 25, 12, 7]\n# 일의 자리로 담았다가 모으세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    int a[] = {42, 17, 30, 25, 12, 7};\n    // 일의 자리로 담았다가 모으세요\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-recursion',
    category: 'algorithm',
    title: '재귀',
    englishTitle: 'Recursion',
    summary: '함수가 자기 자신을 더 작은 부분 문제로 호출하여 문제를 해결하는 프로그래밍 기법',
    concept: [
      '기저 조건 n ≤ 1에서 팩토리얼은 1, 피보나치는 n을 반환합니다. n = 0에서 두 결과를 비교해 보세요.',
      '호출할 때마다 별도의 공간에 n과 지역 변수를 보관합니다. 호출 번호가 같아야 같은 공간입니다.',
      'fib(4)에서 fib(2)는 몇 번 호출될까요? left를 저장한 상태에서 오른쪽 가지로 내려가는 순간을 찾아보세요.',
    ],
    visualKind: 'recursion',
    complexity: { average: 'O(n) 팩토리얼', worst: 'O(2ⁿ) 단순 피보나치 상한', space: 'O(n) 호출 스택' },
    defaultInput: '5',
    inputLabel: '팩토리얼 또는 피보나치 · 0~7',
    inputHint: recursionHint,
    pythonCode: recursionCode('5', 'python'),
    cCode: recursionCode('5', 'c'),
    practice: {
      title: '재귀로 거듭제곱 a^b 계산하기',
      difficulty: '기초',
      prompt: '분할 정복 재귀를 이용해 a^b를 O(log b) 시간에 계산하세요.',
      hint: 'half = power(a, b // 2); 짝수면 half*half, 홀수면 half*half*a 반환',
      sampleInput: '2 10',
      expectedOutput: '1024',
      starterPython: `def power(a, b):\n    # O(log b) 재귀 거듭제곱을 작성하세요\n    pass\nprint(power(2, 10))\n`,
      starterC: `#include <stdio.h>\nlong long power(long long a, int b) {\n    // O(log b) 재귀 거듭제곱\n    return 1;\n}\nint main(void) { printf("%lld\\n", power(2, 10)); return 0; }\n`,
    },
  },
  {
    id: 'algo-dfs',
    category: 'algorithm',
    title: 'DFS (깊이 우선 탐색)',
    englishTitle: 'Depth-First Search',
    summary: '한 분기를 끝까지 깊게 탐색한 뒤 막히면 되돌아가(Backtrack) 다음 분기를 탐색하는 그래프 알고리즘',
    concept: [
      '재귀 함수(호출 스택) 또는 명시적 스택(Stack)을 사용해 구현합니다.',
      '방문 배열(visited)로 이미 방문한 정점을 재방문하지 않도록 무한 루프를 방지합니다.',
      '연결 요소 찾기, 사이클 검출, 위상 정렬, 미로 경로 탐색에 활용됩니다.',
    ],
    visualKind: 'graph',
    complexity: { best: 'O(V + E)', average: 'O(V + E)', worst: 'O(V + E)', space: 'O(V)' },
    defaultInput: defaultGraph,
    inputLabel: '간선 목록 | 시작 정점',
    inputHint: '예: 0-1, 0-2, 1-3, 1-4, 2-5 | start 0',
    pythonCode: `graph = {0: [1, 2], 1: [0, 3, 4], 2: [0, 5], 3: [1], 4: [1, 5], 5: [2, 4]}
visited = set()
order = []

def dfs(u):
    visited.add(u)
    order.append(u)
    for v in graph[u]:
        if v not in visited:
            dfs(v)

dfs(0)
print("DFS 방문 순서:", order)
`,
    cCode: `#include <stdio.h>

#define V 6
int adj[V][V];
int visited[V];

void dfs(int u) {
    visited[u] = 1;
    printf("%d ", u);
    for (int v = 0; v < V; v++) {
        if (adj[u][v] && !visited[v]) dfs(v);
    }
}

int main(void) {
    int edges[][2] = {{0,1},{0,2},{1,3},{1,4},{2,5},{4,5}};
    for (int i = 0; i < 6; i++) adj[edges[i][0]][edges[i][1]] = adj[edges[i][1]][edges[i][0]] = 1;
    printf("DFS 방문 순서: ");
    dfs(0);
    printf("\\n");
    return 0;
}
`,
    practice: {
      title: '연결 요소(Connected Component) 개수 세기',
      difficulty: '기초',
      prompt: '정점 0~5와 간선이 주어질 때 서로 분리된 그래프 덩어리가 몇 개인지 DFS로 구하세요.',
      hint: '모든 정점을 돌며 visited[i]가 False일 때마다 count += 1 하고 dfs(i)를 호출합니다.',
      sampleInput: '6 3\n0 1\n1 2\n3 4',
      expectedOutput: '3',
      starterPython: `# 연결 요소의 개수를 DFS로 구하세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    // 연결 요소 개수를 DFS로 구하세요\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-bfs',
    category: 'algorithm',
    title: 'BFS (너비 우선 탐색)',
    englishTitle: 'Breadth-First Search',
    summary: '시작 정점에서 가까운 정점부터 층(레벨) 순서대로 큐를 이용해 탐색하는 알고리즘',
    concept: [
      '큐(Queue)를 사용하여 현재 정점의 모든 미방문 이웃을 순서대로 대기열에 넣습니다.',
      '간선 가중치가 모두 1인 비가중치 그래프에서 시작 정점으로부터 최단 거리(최소 간선 수)를 보장합니다.',
      '미로 최단 경로, 소셜 네트워크 촌수 계산, 레벨 순회에 핵심적으로 쓰입니다.',
    ],
    visualKind: 'graph',
    complexity: { best: 'O(V + E)', average: 'O(V + E)', worst: 'O(V + E)', space: 'O(V)' },
    defaultInput: defaultGraph,
    inputLabel: '간선 목록 | 시작 정점',
    inputHint: '예: 0-1, 0-2, 1-3, 1-4, 2-5 | start 0',
    pythonCode: `from collections import deque

graph = {0: [1, 2], 1: [0, 3, 4], 2: [0, 5], 3: [1], 4: [1, 5], 5: [2, 4]}
dist = {0: 0}
q = deque([0])
order = []

while q:
    u = q.popleft()
    order.append(u)
    for v in graph[u]:
        if v not in dist:
            dist[v] = dist[u] + 1
            q.append(v)

print("BFS 방문 순서:", order)
print("최단 거리:", dist)
`,
    cCode: `#include <stdio.h>

#define V 6
int adj[V][V];

int main(void) {
    int edges[][2] = {{0,1},{0,2},{1,3},{1,4},{2,5},{4,5}};
    for (int i = 0; i < 6; i++) adj[edges[i][0]][edges[i][1]] = adj[edges[i][1]][edges[i][0]] = 1;
    int dist[V] = {-1, -1, -1, -1, -1, -1};

    int q[V] = {0}, head = 0, tail = 0;
    dist[0] = 0;
    q[tail++] = 0;

    printf("BFS 방문 순서: ");
    while (head < tail) {
        int u = q[head++];
        printf("%d(거리 %d) ", u, dist[u]);
        for (int v = 0; v < V; v++) {
            if (adj[u][v] && dist[v] == -1) {
                dist[v] = dist[u] + 1;
                q[tail++] = v;
            }
        }
    }
    printf("\\n");
    return 0;
}
`,
    practice: {
      title: '두 정점 사이 최단 거리 구하기',
      difficulty: '기초',
      prompt: '비가중치 그래프에서 정점 0에서 정점 5까지의 최소 이동 간선 수를 BFS로 구하세요.',
      hint: 'dist[v] = dist[u] + 1 로 거리를 기록하다가 목표 정점에 도달하면 출력합니다.',
      sampleInput: '0 -> 5',
      expectedOutput: '2',
      starterPython: `# BFS로 정점 0에서 5까지의 최단 거리를 구하세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    // BFS 최단 거리 구하기\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-dijkstra',
    category: 'algorithm',
    title: '다익스트라 알고리즘',
    englishTitle: "Dijkstra's Shortest Path",
    summary: '음이 아닌 가중치 그래프에서 시작 정점으로부터 모든 정점까지의 최단 경로를 구하는 알고리즘',
    concept: [
      '아직 확정되지 않은 정점 중 현재까지의 최단 거리 dist[u]가 가장 작은 정점을 우선순위 큐(최소 힙)로 선택합니다.',
      '선택된 정점 u에서 나가는 간선 (u, v, w)에 대해 dist[u] + w < dist[v]이면 최단 거리를 완화(Relaxation)합니다.',
      '음수 가중치 간선이 없는 도로 내비게이션, 네트워크 라우팅의 표준 알고리즘입니다.',
    ],
    visualKind: 'graph',
    complexity: { best: 'O((V + E) log V)', average: 'O((V + E) log V)', worst: 'O((V + E) log V)', space: 'O(V + E)' },
    defaultInput: '0-1:4, 0-2:1, 2-1:2, 1-3:1, 2-3:5, 3-4:3 | start 0',
    inputLabel: '가중치 간선 (u-v:w) | 시작 정점',
    inputHint: '예: 0-1:4, 0-2:1, 2-1:2, 1-3:1, 3-4:3 | start 0',
    pythonCode: `import heapq

graph = {
    0: [(1, 4), (2, 1)],
    1: [(3, 1)],
    2: [(1, 2), (3, 5)],
    3: [(4, 3)],
    4: []
}

INF = 10**9
dist = {u: INF for u in graph}
dist[0] = 0
pq = [(0, 0)]
order = []  # 최단 거리가 확정된 순서

while pq:
    d, u = heapq.heappop(pq)
    if d > dist[u]:
        continue
    order.append(u)
    for v, w in graph[u]:
        if d + w < dist[v]:
            dist[v] = d + w
            heapq.heappush(pq, (dist[v], v))

print("0번 정점으로부터 최단 거리:", dist)
`,
    cCode: `#include <stdio.h>

#define V 5
#define INF 1000000

int main(void) {
    // w[u][v]는 u에서 v로 가는 비용이며 INF는 간선이 없다는 뜻입니다.
    int w[V][V] = {
        {  0,   4,   1, INF, INF},
        {INF,   0, INF,   1, INF},
        {INF,   2,   0,   5, INF},
        {INF, INF, INF,   0,   3},
        {INF, INF, INF, INF,   0}
    };
    int dist[V] = {0, INF, INF, INF, INF};
    int used[V] = {0};

    for (int step = 0; step < V; step++) {
        int u = -1;
        for (int i = 0; i < V; i++)
            if (!used[i] && (u == -1 || dist[i] < dist[u])) u = i;
        if (u == -1 || dist[u] == INF) break;
        used[u] = 1;
        for (int v = 0; v < V; v++) {
            if (w[u][v] < INF && dist[u] + w[u][v] < dist[v]) {
                dist[v] = dist[u] + w[u][v];
            }
        }
    }

    for (int i = 0; i < V; i++) printf("0 -> %d 최단거리: %d\\n", i, dist[i]);
    return 0;
}
`,
    practice: {
      title: '최단 경로 실제 정점 순서 복원하기',
      difficulty: '중급',
      prompt: '다익스트라 실행 시 거리뿐 아니라 parent 배열을 기록하여 0에서 4까지의 실제 경로를 출력하세요.',
      hint: 'dist[v]를 갱신할 때마다 parent[v] = u 를 함께 저장하고 역추적합니다.',
      sampleInput: '0 -> 4',
      expectedOutput: '경로: 0 -> 2 -> 1 -> 3 -> 4 (비용 7)',
      starterPython: `# parent 배열을 추가해 최단 경로를 복원해 보세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    // parent 배열로 최단 경로 복원\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-dp',
    category: 'algorithm',
    title: '동적 계획법',
    englishTitle: 'Dynamic Programming (0/1 Knapsack & Fib)',
    summary: '겹치는 부분 문제의 계산 결과를 테이블에 저장(메모이제이션/타뷸레이션)해 중복 계산을 제거하는 기법',
    concept: [
      '최적 부분 구조(Optimal Substructure)와 중복되는 부분 문제(Overlapping Subproblems)를 만족할 때 적용합니다.',
      'Top-Down(재귀 + 메모이제이션) 또는 Bottom-Up(반복문 + DP 테이블 채우기)으로 구현합니다.',
      '0/1 배낭 문제에서는 dp[i][w] = max(dp[i-1][w], dp[i-1][w-weight] + value) 점화식을 사용합니다.',
    ],
    visualKind: 'dp-table',
    complexity: { best: 'O(n·W)', average: 'O(n·W)', worst: 'O(n·W)', space: 'O(n·W)' },
    defaultInput: defaultKnapsack,
    inputLabel: '배낭 용량 | 물건 목록 (무게:가치)',
    inputHint: '예: cap 7 | 2:3, 3:4, 4:5, 5:8',
    pythonCode: bagCode(parseBag(defaultKnapsack)!, 'python'),
    cCode: bagCode(parseBag(defaultKnapsack)!, 'c'),
    practice: {
      title: '계단 오르기 경우의 수',
      difficulty: '기초',
      prompt: '한 번에 1칸 또는 2칸을 오를 수 있을 때 N번째 계단에 도달하는 방법의 수를 DP로 구하세요.',
      hint: 'dp[i] = dp[i-1] + dp[i-2] 점화식을 사용합니다.',
      sampleInput: '10',
      expectedOutput: '89',
      starterPython: `n = 10\n# dp 배열로 계단 오르기 경우의 수를 구하세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    int n = 10;\n    // dp 배열로 계산하세요\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-floyd-warshall',
    category: 'algorithm',
    title: '모든 쌍 최단 경로',
    englishTitle: 'All-Pairs Shortest Paths (Floyd-Warshall)',
    summary: '거쳐 갈 수 있는 정점을 하나씩 늘리며 모든 정점 사이의 최단 거리를 표 하나에 구하는 동적 계획법',
    concept: [
      'k번 정점을 거쳐 가는 길과 지금까지의 길 가운데 짧은 쪽을 고릅니다. dist[i][j] = min(dist[i][j], dist[i][k] + dist[k][j])입니다. 플로이드-워셜 알고리즘이라고 부릅니다.',
      '반복문은 세 겹이고, 거쳐 갈 정점 k가 반드시 가장 바깥이어야 합니다. 정점이 V개이면 언제나 V³번 견줍니다.',
      '길의 값이 음수여도 쓸 수 있습니다. 다만 한 바퀴 돌 때마다 값이 줄어드는 음수 순환이 있으면 최단 거리가 정해지지 않습니다.',
    ],
    visualKind: 'matrix',
    complexity: { best: 'O(V³)', average: 'O(V³)', worst: 'O(V³)', space: 'O(V²)' },
    defaultInput: '0-1:9, 0-2:2, 2-1:3, 1-3:1, 3-0:4, 2-3:8',
    inputLabel: '방향이 있는 길 (출발-도착:거리)',
    inputHint: '예: 0-1:9, 0-2:2, 2-1:3, 1-3:1 (정점 0~4)',
    pythonCode: `INF = 10**9
n = 4
roads = [(0, 1, 9), (0, 2, 2), (2, 1, 3), (1, 3, 1), (3, 0, 4), (2, 3, 8)]

# 바로 가는 길만 적은 표에서 시작한다.
dist = [[0 if i == j else INF for j in range(n)] for i in range(n)]
for u, v, w in roads:
    dist[u][v] = w

for k in range(n):  # 거쳐 갈 정점이 가장 바깥이다.
    for i in range(n):
        for j in range(n):
            if dist[i][k] + dist[k][j] < dist[i][j]:
                dist[i][j] = dist[i][k] + dist[k][j]

for i in range(n):
    print(i, "번에서:", dist[i])
`,
    cCode: `#include <stdio.h>

#define V 4
#define INF 1000000

int main(void) {
    // INF는 바로 가는 길이 없다는 뜻이다. 더해도 넘치지 않을 만큼만 크게 잡는다.
    int dist[V][V] = {
        {  0,   9,   2, INF},
        {INF,   0, INF,   1},
        {INF,   3,   0,   8},
        {  4, INF, INF,   0}
    };

    for (int k = 0; k < V; k++) {  // 거쳐 갈 정점이 가장 바깥이다.
        for (int i = 0; i < V; i++) {
            for (int j = 0; j < V; j++) {
                if (dist[i][k] + dist[k][j] < dist[i][j]) {
                    dist[i][j] = dist[i][k] + dist[k][j];
                }
            }
        }
    }

    for (int i = 0; i < V; i++) {
        printf("%d번에서:", i);
        for (int j = 0; j < V; j++) printf(" %d", dist[i][j]);
        printf("\\n");
    }
    return 0;
}
`,
    practice: {
      title: '갈 수 있는 곳 표 만들기',
      difficulty: '기초',
      prompt: '거리 대신 갈 수 있으면 1, 없으면 0을 적은 표에서 시작해, 다른 정점을 거쳐서라도 갈 수 있는지를 모든 쌍에 대해 구하세요. 자기 자신은 1입니다.',
      hint: 'i에서 k로 갈 수 있고 k에서 j로 갈 수 있으면 i에서 j로도 갈 수 있습니다.',
      sampleInput: '정점 3개, 길 0->1, 1->2',
      expectedOutput: '1 1 1\n0 1 1\n0 0 1',
      starterPython: `n = 3\nreach = [[1, 1, 0], [0, 1, 1], [0, 0, 1]]\n# 거쳐 갈 정점을 하나씩 늘리며 표를 고치세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    int reach[3][3] = {{1, 1, 0}, {0, 1, 1}, {0, 0, 1}};\n    // 거쳐 갈 정점을 하나씩 늘리며 표를 고치세요\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-greedy',
    category: 'algorithm',
    title: '그리디 알고리즘',
    englishTitle: 'Greedy Algorithm',
    summary: '매 순간 당장 가장 좋아 보이는 국소 최적 선택을 반복하여 전체 해답을 구하는 알고리즘',
    concept: [
      '탐욕적 선택 속성(Greedy Choice Property)과 최적 부분 구조가 성립할 때 최적해를 보장합니다.',
      '거스름돈 문제(배수 화폐 단위), 활동 선택, 부분 배낭, 최소 신장 트리(Kruskal/Prim), 허프만 코드가 대표적입니다.',
      '단위가 배수 관계가 아닌 경우(예: 1, 3, 4원으로 6원 만들기)에는 그리디가 최적해를 보장하지 않으므로 DP를 써야 합니다.',
    ],
    visualKind: 'array',
    complexity: { best: 'O(k)', average: 'O(k log k) (정렬 포함 시)', worst: 'O(n log n)', space: 'O(1)' },
    defaultInput: '500, 100, 50, 10 | amount 1260',
    inputLabel: '동전 단위 | 거스름돈 금액',
    inputHint: '예: 500, 100, 50, 10 | amount 1260',
    pythonCode: `# 그리디 거스름돈 알고리즘
coins = [500, 100, 50, 10]
amount = 1260
remain = amount
result = {}

for c in sorted(coins, reverse=True):
    cnt = remain // c
    if cnt > 0:
        result[c] = cnt
        remain -= c * cnt

print(f"{amount}원 최소 동전 구성:", result)
print("총 동전 개수:", sum(result.values()))
`,
    cCode: `#include <stdio.h>

int main(void) {
    int coins[] = {500, 100, 50, 10};
    int remain = 1260, total = 0;

    for (int i = 0; i < 4; i++) {
        int cnt = remain / coins[i];
        remain %= coins[i];
        total += cnt;
        printf("%d원: %d개\\n", coins[i], cnt);
    }
    printf("총 동전 개수: %d개\\n", total);
    return 0;
}
`,
    practice: {
      title: '회의실 배정 (활동 선택 문제)',
      difficulty: '중급',
      prompt: '시작/종료 시간이 주어진 회의 목록에서 겹치지 않게 배정할 수 있는 최대 회의 개수를 구하세요.',
      hint: '종료 시간이 가장 빠른 회의부터 오름차순 정렬하여 선택합니다.',
      sampleInput: '(1,4) (3,5) (0,6) (5,7) (8,9) (5,9)',
      expectedOutput: '3개: (1,4), (5,7), (8,9)',
      starterPython: `meetings = [(1,4), (3,5), (0,6), (5,7), (8,9), (5,9)]\n# 종료 시간 기준 정렬 후 그리디 선택\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    // 회의실 배정 문제를 그리디로 풀어보세요\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-huffman',
    category: 'algorithm',
    title: '허프만 코드',
    englishTitle: 'Huffman Coding',
    summary: '자주 나오는 글자에 짧은 코드를 주어 글 전체의 비트 수를 가장 적게 만드는 그리디 알고리즘',
    concept: [
      '글자마다 나온 횟수를 적은 나무를 만들고, 횟수가 가장 작은 두 나무를 꺼내 합친 뒤 다시 넣습니다. 나무가 하나 남을 때까지 되풀이합니다.',
      '완성된 이진 트리에서 왼쪽으로 가면 0, 오른쪽으로 가면 1을 적습니다. 글자는 모두 잎에 있어서 어떤 코드도 다른 코드의 앞부분이 되지 않습니다. 이것을 접두 코드라고 합니다.',
      '작은 둘을 빨리 꺼내려고 최소 힙이나 정렬된 연결 리스트를 씁니다. 힙을 쓰면 글자가 n가지일 때 O(n log n)입니다.',
    ],
    visualKind: 'forest',
    complexity: { best: 'O(n log n)', average: 'O(n log n)', worst: 'O(n log n)', space: 'O(n)' },
    defaultInput: 'A:15, B:4, C:3, D:8, E:6, F:2',
    inputLabel: '글자와 나온 횟수 (글자:횟수)',
    inputHint: '예: A:15, B:4, C:3, D:8 (2~8개)',
    pythonCode: `import heapq

counts = {"A": 15, "B": 4, "C": 3, "D": 8, "E": 6, "F": 2}

# (횟수, 넣은 차례, 나무). 횟수가 같으면 먼저 넣은 것이 먼저 나온다.
heap = [(count, i, letter) for i, (letter, count) in enumerate(counts.items())]
heapq.heapify(heap)
serial = len(heap)
while len(heap) > 1:
    a, _, left = heapq.heappop(heap)
    b, _, right = heapq.heappop(heap)
    print(a, "+", b, "=", a + b)
    heapq.heappush(heap, (a + b, serial, (left, right)))
    serial += 1

codes = {}

def walk(tree, code):
    if isinstance(tree, str):
        codes[tree] = code
    else:
        walk(tree[0], code + "0")
        walk(tree[1], code + "1")

walk(heap[0][2], "")
for letter in sorted(codes):
    print(letter, codes[letter])
print("모두", sum(counts[c] * len(codes[c]) for c in counts), "비트")
`,
    cCode: `#include <stdio.h>
#include <stdlib.h>

struct Node {
    int weight;
    char letter;  // 잎에만 있다.
    struct Node *left, *right, *next;
};

// 횟수가 작은 것부터 이어 둔다. 같으면 먼저 넣은 것 뒤에 넣는다.
struct Node *insert(struct Node *list, struct Node *item) {
    if (list == NULL || item->weight < list->weight) {
        item->next = list;
        return item;
    }
    struct Node *at = list;
    while (at->next != NULL && at->next->weight <= item->weight) at = at->next;
    item->next = at->next;
    at->next = item;
    return list;
}

struct Node *make(int weight, char letter, struct Node *left, struct Node *right) {
    struct Node *node = malloc(sizeof(struct Node));
    *node = (struct Node){weight, letter, left, right, NULL};
    return node;
}

int walk(struct Node *node, char code[], int depth) {
    if (node->left == NULL) {
        code[depth] = '\\0';
        printf("%c %s\\n", node->letter, code);
        return node->weight * depth;
    }
    code[depth] = '0';
    int bits = walk(node->left, code, depth + 1);
    code[depth] = '1';
    return bits + walk(node->right, code, depth + 1);
}

int main(void) {
    char letters[] = "ABCDEF", code[8];
    int counts[] = {15, 4, 3, 8, 6, 2};
    struct Node *list = NULL;
    for (int i = 0; i < 6; i++) list = insert(list, make(counts[i], letters[i], NULL, NULL));

    while (list->next != NULL) {
        struct Node *left = list, *right = list->next;
        list = right->next;
        printf("%d + %d = %d\\n", left->weight, right->weight, left->weight + right->weight);
        list = insert(list, make(left->weight + right->weight, 0, left, right));
    }
    printf("모두 %d비트\\n", walk(list, code, 0));
    return 0;
}
`,
    practice: {
      title: '코드를 글로 되돌리기',
      difficulty: '기초',
      prompt: '글자와 코드의 표가 주어집니다. 비트를 앞에서부터 읽어 원래 글을 구하세요.',
      hint: '비트를 하나씩 붙이다가 표에 있는 코드가 되면 글자를 적고 다시 빈 글에서 시작합니다. 접두 코드라서 헷갈릴 일이 없습니다.',
      sampleInput: 'A=0 B=10 C=11, 비트 0100110',
      expectedOutput: 'ABACA',
      starterPython: `codes = {"0": "A", "10": "B", "11": "C"}\nbits = "0100110"\n# 앞에서부터 읽어 글로 되돌리세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    const char *bits = "0100110";\n    // A=0, B=10, C=11로 앞에서부터 읽어 글로 되돌리세요\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-backtracking',
    category: 'algorithm',
    title: '백트래킹',
    englishTitle: 'Backtracking (N-Queens)',
    summary: '해의 후보를 탐색하다가 제약 조건을 위반하면 즉시 이전 단계로 되돌아가(가지치기) 탐색 공간을 줄이는 기법',
    concept: [
      '모든 경우를 탐색하되, 유망하지 않은(Promising하지 않은) 분기를 조기에 잘라내는 가지치기(Pruning)가 핵심입니다.',
      'N-Queens, 스도쿠 풀이, 순열/조합 생성, 부분집합 합 문제 등에 널리 쓰입니다.',
      '선택(Choose) → 탐색(Explore) → 선택 취소(Unchoose)의 3단계 패턴으로 작성합니다.',
    ],
    visualKind: 'chessboard',
    complexity: { best: 'O(N!)', average: '가지치기 후 대폭 감소', worst: 'O(N!)', space: 'O(N)' },
    defaultInput: '4',
    inputLabel: '체스판 크기 N (4~6 권장)',
    inputHint: '4, 5, 6 중 선택 (N-Queens 첫 해 탐색)',
    pythonCode: `# N-Queens 백트래킹
def solve_n_queens(n):
    cols = set()
    diag1 = set()
    diag2 = set()
    board = [-1] * n
    solutions = []

    def backtrack(r):
        if r == n:
            solutions.append(board[:])
            return
        for c in range(n):
            if c in cols or (r - c) in diag1 or (r + c) in diag2:
                continue
            cols.add(c); diag1.add(r - c); diag2.add(r + c)
            board[r] = c
            backtrack(r + 1)
            cols.remove(c); diag1.remove(r - c); diag2.remove(r + c)
            board[r] = -1

    backtrack(0)
    return solutions

sols = solve_n_queens(4)
print(f"4-Queens 해의 개수: {len(sols)}")
for s in sols:
    print(s)
`,
    cCode: `#include <stdio.h>
#include <stdlib.h>

int N = 4, sol_count = 0;
int col[12];

int is_safe(int r, int c) {
    for (int i = 0; i < r; i++) {
        if (col[i] == c || abs(col[i] - c) == r - i) return 0;
    }
    return 1;
}

void solve(int r) {
    if (r == N) {
        sol_count++;
        printf("해 #%d: ", sol_count);
        for (int i = 0; i < N; i++) printf("(%d,%d) ", i, col[i]);
        printf("\\n");
        return;
    }
    for (int c = 0; c < N; c++) {
        if (is_safe(r, c)) {
            col[r] = c;
            solve(r + 1);
        }
    }
}

int main(void) {
    solve(0);
    printf("총 해의 개수: %d\\n", sol_count);
    return 0;
}
`,
    practice: {
      title: '길이 M 순열 생성하기',
      difficulty: '기초',
      prompt: '1부터 N까지 자연수 중 중복 없이 M개를 고른 모든 수열을 백트래킹으로 출력하세요.',
      hint: 'used[] 배열로 사용 여부를 표시하고 재귀 호출 후 다시 False로 되돌립니다.',
      sampleInput: '3 2',
      expectedOutput: '1 2 / 1 3 / 2 1 / 2 3 / 3 1 / 3 2',
      starterPython: `n, m = 3, 2\n# 백트래킹으로 순열을 생성하세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    // 백트래킹 순열 생성\n    return 0;\n}\n`,
    },
  },
  {
    id: 'algo-branch-and-bound',
    category: 'algorithm',
    title: '한정 분기',
    englishTitle: 'Branch and Bound (0/1 Knapsack)',
    summary: '갈래마다 가장 좋아도 어디까지인지(한계)를 구해, 지금까지의 답보다 나아질 수 없는 갈래를 버리는 최적화 방법',
    concept: [
      '상태 공간 트리의 노드마다 한계를 구합니다. 값을 크게 하는 문제라면 그 아래에서 얻을 수 있는 값이 절대로 넘지 못하는 수입니다. 0/1 배낭에서는 남은 물건을 쪼개어 담을 수 있다고 본 값을 씁니다.',
      '한계가 지금까지 찾은 가장 좋은 답보다 크지 않으면 그 노드 아래는 보지 않습니다. 남은 노드 가운데 한계가 가장 큰 것부터 펼치면 좋은 답을 일찍 찾아 더 많이 버립니다. 이것을 최고 우선 탐색이라고 하고 우선순위 큐로 만듭니다.',
      '언제나 가장 좋은 답을 찾지만, 가장 나쁠 때는 모든 경우를 다 보게 됩니다. 0/1 배낭과 방문판매원 문제에 씁니다.',
    ],
    visualKind: 'bound',
    complexity: { best: 'O(n log n)', average: '한계가 좋을수록 줄어듦', worst: 'O(2ⁿ)', space: 'O(2ⁿ)' },
    defaultInput: 'cap 10 | 6:36, 5:25, 5:20',
    inputLabel: '배낭 용량 | 물건 (무게:값)',
    inputHint: '예: cap 10 | 6:36, 5:25, 5:20 (물건 2~4개)',
    pythonCode: `import heapq

cap = 10
goods = sorted([(6, 36), (5, 25), (5, 20)], key=lambda g: g[1] / g[0], reverse=True)

def bound(level, weight, value):
    # 남은 물건을 쪼개어 담을 수 있다고 볼 때의 값
    for w, v in goods[level:]:
        if weight + w > cap:
            return value + (cap - weight) * v // w
        weight, value = weight + w, value + v
    return value

best, made = 0, 1
heap = [(-bound(0, 0, 0), 0, 0, 0, 0)]  # 한계가 큰 것부터 꺼낸다
while heap and -heap[0][0] > best:
    limit, _, level, weight, value = heapq.heappop(heap)
    print("펼침: 값", value, "무게", weight, "한계", -limit)
    if level == len(goods):
        continue
    w, v = goods[level]
    for next_weight, next_value in ((weight + w, value + v), (weight, value)):
        if next_weight > cap:
            continue
        best = max(best, next_value)
        next_limit = bound(level + 1, next_weight, next_value)
        if next_limit > best:
            heapq.heappush(heap, (-next_limit, made, level + 1, next_weight, next_value))
        made += 1

print("가장 큰 값:", best)
`,
    cCode: `#include <stdio.h>

#define N 3
#define CAP 10

struct Node {
    int level, weight, value, bound, waiting;
};

// 무게에 견준 값이 큰 것부터 적어 둔다.
int w[N] = {6, 5, 5}, v[N] = {36, 25, 20};
struct Node nodes[1 << (N + 1)];
int made = 0, best = 0;

int bound(int level, int weight, int value) {
    // 남은 물건을 쪼개어 담을 수 있다고 볼 때의 값
    for (int i = level; i < N; i++) {
        if (weight + w[i] > CAP) return value + (CAP - weight) * v[i] / w[i];
        weight += w[i];
        value += v[i];
    }
    return value;
}

void make(int level, int weight, int value) {
    if (weight > CAP) return;
    if (value > best) best = value;
    int limit = bound(level, weight, value);
    nodes[made++] = (struct Node){level, weight, value, limit, limit > best};
}

int main(void) {
    make(0, 0, 0);
    while (1) {
        int pick = -1;  // 기다리는 노드 가운데 한계가 가장 큰 것
        for (int i = 0; i < made; i++) {
            if (nodes[i].waiting && (pick < 0 || nodes[i].bound > nodes[pick].bound)) pick = i;
        }
        if (pick < 0 || nodes[pick].bound <= best) break;
        struct Node now = nodes[pick];
        nodes[pick].waiting = 0;
        printf("펼침: 값 %d 무게 %d 한계 %d\\n", now.value, now.weight, now.bound);
        if (now.level == N) continue;
        make(now.level + 1, now.weight + w[now.level], now.value + v[now.level]);
        make(now.level + 1, now.weight, now.value);
    }
    printf("가장 큰 값: %d\\n", best);
    return 0;
}
`,
    practice: {
      title: '방문판매원의 아래 한계',
      difficulty: '중급',
      prompt: '모든 도시를 한 번씩 들르고 돌아오는 길의 길이는 도시마다 나가는 가장 짧은 길의 합보다 짧을 수 없습니다. 이 아래 한계를 구하세요.',
      hint: '값을 작게 하는 문제에서는 한계가 아래쪽입니다. 도시마다 자기 자신을 뺀 가장 작은 거리를 찾아 더합니다.',
      sampleInput: '0 4 1 / 4 0 2 / 1 2 0',
      expectedOutput: '4',
      starterPython: `far = [[0, 4, 1], [4, 0, 2], [1, 2, 0]]\n# 도시마다 나가는 가장 짧은 길을 더하세요\n`,
      starterC: `#include <stdio.h>\nint main(void) {\n    int far[3][3] = {{0, 4, 1}, {4, 0, 2}, {1, 2, 0}};\n    // 도시마다 나가는 가장 짧은 길을 더하세요\n    return 0;\n}\n`,
    },
  },
];
