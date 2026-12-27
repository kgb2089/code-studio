import { program as main, raw } from '../src/learning/grammar/c/program';
import { checkAnswers } from './fixtures/answerCases';
import { useSnippetEngines } from './fixtures/snippetRunner';

useSnippetEngines();
const three = raw`int a, b, c; scanf("%d %d %d", &a, &b, &c);` + '\n', calc = raw`int a, b; char op; scanf("%d %c %d", &a, &op, &b);` + '\n', date = raw`int y, m; scanf("%d %d", &y, &m);` + '\n', one = raw`int n; scanf("%d", &n);` + '\n';
const cube = one + raw`printf("%d\n", cube(n));`, digits = one + raw`printf("%d\n", digits(n));`, primes = one + raw`int c = 0; for (int i = 1; i <= n; i++) c += isPrime(i); printf("%d\n", c);`;
checkAnswers({
  조건문: [
    ['C-0404', [':', '?'], false], ['C-0404', ['? b :', '- a +'], false], ['C-0404', ['? b - b +', ':'], true],
    ['C-0405', ['case', 'continue'], false], ['C-0405', ['case', ';'], false], ['C-0405', ['case', 'if (menu == 1) break'], true],
    ['C-0408', main(three + raw`if (a > b && a > c) printf("%d\n", a); else if (b > a && b > c) printf("%d\n", b); else printf("%d\n", c);`), false], ['C-0408', main(three + raw`int m = 0; if (a > m) m = a; if (b > m) m = b; if (c > m) m = c; printf("%d\n", m);`), false], ['C-0408', main(three + raw`int m = a > b ? a : b; printf("%d\n", m > c ? m : c);`), true],
    ['C-0409', main(calc + raw`if (b == 0) printf("0으로 나눌 수 없습니다\n"); else if (op == '+') printf("%d\n", a + b); else if (op == '-') printf("%d\n", a - b); else if (op == '*') printf("%d\n", a * b); else printf("%d\n", a / b);`), false], ['C-0409', main(calc + raw`if (op == '+') printf("%d\n", a + b); else if (op == '-') printf("%d\n", a - b); else if (op == '*') printf("%d\n", a * b); else if (b) printf("%d\n", a / b); else printf("0으로 나눌 수 없습니다\n");`), true],
    ['C-0410', main(date + raw`if (m == 2) printf("%d\n", y % 4 == 0 ? 29 : 28); else printf("%d\n", m == 4 || m == 6 || m == 9 || m == 11 ? 30 : 31);`), false], ['C-0410', main(date + raw`int l = y % 400 == 0 || (y % 4 == 0 && y % 100); if (m == 2) printf("%d\n", 28 + l); else printf("%d\n", m % 2 ? 31 : 30);`), false], ['C-0410', main(date + raw`int d[] = {31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31}; int l = y % 400 == 0 || (y % 4 == 0 && y % 100); printf("%d\n", d[m - 1] + (m == 2 && l));`), true],
  ],
  반복문: [
    ['C-0504', ['<', 'i++'], false], ['C-0504', ['<=', 'i += 2'], false], ['C-0504', ['- 1 <', 'i++'], true],
    ['C-0505', ['>', 'count++'], false], ['C-0505', ['==', 'count + 1'], false], ['C-0505', ['>=', 'count = count + 1'], true],
    ['C-0508', main(one + raw`for (int i = 0; i < n; i++) { for (int j = 0; j < i; j++) printf("*"); printf("\n"); }`), false], ['C-0508', main(one + raw`for (int i = 1; i <= n; i++) { int j = i; while (j--) putchar('*'); putchar('\n'); }`), true],
    ['C-0509', main(raw`int x, m = 0, c = 0; while (scanf("%d", &x) == 1) { if (x > m) m = x; c++; } printf("%d %d\n", m, c);`), false], ['C-0509', main(raw`int x, m = 0, c = 0; while (scanf("%d", &x) == 1) { if (c == 0 || x > m) m = x; c++; } printf("%d %d\n", m, c);`), true],
    ['C-0510', main(one + raw`int r = 0; while (n > 0) { r = r * 10 + n % 10; n /= 10; } printf("%d\n", r);`), false], ['C-0510', main(one + raw`while (n > 0) { printf("%d", n % 10); n /= 10; } printf("\n");`), false], ['C-0510', main(one + raw`while (n % 10 == 0) n /= 10; while (n > 0) { printf("%d", n % 10); n /= 10; } printf("\n");`), true],
  ],
  함수: [
    ['C-0604', ['void', 'return'], false], ['C-0604', ['int', 'printf("%d", 0),'], false], ['C-0604', ['static int', 'return'], true],
    ['C-0605', ['int', 'double'], false], ['C-0605', ['double', 'int'], false], ['C-0605', ['double', 'long double'], true],
    ['C-0608', main(cube, raw`int cube(int n) { return n ^ 3; }`), false], ['C-0608', main(cube, raw`void cube(int n) { printf("%d\n", n * n * n); }`), false], ['C-0608', main(cube, raw`int cube(int n) { int r = 1; for (int i = 0; i < 3; i++) r *= n; return r; }`), true],
    ['C-0609', main(digits, raw`int digits(int n) { int c = 0; while (n > 0) { n /= 10; c++; } return c; }`), false], ['C-0609', main(digits, raw`int digits(int n) { return n < 10 ? 1 : 1 + digits(n / 10); }`), true],
    ['C-0610', main(primes, raw`int isPrime(int n) { for (int i = 2; i < n; i++) { if (n % i == 0) return 0; } return 1; }`), false], ['C-0610', main(primes, raw`int isPrime(int n) { if (n < 2) return 0; for (int i = 2; i < n; i++) { if (n % i == 0) return 0; else return 1; } return 1; }`), false], ['C-0610', main(primes, raw`int isPrime(int n) { int c = 0; for (int i = 1; i <= n; i++) c += n % i == 0; return c == 2; }`), true],
  ],
});
