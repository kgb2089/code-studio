import { blank, fix, on, read, topic, write } from './make';

export const select = topic('SQL-01', 'library', '조회와 열 고르기', '표에서 필요한 열만 고르고, 계산하고, 이름을 붙입니다.', [
  { title: '표와 질의', text: ['관계형 데이터베이스는 자료를 **표**에 나누어 담습니다. 가로 한 줄이 **행**, 세로 한 칸이 **열**입니다.', '`SELECT`에는 보고 싶은 열을, `FROM`에는 표의 이름을 적습니다. 문장은 `;`으로 끝냅니다. SQL의 낱말은 대문자와 소문자를 구분하지 않지만, 이 앱에서는 읽기 쉽게 대문자로 적습니다.'], sql: 'SELECT title, author\nFROM books;' },
  { title: '모든 열과 계산한 열', text: ['`*`는 모든 열을 뜻합니다. 표를 처음 살펴볼 때 편하지만, 프로그램에 넣는 질의에는 필요한 열만 적는 편이 안전합니다. 표에 열이 늘어도 결과가 바뀌지 않기 때문입니다.', '열 자리에는 계산식도 적을 수 있습니다. `AS`로 결과의 이름을 붙입니다. 저장된 값은 바뀌지 않습니다.'], sql: 'SELECT title, price, price * 0.9 AS sale\nFROM books;' },
  { title: '글자 잇기와 중복 없애기', text: ['`||`는 글자를 잇습니다. 글자 값은 작은따옴표로 감쌉니다.', '`DISTINCT`는 고른 열의 값이 모두 같은 행을 하나만 남깁니다.'], sql: "SELECT DISTINCT category || '책' AS kind\nFROM books;" },
], [
  { wrong: 'SELECT title author FROM books;', why: '쉼표를 빠뜨리면 오류가 아니라 title 열에 author라는 이름을 붙인 것이 됩니다. 열이 하나 적게 나오면 쉼표부터 확인하세요.' },
  { wrong: 'SELECT "서울" FROM members;', why: '글자 값은 작은따옴표로 감쌉니다. 큰따옴표는 표나 열의 이름을 감쌀 때 씁니다.' },
], [
  write('입문', '책 제목과 가격', '`books`에서 책의 `title`과 `price`를 차례대로 고르세요.', 'SELECT title, price FROM books;', '열 이름 사이에 쉼표를 넣습니다.', 'SELECT에 적은 차례대로 열이 나옵니다.'),
  read('입문', '이름에 글자 잇기', '이 질의의 결과를 적으세요.', "SELECT name || '님' AS hello\nFROM members\nWHERE id = 1;", 'id가 1인 회원의 이름에 글자를 잇습니다.', '||는 두 글자를 이어 하나의 값으로 만듭니다.'),
  blank('입문', '이름 붙이기', '책값의 두 배를 `twice`라는 이름으로 고르려고 합니다. 빈칸을 채우세요.', 'SELECT title, price * 2 [[AS]] twice\nFROM [[books]];', '첫 번째는 이름을 붙이는 낱말, 두 번째는 표의 이름입니다.', 'AS 뒤에 적은 이름이 결과 표의 열 이름이 됩니다.'),
  write('입문', '분류의 종류', '`books`에 있는 `category`를 겹치지 않게 한 번씩만 고르세요.', 'SELECT DISTINCT category FROM books;', 'SELECT 바로 뒤에 중복을 없애는 낱말을 적습니다.', 'DISTINCT는 고른 열의 값이 모두 같은 행을 하나만 남깁니다.'),
  fix('기초', '열이 하나만 나온다', '회원의 이름과 도시를 고르려는데 열이 하나만 나옵니다. 고치세요.', 'SELECT name city\nFROM members;', 'SELECT name, city\nFROM members;', 'name과 city 사이를 보세요.', '쉼표가 없으면 name을 city라는 이름으로 보여 줍니다. 오류가 나지 않아 찾기 어렵습니다.'),
  write('기초', '할인한 가격', '책의 `title`과, 가격에서 1000원을 뺀 값을 `sale`이라는 이름으로 고르세요.', 'SELECT title, price - 1000 AS sale FROM books;', '열 자리에 계산식을 적을 수 있습니다.', '계산한 값은 결과에만 나오고 표의 price는 그대로입니다.'),
  read('기초', '나눗셈의 값', '이 질의의 결과를 적으세요.', 'SELECT 7 / 2 AS a, 7 / 2.0 AS b;', '정수끼리 나눌 때와 소수가 섞였을 때를 구분하세요.', 'SQLite는 정수끼리 나누면 소수 부분을 버립니다. 한쪽이 소수이면 결과도 소수입니다.'),
  on('shop', blank('기초', '재고의 값어치', '상품의 이름과 가격 곱하기 재고를 고릅니다. 빈칸을 채우세요.', 'SELECT name, price [[*]] stock AS total\nFROM products;', '곱하기 기호를 적습니다.', '행마다 그 행의 price와 stock으로 계산합니다.')),
  on('shop', write('기초', '한 줄로 소개하기', "`products`에서 `공책 (문구)`처럼 이름, 빈칸 하나, 괄호로 감싼 분류를 이은 값을 고르세요. 열은 하나입니다.", "SELECT name || ' (' || category || ')' AS label FROM products;", "'||'로 다섯 조각이 아니라 네 조각을 잇습니다. 여는 괄호 앞의 빈칸을 잊지 마세요.", '작은따옴표 안의 빈칸과 괄호도 글자이므로 그대로 이어집니다.')),
  on('shop', write('중급', '두 열의 조합', '`orders`에서 어떤 손님(`customer_id`)이 어떤 직원(`employee_id`)에게 주문한 적이 있는지 겹치지 않게 고르세요.', 'SELECT DISTINCT customer_id, employee_id FROM orders;', 'DISTINCT는 바로 뒤의 열 하나가 아니라 고른 열 전체에 걸립니다.', '두 열의 값이 모두 같은 행만 하나로 줄어듭니다. NULL끼리도 같은 값으로 봅니다.')),
]);

