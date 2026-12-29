import { packageForModule } from '../engines/packages/catalog';
import { javascriptFallback, javascriptRules } from './javascript';
import type { Diagnostic, DiagnosticHelp, ExecutionResult } from '../types/ide';

// 진단은 편집기와 공유한다. 번역으로 덮어쓰지 않고 화면용 안내만 별도로 고른다.
function help(title: string, first: string, second: string): DiagnosticHelp {
  return { title, checks: [first, second] };
}

type Rule = readonly [RegExp, DiagnosticHelp];

const python: Rule[] = [
  [/^SyntaxError: expected ':'/, help('조건문이나 선언 끝에 콜론이 필요합니다.',
    '표시된 줄에서 if, for, while, def 등의 머리 부분을 찾으세요.',
    '조건이나 매개변수 뒤에 콜론을 붙이고 다음 줄을 한 단계 들여 쓰세요.')],
  [/^SyntaxError: (?:unterminated|EOL while scanning|EOF while scanning)/, help('문자열이 끝나기 전에 줄이나 파일이 끝났습니다.',
    '문자열을 시작한 작은따옴표나 큰따옴표를 찾으세요.',
    '끝에도 같은 따옴표가 있는지, 바로 앞의 역슬래시가 끝 따옴표를 가리지는 않는지 보세요.')],
  [/^SyntaxError: (?:.*was never closed|unmatched|closing parenthesis)/, help('여는 괄호와 닫는 괄호의 짝을 확인하세요.',
    '표시된 줄과 그 앞줄에서 (, [, {가 시작되는 곳을 찾으세요.',
    '가장 안쪽부터 같은 종류의 괄호로 닫았는지 확인하세요.')],
  [/^SyntaxError:/, help('Python이 문장의 구조를 읽지 못했습니다.',
    '오류 표시 근처와 바로 앞줄에서 괄호, 따옴표, 쉼표가 빠졌는지 살펴보세요.',
    '조건식의 비교에는 ==를, 값을 넣을 때는 =를 썼는지 확인하세요.')],
  [/^(?:IndentationError|TabError):/, help('들여쓰기로 구분하는 코드 묶음이 맞지 않습니다.',
    '콜론 다음에 실행할 문장이 한 단계 더 들어갔는지 보세요.',
    '같은 묶음의 줄을 나란히 맞추고 탭과 공백을 섞지 마세요.')],
  [/^UnboundLocalError:/, help('함수 안에서 지역 변수에 값을 넣기 전에 읽었습니다.',
    '함수에서 이 변수에 처음 값을 넣는 줄과 처음 읽는 줄을 찾으세요.',
    '조건이 거짓이거나 반복이 한 번도 돌지 않아도 읽기 전에 값이 정해지는지 확인하세요.')],
  [/^NameError:/, help('현재 위치에서 이 이름을 찾지 못했습니다.',
    '원문에 나온 이름과 선언한 이름의 철자와 대소문자를 비교하세요.',
    '그 줄을 실행하기 전에 같은 범위에서 값을 넣거나 필요한 이름을 불러왔는지 보세요.')],
  [/^ZeroDivisionError:/, help('0으로 나누거나 나머지를 구하려 했을 수 있습니다.',
    '나눗셈이나 나머지 연산 직전에 나누는 값을 출력해 보세요.',
    '그 값이 0이 되는 입력을 찾아 필요한 경우 연산 전에 따로 처리하세요.')],
  [/^IndexError:/, help('요청한 위치에 원소가 없습니다.',
    '접근 직전의 인덱스와 len()으로 구한 길이를 비교하세요.',
    '길이가 n이면 0부터 세는 인덱스는 0부터 n-1까지, 음수는 -n부터 -1까지입니다. 빈 목록에는 원소가 없습니다.')],
  [/^KeyError(?::|$)/, help('요청한 키를 찾지 못했을 수 있습니다.',
    '실제 키 목록과 찾는 키의 철자와 자료형을 확인하세요. 숫자 1과 문자열 "1"은 다릅니다.',
    '키가 없어도 되는 경우에는 in으로 먼저 검사하거나 get()에 기본값을 지정하세요.')],
  [/^ValueError: (?:invalid literal for int|could not convert string to float)/, help('입력값을 요청한 숫자로 변환할 수 없습니다.',
    '변환하기 직전의 값을 repr()로 출력해 빈 문자열이나 구분 문자를 확인하세요.',
    '한 줄에 여러 수가 있다면 split()으로 나누고 각 값이 정수인지 실수인지 확인하세요.')],
  [/^ValueError: (?:too many|not enough) values to unpack/, help('나눠 담을 값의 수와 변수 수가 맞지 않습니다.',
    '대입문의 왼쪽 변수와 오른쪽에서 나온 값의 개수를 세어 보세요.',
    '입력을 나누는 구분자와 비어 있는 항목이 있는지 확인하세요.')],
  [/^ValueError:/, help('함수에 전달한 값이 허용되는 조건에 맞지 않을 수 있습니다.',
    '원문에 나온 연산 직전의 값과 입력 형식을 확인하세요.',
    '허용 범위 안의 작은 값으로 실행해 어떤 값에서 달라지는지 비교하세요.')],
  [/^TypeError: .*not callable/, help('함수처럼 호출할 수 없는 값에 괄호를 붙였습니다.',
    '괄호 바로 앞 이름의 값을 확인하고 함수 이름에 다른 값을 넣었는지 보세요.',
    '리스트에서 원소를 꺼내려 했다면 소괄호 대신 대괄호를 쓰세요.')],
  [/^TypeError:/, help('값의 자료형이나 함수에 전달한 인자가 맞지 않습니다.',
    '연산에 쓰인 값을 type()으로 확인하세요. input()으로 받은 값은 문자열입니다.',
    '함수를 호출했다면 인자의 개수와 순서를, 연산이라면 양쪽 값의 자료형을 비교하세요.')],
  [/^AttributeError:/, help('이 값에서 요청한 속성이나 메서드를 찾지 못했습니다.',
    '점 앞에 있는 값이 None인지, 예상한 자료형인지 확인하세요.',
    '해당 자료형에서 제공하는 이름과 철자를 비교하고 함수의 반환값도 확인하세요.')],
  [/^EOFError(?::|$)/, help('더 읽을 표준 입력이 없습니다.',
    'input()이 반복문 안에서 몇 번 호출되는지 세어 보세요.',
    '실행 전 표준 입력 탭 또는 해당 테스트 케이스에 필요한 줄을 모두 넣으세요.')],
  [/^RecursionError:/, help('함수 호출이 너무 깊게 이어졌습니다.',
    '더 호출하지 않고 값을 돌려주는 종료 조건이 있는지 찾으세요.',
    '작은 입력에서 인자가 호출할 때마다 종료 조건에 가까워지는지 추적하세요.')],
  [/^(?:ModuleNotFoundError|ImportError):/, help('모듈이나 그 안의 이름을 불러오지 못했습니다.',
    'import에 쓴 모듈명과 프로젝트 파일명, 불러올 이름을 확인하세요.',
    '같은 이름의 다른 파일이 있는지, 현재 브라우저의 Python 엔진에서 제공하는 모듈인지 확인하세요.')],
  [/^FileNotFoundError:/, help('요청한 파일이나 폴더를 찾지 못했습니다.',
    '파일이 현재 프로젝트에 있는지 확인하세요. 기기의 다른 폴더는 자동으로 연결되지 않습니다.',
    '프로젝트 루트에서 시작한 상대 경로와 실제 파일명의 대소문자를 비교하세요.')],
  [/^AssertionError(?::|$)/, help('assert로 검사한 조건이 충족되지 않았습니다.',
    '검사 직전의 실제 값과 기대값을 나란히 출력해 보세요.',
    '처음으로 두 값이 달라지는 계산이나 입력을 찾으세요.')],
];

