import { program as main, raw } from '../src/learning/grammar/c/program';
import { checkAnswers } from './fixtures/answerCases';
import { useSnippetEngines } from './fixtures/snippetRunner';

// 없는 칸이나 정하지 않은 포인터를 쓰는 답은 결과가 정해지지 않으므로 표에 넣지 않는다.
useSnippetEngines();
const text = ['stdio.h', 'string.h'];
const list = raw`int n, a[100]; scanf("%d", &n); for (int i = 0; i < n; i++) scanf("%d", &a[i]);` + '\n', word = raw`char s[51]; scanf("%50s", s);` + '\n';
const cipher = raw`int k; char s[90]; scanf("%d ", &k); fgets(s, sizeof s, stdin);` + '\n';
const twice = raw`int n; scanf("%d", &n); twice(&n); printf("%d\n", n);`, range = list + raw`int low, high; range(a, n, &low, &high); printf("%d %d\n", low, high);`;
const squeeze = raw`char s[90]; fgets(s, sizeof s, stdin); s[strcspn(s, "\n")] = '\0'; squeeze(s); printf("[%s]\n", s);`;
checkAnswers({
  배열: [
    ['C-0704', ['< 2 && i <', 'i'], false], ['C-0704', ['<', '0'], false], ['C-0704', ['<', 'n - 1 - i'], true],
    ['C-0705', ['10', ' = 1'], false], ['C-0705', ['5', '++'], false], ['C-0705', ['10', '-= -1'], true],
    ['C-0708', main(list + raw`for (int i = n - 1; i > 0; i--) printf("%d ", a[i]); printf("\n");`), false], ['C-0708', main(list + raw`for (int i = 0; i < n; i++) printf("%d ", a[n - 1 - i]); printf("\n");`), true],
    ['C-0709', main(list + raw`int t = 0, c = 0; for (int i = 0; i < n; i++) t += a[i]; double m = t / n; for (int i = 0; i < n; i++) c += a[i] > m; printf("%d\n", c);`), false], ['C-0709', main(list + raw`int t = 0, c = 0; for (int i = 0; i < n; i++) t += a[i]; for (int i = 0; i < n; i++) c += a[i] * n >= t; printf("%d\n", c);`), false], ['C-0709', main(list + raw`int t = 0, c = 0; for (int i = 0; i < n; i++) t += a[i]; for (int i = 0; i < n; i++) c += a[i] * n > t; printf("%d\n", c);`), true],
    ['C-0710', main(list + raw`int r = 1, b = 1; for (int i = 1; i < n; i++) { if (a[i] > a[i - 1]) r++; else { if (r > b) b = r; r = 1; } } printf("%d\n", b);`), false], ['C-0710', main(list + raw`int r = 1, b = 1; for (int i = 1; i < n; i++) { if (a[i] >= a[i - 1]) r++; else r = 1; if (r > b) b = r; } printf("%d\n", b);`), false], ['C-0710', main(list + raw`int b = 1; for (int i = 0; i < n; i++) { int j = i; while (j + 1 < n && a[j + 1] > a[j]) j++; if (j - i + 1 > b) b = j - i + 1; } printf("%d\n", b);`), true],
  ],
  문자열: [
    ['C-0804', ['%3s', 'name'], false], ['C-0804', ['%c', 'name'], false], ['C-0804', ['%[a-z]', 'name'], true],
    ['C-0805', ["'a'", 'n++'], false], ['C-0805', ["'n'", 'n++'], false], ['C-0805', ['""[0]', 'n = n + 1'], true],
    ['C-0808', main(word + raw`printf("%d %c\n", (int)strlen(s), s[strlen(s)]);`, '', text), false], ['C-0808', main(word + raw`int n = 0; while (s[n]) n++; printf("%d %c\n", n, s[n - 1]);`), true],
    ['C-0809', main(word + raw`for (int i = 0; s[i]; i++) { if (s[i] >= 'a' && s[i] <= 'z') s[i] -= 32; if (s[i] >= 'A' && s[i] <= 'Z') s[i] += 32; } printf("%s\n", s);`), false], ['C-0809', main(word + raw`for (int i = 0; s[i]; i++) { if (s[i] >= 'a') s[i] -= 32; else s[i] += 32; } printf("%s\n", s);`), false], ['C-0809', main(word + raw`for (int i = 0; s[i]; i++) putchar(islower(s[i]) ? toupper(s[i]) : tolower(s[i])); putchar('\n');`, '', ['stdio.h', 'ctype.h']), true],
    ['C-0810', main(cipher + raw`for (int i = 0; s[i]; i++) if (s[i] >= 'a' && s[i] <= 'z') s[i] += k; printf("%s", s);`), false], ['C-0810', main(cipher + raw`for (int i = 0; s[i]; i++) if (s[i] >= 'a' && s[i] <= 'z') s[i] = (s[i] + k) % 26 + 'a'; printf("%s", s);`), false], ['C-0810', main(cipher + raw`for (int i = 0; s[i]; i++) if (s[i] >= 'a' && s[i] <= 'z') s[i] = s[i] + k > 'z' ? s[i] + k - 26 : s[i] + k; printf("%s", s);`), true],
  ],
  포인터: [
    ['C-0904', ['*', '&'], false], ['C-0904', ['& ', '0[p] = 0, *'], true],
    ['C-0905', ['a', 'old'], false], ['C-0905', ['*a', '*a'], false], ['C-0905', ['*(a + 0)', 'old'], true],
    ['C-0908', main(twice, raw`void twice(int *n) { int m = *n; m *= 2; }`), false], ['C-0908', main(twice, raw`int twice(int *n) { return *n * 2; }`), false], ['C-0908', main(twice, raw`void twice(int *p) { p[0] += p[0]; }`), true],
    ['C-0909', main(range, raw`void range(const int *a, int n, int *low, int *high) { *low = 0; *high = 0; for (int i = 0; i < n; i++) { if (a[i] < *low) *low = a[i]; if (a[i] > *high) *high = a[i]; } }`), false], ['C-0909', main(range, raw`void range(const int *a, int n, int *low, int *high) { *low = *high = *a; for (int i = 1; i < n; i++) { if (a[i] < *low) *low = a[i]; else if (a[i] > *high) *high = a[i]; } }`), true],
    ['C-0910', main(squeeze, raw`void squeeze(char *s) { char *t = s; while (*s) { if (*s != ' ') *t++ = *s; s++; } }`, text), false], ['C-0910', main(squeeze, raw`void squeeze(char *s) { for (int i = 0; s[i]; i++) if (s[i] == ' ') memmove(s + i, s + i + 1, strlen(s + i)); }`, text), false], ['C-0910', main(squeeze, raw`void squeeze(char *s) { int j = 0; for (int i = 0; s[i]; i++) if (s[i] != ' ') s[j++] = s[i]; s[j] = '\0'; }`, text), true],
  ],
});