export const where = topic('SQL-02', 'library', '조건으로 행 고르기', 'WHERE로 조건에 맞는 행만 남깁니다.', [
  { title: 'WHERE와 비교', text: ['`WHERE`는 행을 하나씩 보며 조건이 참인 행만 남깁니다. `=`, `<>`, `<`, `<=`, `>`, `>=`로 견줍니다. 같은지 볼 때는 `=`를 한 번만 적습니다.', '**과정 보기**를 누르면 어떤 행이 남고 빠지는지 볼 수 있습니다.'], sql: 'SELECT title, price\nFROM books\nWHERE price >= 20000;' },
  { title: '여러 조건 잇기', text: ['`AND`는 둘 다 참, `OR`는 하나라도 참, `NOT`은 반대입니다. `AND`를 `OR`보다 먼저 계산하므로 섞어 쓸 때는 괄호로 묶으세요.', '`BETWEEN a AND b`는 양쪽 끝을 포함합니다. `IN (…)`은 여러 값 가운데 하나인지 봅니다.'], sql: "SELECT title, category, price\nFROM books\nWHERE category IN ('소설', '여행')\n  AND price BETWEEN 14000 AND 16000;" },
  { title: '글자의 모양으로 찾기', text: ['`LIKE`는 모양이 맞는 글자를 찾습니다. `%`는 글자 몇 개든, `_`는 글자 하나입니다.', '날짜를 `2025-03-01`처럼 적어 두면 글자로 견주어도 날짜 순서와 같습니다.'], sql: "SELECT title\nFROM books\nWHERE title LIKE '%산책%';" },
], [
  { wrong: "WHERE city = '서울' OR '부산'", why: "조건마다 견줄 열을 적어야 합니다. city = '서울' OR city = '부산'이나 city IN ('서울', '부산')으로 적으세요." },
  { wrong: "WHERE category = '소설' OR category = '여행' AND price < 15000", why: 'AND를 먼저 계산하므로 소설은 가격과 상관없이 모두 남습니다. OR 부분을 괄호로 묶으세요.' },
], [
  write('입문', '컴퓨터 책', "분류(`category`)가 '컴퓨터'인 책의 `title`을 고르세요.", "SELECT title FROM books WHERE category = '컴퓨터';", '글자 값은 작은따옴표로 감쌉니다.', 'WHERE의 조건이 참인 행만 남고, 그 행에서 title만 고릅니다.'),
  blank('입문', '비싼 책', '가격이 20000원 이상인 책을 고릅니다. 빈칸을 채우세요.', 'SELECT title, price\nFROM books\n[[WHERE]] price [[>=]] 20000;', '이상은 그 값도 포함합니다.', '>=는 크거나 같은지 봅니다. 두 기호의 차례를 바꾸면 오류가 납니다.'),
  read('입문', '남는 행의 수', '이 질의의 결과를 적으세요.', "SELECT COUNT(*) AS n\nFROM books\nWHERE price BETWEEN 14000 AND 16000;", '14000원과 16000원인 책도 셉니다. COUNT(*)는 남은 행의 수입니다.', 'BETWEEN은 양쪽 끝을 포함합니다.'),
  write('기초', '두 도시의 회원', "도시(`city`)가 '서울'이거나 '부산'인 회원의 `name`과 `city`를 고르세요.", "SELECT name, city FROM members WHERE city IN ('서울', '부산');", 'OR로 잇거나 IN을 쓰세요.', 'IN은 목록의 값 가운데 하나와 같으면 참입니다. 도시가 NULL인 회원은 나오지 않습니다.'),
  fix('기초', '괄호가 필요한 조건', "소설과 여행 책 가운데 15000원보다 싼 책만 고르려는데 15000원 이상인 책도 나올 수 있습니다. 고치세요.", "SELECT title, price\nFROM books\nWHERE category = '소설' OR category = '여행' AND price < 15000;", "SELECT title, price\nFROM books\nWHERE (category = '소설' OR category = '여행') AND price < 15000;", 'AND와 OR 가운데 무엇을 먼저 계산할까요? 가격이 15000원 이상인 소설이 새로 들어오는 경우를 생각하세요.', 'AND가 먼저이므로 가격 조건이 여행에만 걸렸습니다. 지금 자료에서는 결과가 우연히 같아서 더 찾기 어렵습니다.'),
  write('기초', '제목으로 찾기', "제목이 '산책'으로 끝나는 책의 `title`을 고르세요.", "SELECT title FROM books WHERE title LIKE '%산책';", '%를 어느 쪽에 두어야 할지 생각하세요.', "'%산책'은 앞에 무엇이 와도 되지만 산책으로 끝나야 합니다."),
  read('기초', 'NOT의 범위', '이 질의의 결과를 적으세요. 행이 여러 개면 빈칸으로 나누어 적으세요.', "SELECT id\nFROM books\nWHERE NOT (category = '컴퓨터' OR price < 16000)\nORDER BY id;", '컴퓨터도 아니고 16000원보다 싸지도 않은 책입니다.', 'NOT (A OR B)는 A도 아니고 B도 아니라는 뜻입니다.'),
  write('기초', '2025년에 가입한 회원', '`joined`가 2025년 1월 1일부터 6월 30일까지인 회원의 `name`과 `joined`를 고르세요.', "SELECT name, joined FROM members WHERE joined BETWEEN '2025-01-01' AND '2025-06-30';", "날짜도 '2025-01-01'처럼 작은따옴표로 감싼 글자입니다.", '년-월-일을 자릿수를 맞추어 적으면 글자의 순서가 날짜의 순서와 같습니다.'),
  on('shop', blank('기초', '다 팔리지 않은 상품', '문구이면서 재고가 0이 아닌 상품을 고릅니다. 빈칸을 채우세요.', "SELECT name\nFROM products\nWHERE category = '문구' [[AND]] stock [[<>]] 0;", '두 조건이 모두 참이어야 합니다. 두 번째는 다르다는 기호입니다.', '<>는 같지 않은지 봅니다. !=로 적어도 됩니다.')),
  on('school', write('중급', '키와 동아리', "'축구'나 '미술' 동아리이면서 키가 165 이상 176 미만인 학생의 `name`, `height`를 고르세요.", "SELECT name, height FROM students WHERE club IN ('축구', '미술') AND height >= 165 AND height < 176;", '한쪽만 포함하는 범위에는 BETWEEN을 쓸 수 없습니다.', '끝을 포함하지 않는 범위는 비교 두 개로 적습니다.')),
]);