const clang: Rule[] = [
  [/^undefined symbol: main$/, help('실행을 시작할 main 함수가 없습니다.',
    '프로그램은 언제나 main에서 시작합니다. main이 있는 파일을 열고 실행하세요.',
    '함수만 모아 둔 파일이라면 그 함수를 부르는 main이 프로젝트에 하나 있을 때 이 파일에서도 실행할 수 있습니다.')],
  [/^undefined symbol:/, help('연결 단계에서 이름에 해당하는 정의를 찾지 못했습니다.',
    '선언만 있고 본문이 없을 때 나옵니다. 원문의 이름과 함수 본문 또는 변수 정의의 철자를 비교하세요.',
    '본문을 다른 파일에 두었다면 main이 없는 .c 파일인지, static이 붙어 있지는 않은지 확인하세요. 프로젝트의 .c 파일은 필요할 때 함께 컴파일합니다.')],
  [/^duplicate symbol:/, help('연결 단계에서 같은 이름의 정의가 두 번 나왔습니다.',
    '표시된 파일마다 그 이름의 함수 본문이나 변수 정의가 있습니다. 하나만 남기세요.',
    '헤더에는 선언만 적고 정의는 .c 파일 하나에 둡니다. 전역 변수는 헤더에 extern으로 선언하세요. 그 파일 안에서만 쓴다면 static을 붙이세요.')],
  [/^function signature mismatch:/, help('선언과 정의의 자료형이 서로 다릅니다. 이대로 부르면 실행이 멈춥니다.',
    '헤더에 적은 선언과 .c 파일의 함수 첫 줄에서 돌려줄 자료형과 받을 값을 비교하세요.',
    '정의가 있는 .c 파일에서도 자기 헤더를 포함하면 컴파일할 때 바로 알 수 있습니다.')],
  [/^expected ';'/, help('문장을 끝내는 세미콜론이 필요합니다.',
    '표시된 위치와 바로 앞줄에서 선언이나 식이 끝나는 곳을 찾으세요.',
    '문장 끝에 ;가 있는지 확인하세요. if나 for의 조건 뒤에 무조건 붙이면 본문이 따로 실행될 수 있습니다.')],
  [/^(?:expected '[)}\]]'|extraneous closing|unmatched)/, help('괄호의 짝이나 위치를 확인하세요.',
    '진단 근처에서 닫아야 할 괄호를 찾고, 관련 메모가 있다면 여는 위치도 확인하세요.',
    '함수 호출, 배열 인덱스, 코드 블록을 안쪽부터 차례대로 닫았는지 보세요.')],
  [/^missing terminating/, help('따옴표로 시작한 부분이 끝나지 않았습니다.',
    '문자는 작은따옴표, 문자열은 큰따옴표로 감쌌는지 확인하세요.',
    '닫는 따옴표 앞의 역슬래시와 문자열 중간의 줄바꿈을 확인하세요.')],
  [/^use of undeclared identifier/, help('사용한 이름의 선언을 찾지 못했습니다.',
    '오류에 나온 이름의 철자와 대소문자를 선언한 곳과 비교하세요.',
    '사용하는 줄보다 앞에서 선언했고 그 선언이 같은 중괄호 범위 안에서 보이는지 확인하세요.')],
  [/^(?:call to undeclared function|implicit declaration of function)/, help('호출한 함수의 선언을 찾지 못했습니다.',
    '함수 이름의 철자와 필요한 헤더를 확인하세요. printf나 scanf는 <stdio.h>에 선언되어 있습니다.',
    '직접 만든 함수라면 호출 전에 매개변수와 반환형을 적은 함수 선언이 보이는지 확인하세요.')],
  [/^['"<].+['">] file not found/, help('포함하려는 헤더 파일을 찾지 못했습니다.',
    'include에 쓴 경로와 파일명의 대소문자를 확인하세요.',
    '직접 만든 헤더는 따옴표로 감싸고 현재 소스 파일에서 헤더까지의 상대 경로를 확인하세요.')],
  [/^(?:redefinition of|conflicting types for|redeclaration of)/, help('같은 이름의 선언이나 정의가 서로 충돌합니다.',
    '이전 선언을 가리키는 메모와 현재 줄을 함께 보세요.',
    '반환형과 매개변수를 맞추고 같은 범위에 정의가 중복되지 않도록 하세요.')],
  [/^(?:too many|too few) arguments/, help('함수 호출에 넘긴 인자의 수가 맞지 않습니다.',
    '함수 선언의 매개변수와 호출할 때 전달한 값의 개수를 비교하세요.',
    '괄호와 쉼표의 위치를 확인하고 각 인자의 순서와 자료형도 맞춰 보세요.')],
  [/^(?:format specifies type|more .* conversions than data arguments|data argument not used by format string|invalid conversion specifier)/, help('서식 문자열과 전달한 인자가 맞지 않습니다.',
    '서식 지정자와 뒤의 인자를 왼쪽부터 하나씩 대응시켜 보세요.',
    'int 값은 printf에서 %d로 출력합니다. scanf의 %d에는 int 변수의 주소를 전달하세요.')],
  [/^(?:incompatible pointer|incompatible integer|passing .*incompatible|assigning .*incompatible|initializing .*incompatible)/, help('기대하는 자료형과 전달한 값이 다릅니다.',
    '원문에 나온 두 자료형에서 포인터를 나타내는 별표의 개수를 비교하세요.',
    '값과 주소 중 어느 쪽이 필요한지 확인한 뒤 & 또는 *의 사용 위치를 검토하세요.')],
  [/^(?:array index|index .*out of bounds)/, help('배열 범위를 벗어난 위치에 접근할 수 있습니다.',
    '원소가 n개라면 인덱스가 0 이상 n 미만인지 확인하세요.',
    '반복문의 마지막 값과 배열 크기를 비교하세요. C에서는 범위를 벗어나도 즉시 멈추지 않을 수 있습니다.')],
  [/^(?:division|remainder) by zero/, help('0으로 나누거나 나머지를 구하는 연산이 있습니다.',
    '나누는 값이 0이 되는 경로를 찾으세요.',
    '그 경우를 연산하기 전에 따로 처리하고 경계 입력으로 다시 확인하세요.')],
  [/^unused (?:variable|parameter|function|label)/, help('선언했지만 사용하지 않은 항목이 있습니다.',
    '원문에 나온 이름을 실제 계산에서 사용하는지 확인하세요.',
    '비슷한 다른 이름을 잘못 사용했는지 살펴보고 필요 없는 선언만 정리하세요.')],
  [/^(?:non-void function|control reaches end|function .* should return a value)/, help('함수가 값을 돌려주지 않는 경로가 있을 수 있습니다.',
    '함수의 반환형을 확인하고 각 조건에서 return까지 도달하는지 따라가세요.',
    '함수가 반환해야 하는 자료형에 맞는 값을 모든 필요한 경로에서 돌려주세요.')],
  [/^(?:expected expression|expected identifier|expected parameter|expected statement|expected function body)/, help('필요한 식이나 문장을 읽지 못했습니다.',
    '표시된 곳과 바로 앞줄에서 연산자 뒤의 값이나 선언이 빠졌는지 살펴보세요.',
    '괄호, 쉼표와 세미콜론의 위치를 확인한 뒤 첫 오류부터 다시 컴파일하세요.')],
];

