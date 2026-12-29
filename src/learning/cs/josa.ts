/** 낱말의 받침에 맞는 조사를 붙인다. 숫자는 읽는 소리로 정한다. */
export function josa(word: string, closed: string, open: string): string {
  const last = word.at(-1) ?? '', code = last.charCodeAt(0) - 0xac00;
  const korean = code >= 0 && code < 11172, ends = korean ? code % 28 > 0 : /[013678]/.test(last);
  // ‘으로’는 ㄹ 받침 뒤에서 ‘로’가 된다. 일, 칠, 팔도 ㄹ로 끝난다.
  return word + (ends && !(closed === '으로' && (korean ? code % 28 === 8 : /[178]/.test(last))) ? closed : open);
}
