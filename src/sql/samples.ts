/** 앱에 들어 있는 실습용 데이터베이스. 이름과 값은 모두 지어낸 것이다. */
export interface Sample {
  id: 'library' | 'school' | 'shop';
  title: string;
  about: string;
  script: string;
  /** 채점할 때 한 번 더 실행하는 자료. 보이는 값을 외워 적은 답과 구분한다. */
  twist: string;
  /** 처음 열었을 때 적어 두는 질의 */
  first: string;
}
const rows = (table: string, values: string) => values.trim().split('\n').map(line => `INSERT INTO ${table} VALUES (${line.trim()});`).join('\n');

const library: Sample = {
  id: 'library', title: '도서관', about: '회원, 책과 빌린 기록', first: 'SELECT title, price\nFROM books\nWHERE price >= 20000;',
  script: `CREATE TABLE members (id INTEGER PRIMARY KEY, name TEXT NOT NULL, city TEXT, joined TEXT NOT NULL);
CREATE TABLE books (id INTEGER PRIMARY KEY, title TEXT NOT NULL, author TEXT NOT NULL, category TEXT NOT NULL, price INTEGER NOT NULL CHECK (price >= 0));
CREATE TABLE loans (id INTEGER PRIMARY KEY, member_id INTEGER NOT NULL REFERENCES members(id), book_id INTEGER NOT NULL REFERENCES books(id), loaned_on TEXT NOT NULL, returned_on TEXT);
${rows('members', `1, '김하늘', '서울', '2024-03-02'
2, '이도윤', '부산', '2024-05-11'
3, '박서연', '서울', '2025-01-20'
4, '최지호', '대전', '2025-02-14'
5, '정유진', NULL, '2025-06-30'
6, '한민준', '부산', '2025-09-01'`)}
${rows('books', `1, '바다 지도', '윤가람', '여행', 15000
2, '파이썬 첫걸음', '오세린', '컴퓨터', 22000
3, '별빛 우체국', '남도현', '소설', 13000
4, '자료구조 산책', '오세린', '컴퓨터', 28000
5, '작은 부엌', '서다온', '요리', 18000
6, '겨울 정원', '남도현', '소설', 14000
7, '데이터베이스 노트', '강이찬', '컴퓨터', 25000
8, '골목 산책', '윤가람', '여행', 16000`)}
${rows('loans', `1, 1, 2, '2025-03-01', '2025-03-10'
2, 1, 4, '2025-03-12', NULL
3, 2, 1, '2025-04-02', '2025-04-09'
4, 3, 2, '2025-04-15', '2025-04-29'
5, 3, 3, '2025-05-01', '2025-05-06'
6, 2, 6, '2025-05-20', NULL
7, 1, 3, '2025-06-03', '2025-06-12'
8, 4, 2, '2025-07-08', '2025-07-15'
9, 3, 7, '2025-08-19', NULL
10, 4, 8, '2025-09-10', '2025-09-12'`)}`,
  twist: `${rows('members', `7, '오서진', '서울', '2025-10-05'
8, '장하율', NULL, '2023-11-11'
9, '김나무', '서울', '2025-03-15'`)}
${rows('books', `9, '네트워크 여행', '강이찬', '컴퓨터', 31000
10, '섬의 아침', '윤가람', '여행', 12000
11, '작은 우주', '서다온', '과학', 9000
12, '비 오는 날의 산책', '남도현', '소설', 21000`)}
${rows('loans', `11, 7, 9, '2025-10-10', NULL
12, 5, 10, '2025-10-12', '2025-10-20'
13, 1, 9, '2025-11-01', '2025-11-08'
14, 7, 5, '2025-11-03', '2025-11-04'
15, 1, 2, '2025-11-20', NULL`)}
UPDATE books SET price = price + 7500 WHERE id IN (3, 5);`,
};
const school: Sample = {
  id: 'school', title: '학교', about: '반, 학생과 점수', first: 'SELECT subject, AVG(score) AS average\nFROM scores\nGROUP BY subject;',
  script: `CREATE TABLE classes (id INTEGER PRIMARY KEY, name TEXT NOT NULL, teacher TEXT NOT NULL);
CREATE TABLE students (id INTEGER PRIMARY KEY, name TEXT NOT NULL, class_id INTEGER REFERENCES classes(id), height REAL NOT NULL, club TEXT);
CREATE TABLE scores (student_id INTEGER NOT NULL REFERENCES students(id), subject TEXT NOT NULL, score INTEGER CHECK (score BETWEEN 0 AND 100), PRIMARY KEY (student_id, subject));
${rows('classes', `1, '1반', '김선우'
2, '2반', '이나래'
3, '3반', '박지안'`)}
${rows('students', `1, '강민', 1, 172.5, '축구'
2, '고은', 1, 160.0, '미술'
3, '나윤', 2, 165.3, NULL
4, '도현', 2, 178.1, '축구'
5, '라희', 1, 158.4, '음악'
6, '민재', NULL, 170.0, NULL
7, '보라', 2, 162.7, '미술'
8, '서준', 1, 175.2, '축구'`)}
${rows('scores', `1, '수학', 90
1, '영어', 75
2, '수학', 85
2, '영어', 95
3, '수학', 60
3, '영어', NULL
4, '수학', 75
4, '영어', 80
5, '수학', 100
5, '영어', 90
6, '수학', 55
7, '수학', NULL
7, '영어', 70`)}`,
  twist: `${rows('classes', `4, '4반', '최가을'`)}
${rows('students', `9, '아라', 3, 168.8, '음악'
10, '윤슬', NULL, 159.1, '독서'
11, '재하', 3, 181.0, NULL
12, '지우', 2, 171.4, '미술'`)}
${rows('scores', `9, '수학', 88
9, '영어', 92
10, '영어', 65
11, '수학', 95
11, '영어', 40
12, '과학', 77
12, '수학', 64
1, '과학', 98`)}`,
};
const shop: Sample = {
  id: 'shop', title: '가게', about: '손님, 상품, 주문과 직원', first: 'SELECT name, price * stock AS total\nFROM products\nORDER BY total DESC;',
  script: `CREATE TABLE employees (id INTEGER PRIMARY KEY, name TEXT NOT NULL, role TEXT NOT NULL, manager_id INTEGER REFERENCES employees(id), salary INTEGER NOT NULL);
CREATE TABLE customers (id INTEGER PRIMARY KEY, name TEXT NOT NULL, grade TEXT NOT NULL DEFAULT '일반');
CREATE TABLE products (id INTEGER PRIMARY KEY, name TEXT NOT NULL UNIQUE, category TEXT NOT NULL, price INTEGER NOT NULL CHECK (price >= 0), stock INTEGER NOT NULL DEFAULT 0);
CREATE TABLE orders (id INTEGER PRIMARY KEY, customer_id INTEGER NOT NULL REFERENCES customers(id), employee_id INTEGER REFERENCES employees(id), ordered_on TEXT NOT NULL);
CREATE TABLE order_items (order_id INTEGER NOT NULL REFERENCES orders(id), product_id INTEGER NOT NULL REFERENCES products(id), quantity INTEGER NOT NULL CHECK (quantity > 0), PRIMARY KEY (order_id, product_id));
${rows('employees', `1, '윤서', '대표', NULL, 700
2, '태오', '팀장', 1, 500
3, '하린', '팀장', 1, 480
4, '지안', '사원', 2, 320
5, '시우', '사원', 2, 300
6, '예나', '사원', 3, 310`)}
${rows('customers', `1, '가온', 'VIP'
2, '나래', '일반'
3, '다솜', '일반'
4, '라온', 'VIP'
5, '마루', '일반'`)}
${rows('products', `1, '공책', '문구', 2000, 120
2, '볼펜', '문구', 1500, 300
3, '머그컵', '주방', 9000, 40
4, '접시', '주방', 12000, 25
5, '달력', '문구', 8000, 0
6, '앞치마', '주방', 15000, 12`)}
${rows('orders', `1, 1, 4, '2025-10-02'
2, 2, 5, '2025-10-05'
3, 1, 4, '2025-10-11'
4, 4, 6, '2025-10-20'
5, 3, NULL, '2025-11-01'
6, 2, 4, '2025-11-03'`)}
${rows('order_items', `1, 1, 10
1, 2, 5
2, 3, 2
3, 1, 3
3, 4, 1
4, 3, 4
4, 6, 2
5, 2, 20
6, 1, 1
6, 5, 2`)}`,
  twist: `${rows('employees', `7, '로운', '사원', 3, 520
8, '소담', '팀장', 1, 450
9, '한결', '사원', 8, 460`)}
${rows('customers', `6, '바다', 'VIP'
7, '새론', '일반'`)}
${rows('products', `7, '지우개', '문구', 700, 60
8, '화분', '정원', 11000, 180
9, '물뿌리개', '정원', 13500, 7`)}
${rows('orders', `7, 6, 7, '2025-11-08'
8, 1, NULL, '2025-12-01'
9, 4, 9, '2025-12-24'`)}
${rows('order_items', `7, 8, 3
7, 3, 1
8, 7, 30
9, 9, 2
9, 1, 4`)}`,
};
export const samples: readonly Sample[] = [library, school, shop];
export const sampleOf = (id: string) => samples.find(item => item.id === id);