/** 받을 수 있는 패키지가 없어서 생긴 오류면 그 패키지다. */
export function missingPackage(message: string) {
  const module = /^ModuleNotFoundError: No module named '(\w+)'/.exec(message)?.[1];
  return module ? packageForModule(module) : undefined;
}

export function explainDiagnostic(language: ExecutionResult['language'], d: Diagnostic): DiagnosticHelp | undefined {
  if (d.severity === 'info') return;
  const missing = language === 'python' ? missingPackage(d.message) : undefined;
  if (missing) return help(`${missing.name} 패키지를 받아야 쓸 수 있는 모듈입니다.`,
    '인터넷에 연결하고 아래 단추나 설정의 Python 패키지에서 받으세요. 한 번 받으면 오프라인에서도 쓸 수 있습니다.',
    '받은 뒤에도 같은 오류가 나면 import에 쓴 이름의 철자를 확인하세요.');
  const rules = language === 'python' ? python : language === 'c' ? clang : javascriptRules;
  const match = rules.find(([pattern]) => pattern.test(d.message));
  if (match) return match[1];
  if (language === 'javascript') return javascriptFallback;
  return language === 'python'
    ? help('원문에서 예외 이름과 발생한 줄을 함께 확인하세요.',
      '실행 결과에서 마지막 예외 메시지를 읽고 그 위에 표시된 내 파일의 줄을 찾으세요.',
      '해당 줄 직전의 값과 입력을 확인하고 작은 입력으로 다시 실행하세요.')
    : help('원문과 앞뒤 코드를 함께 확인하세요.',
      '표시된 줄과 바로 앞줄을 살펴보세요. 관련 메모가 있다면 이전 선언 위치도 확인하세요.',
      '여러 진단이 있다면 첫 오류부터 한 곳씩 수정하고 다시 컴파일하세요.');
}

