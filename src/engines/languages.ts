import type { Language } from '../types/ide';

/** 언어마다 다른 이름과 확장자. 파일 이름으로 언어를 정할 때는 언제나 여기를 거친다. */
export interface LanguageInfo {
  id: Language;
  label: string;
  /** 상태 줄에 보이는 이름과 실행 엔진 */
  engine: string;
  ext: string;
  main: string;
  /** 문장에서 '로/으로'를 붙인 이름 */
  by: string;
}
export const languageInfo: Record<Language, LanguageInfo> = {
  python: { id: 'python', label: 'Python', engine: 'Python 3 (Pyodide)', ext: '.py', main: 'main.py', by: 'Python으로' },
  c: { id: 'c', label: 'C17', engine: 'C17 (Clang/LLVM)', ext: '.c', main: 'main.c', by: 'C17로' },
  javascript: { id: 'javascript', label: 'JavaScript', engine: 'JavaScript (브라우저)', ext: '.js', main: 'main.js', by: 'JavaScript로' },
};
export const allLanguages: readonly Language[] = ['python', 'c', 'javascript'];
export const isLanguage = (value: unknown): value is Language => value === 'python' || value === 'c' || value === 'javascript';
/** 아무것도 가리키지 않는 연결을 적는 말 */
export const emptyWord = (id: Language) => id === 'python' ? 'None' : id === 'c' ? 'NULL' : 'null';
export const languageName = (language: Language) => languageInfo[language].label;
export const extensionOf = (language: Language) => languageInfo[language].ext;

/** 헤더는 C17로 본다. 텍스트 파일처럼 언어가 없으면 undefined다. */
export function languageOf(filename: string): Language | undefined {
  const lower = filename.toLowerCase();
  return lower.endsWith('.py') ? 'python' : /\.[ch]$/.test(lower) ? 'c' : lower.endsWith('.js') ? 'javascript' : undefined;
}
/** 직접 실행할 수 있는 파일의 언어. 헤더는 실행하지 않는다. */
export const runnableLanguage = (filename: string) => /\.h$/i.test(filename) ? undefined : languageOf(filename);
/** 가져오고 만들 수 있는 파일 */
export const fileExtensions = ['.py', '.c', '.h', '.js', '.txt'] as const;
export const fileExtensionText = fileExtensions.join(', ');
export const isSupportedName = (name: string) => fileExtensions.some(ext => name.toLowerCase().endsWith(ext));
