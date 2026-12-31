import type { Language } from '../types/ide';
import { showJavaScript } from './shown';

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
/** 화면에서 고를 수 있는 언어. 저장된 자료를 읽을 때는 allLanguages를 쓴다. */
export const shownLanguages: readonly Language[] = allLanguages.filter(id => showJavaScript || id !== 'javascript');
/** 숨긴 언어를 쓰는 중이면 새로 고르는 곳에서는 Python부터 보인다. */
export const shownLanguage = (id: Language): Language => shownLanguages.includes(id) ? id : 'python';
/** 고를 수 있는 언어에, 이미 적어 둔 것이 있는 언어를 더한다. */
export const languagesWith = (has: (id: Language) => unknown): Language[] => allLanguages.filter(id => shownLanguages.includes(id) || has(id));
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
/** 읽을 수 있는 파일. 백업과 이전 파일은 언제나 이것으로 가린다. */
export const fileExtensions = ['.py', '.c', '.h', '.js', '.txt'] as const;
/** 새로 만들고 가져올 수 있는 파일 */
export const newExtensions = fileExtensions.filter(ext => showJavaScript || ext !== '.js');
export const fileExtensionText = newExtensions.join(', ');
export const isNewName = (name: string) => newExtensions.some(ext => name.toLowerCase().endsWith(ext));
export const isSupportedName = (name: string) => fileExtensions.some(ext => name.toLowerCase().endsWith(ext));