export const order = topic('SQL-03', 'library', '정렬과 개수 제한', '결과의 순서를 정하고 필요한 만큼만 가져옵니다.', [
  { title: 'ORDER BY', text: ['표의 행에는 정해진 순서가 없습니다. 순서가 필요하면 반드시 `ORDER BY`를 적습니다. 기본은 작은 값부터(`ASC`)이고 `DESC`를 붙이면 큰 값부터입니다.', 'SELECT에서 붙인 이름으로도 정렬할 수 있습니다.'], sql: 'SELECT title, price\nFROM books\nORDER BY price DESC;' },
  { title: '기준을 여러 개 쓰기', text: ['앞의 기준이 같은 행끼리 다음 기준으로 정렬합니다. `DESC`는 바로 앞의 기준 하나에만 걸립니다.', 'SQLite는 NULL을 가장 작은 값으로 봅니다. `NULLS LAST`를 붙이면 뒤로 보냅니다.'], sql: 'SELECT name, city, joined\nFROM members\nORDER BY city DESC, joined;' },
  { title: 'LIMIT와 OFFSET', text: ['`LIMIT n`은 앞에서 n행만 남기고, `OFFSET m`은 앞의 m행을 건너뜁니다. 정렬한 뒤에 자르므로 순위를 구할 때 씁니다.', 'LIMIT는 SQLite, MySQL, PostgreSQL에서 쓰고 다른 제품은 다르게 적기도 합니다.'], sql: 'SELECT title, price\nFROM books\nORDER BY price DESC\nLIMIT 3 OFFSET 1;' },
], [
  { wrong: 'SELECT title FROM books LIMIT 3;', why: '정렬하지 않고 자르면 어떤 세 권이 나올지 정해져 있지 않습니다. 순위를 구하려면 ORDER BY를 함께 쓰세요.' },
  { wrong: 'ORDER BY category, price DESC', why: 'DESC는 price에만 걸립니다. 둘 다 큰 값부터 보려면 category DESC, price DESC로 적습니다.' },
], [
  write('입문', '싼 책부터', '책의 `title`과 `price`를 가격이 싼 것부터 고르세요.', 'SELECT title, price FROM books ORDER BY price;', '정렬 기준은 문장의 끝에 적습니다.', '방향을 적지 않으면 작은 값부터입니다.', { ordered: true }),
  blank('입문', '최근 가입 순서', '최근에 가입한 회원부터 보려고 합니다. 빈칸을 채우세요.', 'SELECT name, joined\nFROM members\n[[ORDER BY]] joined [[DESC]];', '낱말 두 개로 된 절과, 큰 값부터라는 뜻의 낱말입니다.', '날짜가 최근일수록 큰 값이므로 DESC를 씁니다.'),
  read('입문', '세 번째로 비싼 책', '이 질의의 결과를 적으세요.', 'SELECT title\nFROM books\nORDER BY price DESC\nLIMIT 1 OFFSET 2;', '비싼 순서로 두 권을 건너뜁니다.', 'OFFSET 2는 앞의 두 행을 버리므로 세 번째 행이 남습니다.'),
  write('기초', '가장 비싼 세 권', '가장 비싼 책 세 권의 `title`과 `price`를 비싼 것부터 고르세요.', 'SELECT title, price FROM books ORDER BY price DESC LIMIT 3;', '정렬하고 나서 자릅니다.', 'LIMIT는 가장 마지막에 처리하므로 정렬한 결과의 앞부분이 남습니다.', { ordered: true }),
  write('기초', '분류별로 비싼 순서', '책의 `category`, `title`, `price`를 분류의 가나다 순서로, 같은 분류 안에서는 비싼 것부터 고르세요.', 'SELECT category, title, price FROM books ORDER BY category, price DESC;', '기준 두 개를 쉼표로 잇습니다.', '분류가 같은 행끼리만 가격으로 다시 정렬합니다.', { ordered: true }),
  fix('기초', '문장의 순서', '여행 책을 싼 것부터 보려는데 문법 오류가 납니다. 고치세요.', "SELECT title, price\nFROM books\nORDER BY price\nWHERE category = '여행';", "SELECT title, price\nFROM books\nWHERE category = '여행'\nORDER BY price;", '절을 적는 순서가 정해져 있습니다.', 'SELECT, FROM, WHERE, ORDER BY 순서로 적습니다. 행을 고른 뒤에 정렬합니다.', { ordered: true }),
  read('기초', 'NULL의 자리', '이 질의의 결과를 적으세요.', 'SELECT name\nFROM members\nORDER BY city, id\nLIMIT 1;', '도시가 비어 있는 회원이 있습니다.', 'SQLite는 NULL을 가장 작은 값으로 보아 맨 앞에 둡니다. 다른 제품은 뒤에 두기도 합니다.'),
  on('school', write('기초', '키가 큰 순서의 2쪽', '학생의 `name`과 `height`를 키가 큰 순서로 세 명씩 나눌 때 두 번째 쪽(4~6번째)을 고르세요.', 'SELECT name, height FROM students ORDER BY height DESC LIMIT 3 OFFSET 3;', '앞의 세 명을 건너뜁니다.', '한 쪽이 n행일 때 p번째 쪽은 OFFSET n × (p − 1)입니다.', { ordered: true })),
  on('shop', blank('중급', '계산한 값으로 정렬', '재고의 값어치가 큰 상품부터 봅니다. 빈칸을 채우세요.', 'SELECT name, price * stock AS total\nFROM products\nORDER BY [[total]] DESC, name\n[[LIMIT]] 2;', '첫 번째는 SELECT에서 붙인 이름입니다.', 'ORDER BY는 SELECT 다음에 처리하므로 붙인 이름을 쓸 수 있습니다.')),
  on('school', write('중급', '비어 있는 동아리는 뒤로', '학생의 `name`과 `club`을 동아리의 가나다 순서로 고르되, 동아리가 없는 학생은 맨 뒤에 두세요. 같은 동아리에서는 이름 순서입니다.', 'SELECT name, club FROM students ORDER BY club IS NULL, club, name;', '`NULLS LAST`를 쓰거나, 비어 있는지를 첫 번째 기준으로 삼으세요.', 'club IS NULL은 비어 있으면 1, 아니면 0이므로 비어 있는 행이 뒤로 갑니다.', { ordered: true })),
]);

