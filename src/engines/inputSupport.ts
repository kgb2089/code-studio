/** 워커를 멈추고 입력을 기다리려면 서비스 워커가 이 화면을 맡고 있어야 한다. */
export function canWaitForInput(): boolean {
  return typeof navigator !== 'undefined' && !!navigator.serviceWorker?.controller;
}
