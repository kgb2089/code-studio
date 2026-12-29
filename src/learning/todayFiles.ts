/** 복습할 때는 전에 쓴 풀이를 두고 새 파일에 쓴다. 날짜를 붙여 지난 복습의 파일과도 겹치지 않는다. */
export const reviewName = (id: string, day: string) => `${id}_review${day.slice(2).replaceAll('-', '')}`;
export const isReviewName = (name: string) => /^(?:PY|C|CS|DS|AL|MY)-\d{3,4}_review\d{6}(?:\.(?:py|c|js))?$/.test(name);