export const nulls = topic('SQL-04', 'school', 'NULL과 CASE', '값이 없다는 표시를 바르게 다루고, 조건에 따라 다른 값을 만듭니다.', [
  { title: 'NULL은 값이 없다는 표시', text: ['NULL은 0이나 빈 글자가 아니라 **모른다**는 뜻입니다. 모르는 값과 견준 결과도 모르므로 `club = NULL`은 언제나 NULL입니다. 비어 있는지는 `IS NULL`, `IS NOT NULL`로 봅니다.', '`WHERE`는 참인 행만 남기므로 결과가 NULL인 행은 빠집니다.'], sql: 'SELECT name, club\nFROM students\nWHERE club IS NULL;' },
  { title: 'NULL이 섞인 계산', text: ['NULL이 들어간 계산은 결과도 NULL입니다. `COALESCE(a, b)`는 앞에서부터 NULL이 아닌 첫 값을 돌려줍니다.', '점수가 없는 것을 0점으로 보아도 되는지는 자료의 뜻에 따라 정해야 합니다.'], sql: "SELECT name, COALESCE(club, '없음') AS club\nFROM students;" },
  { title: 'CASE', text: ['`CASE`는 위에서부터 조건을 보고 처음 참인 곳의 값을 고릅니다. 맞는 조건이 없으면 `ELSE`의 값, `ELSE`도 없으면 NULL입니다.'], sql: "SELECT student_id, subject, score,\n  CASE WHEN score >= 90 THEN '우수'\n       WHEN score >= 70 THEN '보통'\n       WHEN score IS NULL THEN '미응시'\n       ELSE '노력' END AS grade\nFROM scores;" },
], [
  { wrong: 'WHERE club = NULL', why: '언제나 NULL이 되어 한 행도 나오지 않습니다. club IS NULL로 적으세요.' },
  { wrong: "WHERE club <> '축구'", why: '동아리가 없는 학생은 견준 결과가 NULL이라 빠집니다. 함께 보려면 OR club IS NULL을 더하세요.' },
], [
  write('입문', '동아리가 없는 학생', '동아리(`club`)가 비어 있는 학생의 `name`을 고르세요.', 'SELECT name FROM students WHERE club IS NULL;', '=로는 비어 있는지 알 수 없습니다.', 'IS NULL은 비어 있으면 참, 아니면 거짓입니다.'),
  read('입문', '비교의 결과', '이 질의의 결과를 적으세요.', "SELECT COUNT(*) AS n\nFROM students\nWHERE club <> '축구';", '동아리가 비어 있는 학생은 어떻게 될까요?', "NULL <> '축구'는 참이 아니라 NULL이므로 그 행은 남지 않습니다."),
  blank('입문', '점수가 있는 행', '점수를 적은 행만 고릅니다. 빈칸을 채우세요.', 'SELECT student_id, subject, score\nFROM scores\nWHERE score IS [[NOT NULL]];', '낱말 두 개입니다.', 'IS NOT NULL은 값이 있을 때 참입니다.'),
  write('기초', '없으면 없음으로', "학생의 `name`과 동아리를 고르되, 동아리가 비어 있으면 '없음'으로 나오게 하세요.", "SELECT name, COALESCE(club, '없음') FROM students;", 'NULL이 아닌 첫 값을 돌려주는 함수를 쓰세요.', 'COALESCE는 club이 NULL일 때만 다음 값을 씁니다.'),
  fix('기초', '한 행도 나오지 않는다', '반이 정해지지 않은 학생을 찾으려는데 결과가 비어 있습니다. 고치세요.', 'SELECT name\nFROM students\nWHERE class_id = NULL;', 'SELECT name\nFROM students\nWHERE class_id IS NULL;', 'NULL과 견준 결과가 무엇인지 생각하세요.', '= NULL은 언제나 NULL이어서 참인 행이 없습니다.'),
  write('기초', '축구가 아닌 학생', "동아리가 '축구'가 아닌 학생의 `name`을 고르세요. 동아리가 없는 학생도 들어가야 합니다.", "SELECT name FROM students WHERE club <> '축구' OR club IS NULL;", '비어 있는 경우를 따로 더하세요.', "SQLite에서는 club IS NOT '축구'로도 적을 수 있습니다. IS와 IS NOT은 NULL도 하나의 값처럼 견줍니다."),
  read('기초', 'NULL이 섞인 계산', '이 질의의 결과를 적으세요. 비어 있는 값은 NULL로 적으세요.', "SELECT score + 10 AS a, COALESCE(score, 0) + 10 AS b\nFROM scores\nWHERE student_id = 3 AND subject = '영어';", '3번 학생의 영어 점수는 비어 있습니다.', 'NULL에 무엇을 더해도 NULL입니다. COALESCE로 0을 넣은 쪽은 10이 됩니다.'),
  blank('기초', '합격과 불합격', "70점 이상이면 '합격', 아니면 '재시험'입니다. 빈칸을 채우세요.", "SELECT student_id, score,\n  [[CASE]] WHEN score >= 70 THEN '합격' [[ELSE]] '재시험' [[END]] AS result\nFROM scores\nWHERE subject = '수학' AND score IS NOT NULL;", '여는 낱말, 나머지를 뜻하는 낱말, 닫는 낱말입니다.', 'CASE로 시작해 END로 닫습니다. END를 빠뜨리는 실수가 많습니다.'),
  write('기초', '키로 나누기', "학생의 `name`과, 키가 170 이상이면 '큼', 160 이상이면 '보통', 나머지는 '작음'인 값을 고르세요.", "SELECT name, CASE WHEN height >= 170 THEN '큼' WHEN height >= 160 THEN '보통' ELSE '작음' END FROM students;", '위의 조건부터 차례로 봅니다.', '첫 번째 조건에서 걸러졌으므로 두 번째에는 170 미만이라는 조건을 적지 않아도 됩니다.'),
  on('library', write('중급', '빌린 책의 상태', "`loans`의 `id`와, 아직 돌려주지 않았으면 '대출 중', 돌려주었으면 `returned_on` 값을 고르세요. `id` 순서로 정렬하세요.", "SELECT id, COALESCE(returned_on, '대출 중') FROM loans ORDER BY id;", 'CASE로도, COALESCE로도 할 수 있습니다.', 'NULL일 때만 다른 값을 쓰는 일에는 COALESCE가 짧습니다.', { ordered: true })),
]);

