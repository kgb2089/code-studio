/** 채점과 비교에서 함께 쓰는 기준. 줄 끝 공백과 앞뒤 빈 줄은 무시한다. */
export function normalizeOutput(value: string) {
  return value.replace(/\r\n/g, '\n').split('\n').map(line => line.trimEnd()).join('\n').trim();
}