// 위치가 없는 실행 실패도 안내하되, 파일이나 줄을 추측해 진단을 만들지는 않는다.
export function explainExecution(result: ExecutionResult): DiagnosticHelp | undefined {
  const {language, diagnostics, terminatedReason: reason, exitCode, ok} = result;
  if (reason === 'user') return;
  if (reason === 'timeout') return help('제한 시간 안에 작업이 끝나지 않았습니다.',
    '입력을 줄여 일반 실행으로 확인하고 반복문의 종료 조건과 값이 변하는지 살펴보세요.',
    '재귀의 종료 조건도 확인하세요. C17에서는 컴파일과 추적 준비에도 시간이 듭니다.');
  if (reason === 'output_limit' || (ok && (result.stdoutTruncated || result.truncatedOutput))) return help('출력이 길어서 뒷부분이 잘렸습니다.',
    '반복문 안에서 같은 값을 계속 출력하는지 확인하세요.',
    '입력이나 출력 횟수를 줄여 전체 결과가 나오는지 확인하세요.');
  const error = diagnostics.find(d => d.severity === 'error');
  if (error) return explainDiagnostic(language, error);
  if (ok) {
    const warning = diagnostics.find(d => d.severity === 'warning');
    return warning && explainDiagnostic(language, warning);
  }
  if (reason === 'compile_error' || result.compiled === false) {
    if (language === 'c' && /(?:^|\n)(?:wasm-ld|ld\.lld)(?:[^:\n]*): error: .*undefined symbol:/.test(result.compileOutput ?? '')) {
      return help('연결 단계에서 이름에 해당하는 정의를 찾지 못했습니다.',
        '원문에 나온 이름과 함수 본문 또는 변수 정의의 철자를 비교하세요.',
        '본문을 다른 파일에 두었다면 main이 없는 .c 파일인지 확인하세요. 프로젝트의 .c 파일은 필요할 때 함께 컴파일합니다.');
    }
    return help('컴파일 결과에서 실패한 단계를 확인하세요.',
      '실행 결과에서 첫 오류 메시지와 파일 경로를 읽으세요.',
      '실행 추적 중이었다면 일반 실행과 비교하세요. 추적용 코드만 실패할 수도 있습니다.');
  }
  if (language === 'c' && exitCode === null && result.compiled && result.stderr.includes('WebAssembly Trap')) {
    return help('컴파일 후 실행 중에 WebAssembly가 멈췄습니다.',
      '표준 오류의 마지막 메시지와 멈추기 전의 출력 또는 추적 단계를 보세요.',
      '배열 범위, 포인터가 가리키는 주소, 나누는 값이 0인지 차례로 확인하세요.');
  }
  if (exitCode !== null && exitCode !== 0) {
    return help(`프로그램이 종료 코드 ${exitCode}로 끝났습니다.`,
      language === 'c' ? 'main에서 돌려준 값과 exit()에 넘긴 값을 확인하세요.'
        : language === 'javascript' ? 'process.exit()이나 process.exitCode로 종료 값을 직접 지정했는지 확인하세요.'
        : 'sys.exit()나 SystemExit로 종료 값을 직접 지정했는지 확인하세요.',
      '의도한 종료 값인지 확인하고, 같은 입력에서 종료 직전까지 어떤 조건을 거쳤는지 살펴보세요.');
  }
  return help('실행을 마치지 못했습니다.',
    '실행 결과에 표시된 원문과 엔진 준비 상태를 먼저 확인하세요.',
    '짧은 예제도 같은 상태로 멈추는지 확인하고, 문제가 계속되면 디버그 정보에서 엔진을 초기화한 뒤 다시 시도하세요.');
}