export const groups = topic('SQL-05', 'school', '집계와 묶기', '여러 행을 하나의 값으로 줄이고, 기준에 따라 묶습니다.', [
  { title: '집계 함수', text: ['`COUNT`, `SUM`, `AVG`, `MIN`, `MAX`는 여러 행을 값 하나로 줄입니다. `COUNT(*)`는 행의 수를, `COUNT(열)`은 그 열이 NULL이 아닌 행의 수를 셉니다.', '`SUM`과 `AVG`도 NULL을 빼고 계산합니다. 빈 점수를 0점으로 세지 않습니다.'], sql: 'SELECT COUNT(*) AS 행, COUNT(score) AS 점수, AVG(score) AS 평균\nFROM scores;' },
  { title: 'GROUP BY', text: ['`GROUP BY`는 기준 값이 같은 행을 한 묶음으로 모으고, 묶음마다 결과를 한 행씩 만듭니다. **과정 보기**에서 어느 행이 어느 묶음에 들어가는지 볼 수 있습니다.', 'SELECT에는 묶는 기준과 집계 함수만 적으세요. 다른 열을 적으면 어느 행의 값이 나올지 정해져 있지 않습니다. 많은 제품은 이를 오류로 봅니다.'], sql: 'SELECT club, COUNT(*) AS n, MAX(height) AS tallest\nFROM students\nGROUP BY club;' },
  { title: 'HAVING', text: ['`WHERE`는 묶기 전에 행을 고르고, `HAVING`은 묶은 뒤에 묶음을 고릅니다. 집계 함수로 견주는 조건은 `HAVING`에 적습니다.'], sql: 'SELECT student_id, AVG(score) AS average\nFROM scores\nWHERE score IS NOT NULL\nGROUP BY student_id\nHAVING AVG(score) >= 80;' },
], [
  { wrong: 'WHERE COUNT(*) >= 2', why: 'WHERE를 처리할 때는 아직 묶지 않아서 셀 수 없습니다. HAVING COUNT(*) >= 2로 적으세요.' },
  { wrong: 'SELECT club, name, COUNT(*) FROM students GROUP BY club;', why: '한 묶음에 이름이 여러 개인데 하나만 나옵니다. SQLite는 오류를 내지 않으므로 더 조심하세요.' },
], [
  write('입문', '학생의 수', '학생이 모두 몇 명인지 세세요.', 'SELECT COUNT(*) FROM students;', '행의 수를 세는 함수입니다.', '묶는 기준이 없으면 표 전체가 한 묶음이라 결과도 한 행입니다.'),
  read('입문', '두 가지 세기', '이 질의의 결과를 적으세요.', 'SELECT COUNT(*) AS a, COUNT(club) AS b\nFROM students;', '동아리가 비어 있는 학생이 있습니다.', 'COUNT(열)은 NULL인 행을 세지 않습니다.'),
  blank('입문', '과목마다 평균', '과목마다 평균을 구합니다. 빈칸을 채우세요.', 'SELECT subject, [[AVG]](score) AS average\nFROM scores\n[[GROUP BY]] subject;', '평균을 구하는 함수와, 묶는 절입니다.', '과목이 같은 행을 모아 묶음마다 평균을 구합니다.'),
  write('기초', '반마다 학생 수', '`students`에서 `class_id`마다 학생이 몇 명인지 고르세요. 반이 없는 학생은 빼세요.', 'SELECT class_id, COUNT(*) FROM students WHERE class_id IS NOT NULL GROUP BY class_id;', '묶기 전에 행을 빼는 절은 무엇일까요?', 'GROUP BY는 NULL도 한 묶음으로 모읍니다. 필요 없으면 WHERE로 먼저 뺍니다.'),
  fix('기초', '묶은 뒤의 조건', '두 명 이상인 동아리를 고르려는데 오류가 납니다. 고치세요. 동아리가 없는 학생은 뺍니다.', 'SELECT club, COUNT(*) AS n\nFROM students\nWHERE club IS NOT NULL AND COUNT(*) >= 2\nGROUP BY club;', 'SELECT club, COUNT(*) AS n\nFROM students\nWHERE club IS NOT NULL\nGROUP BY club\nHAVING COUNT(*) >= 2;', '세는 일은 묶은 다음에 할 수 있습니다.', 'WHERE는 행의 조건, HAVING은 묶음의 조건입니다.'),
  read('기초', '평균의 분모', '이 질의의 결과를 적으세요.', "SELECT AVG(score) AS average\nFROM scores\nWHERE student_id = 3;", '3번 학생은 수학 60점이고 영어는 비어 있습니다.', 'AVG는 NULL을 빼고 나누므로 60을 1로 나눕니다. 0점으로 세지 않습니다.'),
  on('library', write('기초', '분류마다 가장 비싼 값', '분류(`category`)마다 책이 몇 권인지와 가장 비싼 가격을 고르세요. 열의 순서는 분류, 권수, 가격입니다.', 'SELECT category, COUNT(*), MAX(price) FROM books GROUP BY category;', '집계 함수를 한 번에 여러 개 쓸 수 있습니다.', '묶음 하나에서 권수와 가장 큰 값을 따로 계산합니다.')),
  on('library', write('기초', '많이 빌린 회원', '`loans`에서 책을 세 번 이상 빌린 회원의 `member_id`와 빌린 횟수를 고르세요.', 'SELECT member_id, COUNT(*) FROM loans GROUP BY member_id HAVING COUNT(*) >= 3;', '회원마다 묶은 다음 묶음을 고르세요.', '횟수는 묶은 뒤에 알 수 있으므로 HAVING에 적습니다.')),
  on('shop', blank('중급', '서로 다른 손님의 수', '직원마다 서로 다른 손님을 몇 명 맡았는지 셉니다. 빈칸을 채우세요.', 'SELECT employee_id, COUNT([[DISTINCT]] customer_id) AS n\nFROM orders\nGROUP BY [[employee_id]];', '같은 손님이 여러 번 주문했습니다.', 'COUNT 안의 DISTINCT는 묶음 안에서 겹치는 값을 한 번만 셉니다.')),
  write('중급', '고르게 잘한 학생', '점수가 있는 과목이 두 개 이상이고 가장 낮은 점수가 80점 이상인 학생의 `student_id`와 평균을 고르세요.', 'SELECT student_id, AVG(score) FROM scores GROUP BY student_id HAVING COUNT(score) >= 2 AND MIN(score) >= 80;', 'HAVING에서도 AND를 쓸 수 있습니다. 비어 있는 점수는 세지 마세요.', 'COUNT(score)는 비어 있는 점수를 빼고 셉니다. MIN도 NULL을 빼고 고릅니다.'),
]);
