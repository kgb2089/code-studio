/**
 * 실행 중인 워커가 입력을 기다리는 통로.
 * 워커 안의 동기 요청은 서비스 워커가 답할 때까지 워커를 멈춘다. 화면은 서비스 워커에 답을 맡긴다.
 * 공유 메모리와 달리 COOP·COEP 응답 헤더가 필요 없어 GitHub Pages와 오프라인에서도 쓸 수 있다.
 */
const PATH = '__cs_input/';
const MARK = 'X-Code-Studio-Input';
/** 서비스 워커가 다시 시작하는 동안 실패할 수 있어 몇 번은 다시 묻는다. */
const RETRIES = 20;

// JavaScript 코드가 이 이름을 지우거나 바꾸어도 입력을 받을 수 있게 처음 값을 기억한다.
function ask(url: string, Http = XMLHttpRequest): { status: number; text: string } {
  try {
    const request = new Http();
    request.open('GET', url, false);
    request.send();
    return request.getResponseHeader(MARK) ? { status: request.status, text: request.responseText } : { status: 0, text: '' };
  } catch {
    return { status: 0, text: '' };
  }
}

export class InputChannel {
  /** 사용자를 기다린 시간. 실행 시간에서 뺀다. */
  waitedMs = 0;
  private readonly http = typeof XMLHttpRequest === 'undefined' ? undefined : XMLHttpRequest;
  private readonly post = self.postMessage.bind(self);
  private count = 0;
  private readonly key = `${Date.now().toString(36)}_${Math.random().toString(36).slice(2)}`;

  constructor(private readonly id: string, private readonly baseUrl: string) {}

  /** 이 워커의 요청을 서비스 워커가 받는지 확인한다. */
  ready(): boolean {
    return ask(this.baseUrl + PATH + 'ready', this.http).status === 200;
  }

  /** 지금까지의 출력을 화면에 보내고 답을 기다린다. 입력이 끝났으면 빈 문자열을 돌려준다. */
  next(stdout: string, stderr: string): string {
    const started = performance.now();
    const key = `${this.key}_${this.count++}`;
    this.post({ type: 'input', id: this.id, key, stdout, stderr });
    let text = '';
    for (let failures = 0; failures < RETRIES;) {
      const reply = ask(this.baseUrl + PATH + key, this.http);
      if (reply.status === 200) { text = (JSON.parse(reply.text) as { text: string | null }).text ?? ''; break; }
      // 204는 아직 답이 없다는 뜻이다. 서비스 워커가 한 요청을 너무 오래 잡고 있지 않게 나누어 기다린다.
      failures = reply.status === 204 ? 0 : failures + 1;
    }
    this.waitedMs += performance.now() - started;
    this.post({ type: 'input-done', id: this.id, key });
    return text;
  }
}

/** 실행 요청이 대화형이고 통로가 살아 있을 때만 만든다. 아니면 지금까지처럼 입력이 끝난 것으로 다룬다. */
export function openInput(msg: { id: string; baseUrl: string; interactive?: boolean }): InputChannel | undefined {
  if (!msg.interactive) return;
  const channel = new InputChannel(msg.id, msg.baseUrl);
  return channel.ready() ? channel : undefined;
}
