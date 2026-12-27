import { program as main, raw } from '../src/learning/grammar/c/program';
import { checkAnswers } from './fixtures/answerCases';
import { useSnippetEngines } from './fixtures/snippetRunner';

useSnippetEngines();
const three = raw`int a, b, c; scanf("%d %d %d", &a, &b, &c);` + '\n', two = raw`int a, b; scanf("%d %d", &a, &b);` + '\n', one = raw`int n; scanf("%d", &n);` + '\n', letter = raw`char c; scanf("%c", &c);` + '\n';
checkAnswers({
  '변수와 자료형': [
    ['C-0104', ['int'], false], ['C-0104', ['long double'], false], ['C-0104', ['const double'], true],
    ['C-0105', ['%d', '%f'], false], ['C-0105', ['%.0d', '%.2f'], true], ['C-0105', ['%c', '%.2f'], false],
    ['C-0108', main(raw`int a, b; scanf("%d %d", &a, &b); a = b; b = a; printf("%d %d\n", a, b);`), false], ['C-0108', main(raw`int a, b; scanf("%d %d", &a, &b); printf("%d %d\n", b, a);`), true],
    ['C-0109', main(letter + raw`printf("%c %d\n", c + 1, c);`), false], ['C-0109', main(letter + raw`c++; printf("%c %d\n", c, c);`), true],
    ['C-0110', main(three + raw`double v = (a + b + c) / 3; printf("%.2f\n", v);`), false], ['C-0110', main(three + raw`printf("%.2f\n", a + b + c / 3.0);`), false], ['C-0110', main(three + raw`printf("%.2f\n", (double)(a + b + c) / 3);`), true],
  ],
  'printf와 scanf': [
    ['C-0204', ['&b', '&a'], true], ['C-0204', ['&a', '&a'], false],
    ['C-0205', ['%f', '%.2f'], false], ['C-0205', ['%lf', '%f'], false], ['C-0205', ['%lg', '%.2lf'], true],
    ['C-0208', main(raw`int w, h; scanf("%d %d", &w, &h); printf("넓이 %d, 둘레 %d\n", w * h, w + h * 2);`), false], ['C-0208', main(raw`int w, h; scanf("%d%d", &w, &h); printf("넓이 %d, ", w * h); printf("둘레 %d\n", 2 * w + 2 * h);`), true],
    ['C-0209', main(raw`int n; char g; double v; scanf("%d%c%lf", &n, &g, &v); printf("%d번 %c %.2f\n", n, g, v);`), false], ['C-0209', main(raw`int n; char g; double v; scanf("%d", &n); scanf(" %c", &g); scanf("%lf", &v); printf("%d번 %c %.2f\n", n, g, v);`), true],
    ['C-0210', main(raw`int a, b; scanf("%d/%d", &a, &b); double v = a / b; printf("%.3f (%.1f%%)\n", v, v * 100);`), false], ['C-0210', main(raw`int a, b; scanf("%d %d", &a, &b); printf("%.3f (%.1f%%)\n", 1.0 * a / b, 100.0 * a / b);`), false], ['C-0210', main(raw`double a, b; char c; scanf("%lf%c%lf", &a, &c, &b); printf("%.3f (%.1f%%)\n", a / b, a / b * 100);`), true],
  ],
  '연산자와 형 변환': [
    ['C-0304', ['%', '/'], false], ['C-0304', ['/', '- won / 1000 *'], false], ['C-0304', ['/ 10 / 100 * 1000 /', '%'], true],
    ['C-0305', ['int', 'int'], false], ['C-0305', ['long double', 'int'], true], ['C-0305', ['double', 'double'], false],
    ['C-0308', main(two + raw`int c = b - a; printf("%d %d\n", c / 500, c / 100);`), false], ['C-0308', main(two + raw`int c = b - a; int big = c / 500; printf("%d %d\n", big, (c - big * 500) / 100);`), true],
    ['C-0309', main(one + raw`printf("%d\n", n % 2 == 1);`), false], ['C-0309', main(one + raw`printf("%d\n", n % 2);`), false], ['C-0309', main(one + raw`printf("%d\n", n % 2 * (n % 2));`), true],
    ['C-0310', main(two + raw`printf("%d\n", a * b);`), false], ['C-0310', main(two + raw`long long p = (long long)(a * b); printf("%lld\n", p);`), false], ['C-0310', main(raw`long long a, b; scanf("%lld %lld", &a, &b); printf("%lld\n", a * b);`), true],
  ],
});
