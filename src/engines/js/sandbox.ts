/** 코드에서 쓸 수 있는 워커의 전역. 나머지는 지운다. */
const allowed = new Set(['self', 'globalThis', 'performance', 'console', 'structuredClone', 'queueMicrotask', 'setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'atob', 'btoa', 'MessageChannel', 'MessagePort', 'MessageEvent',
  'TextEncoder', 'TextDecoder', 'URL', 'URLSearchParams', 'AbortController', 'AbortSignal', 'Event', 'EventTarget', 'CustomEvent', 'DOMException', 'ErrorEvent', 'PromiseRejectionEvent', 'crypto', 'Crypto', 'constructor',
  'onerror', 'onunhandledrejection', 'onrejectionhandled', 'reportError', 'WebAssembly', 'WorkerGlobalScope', 'DedicatedWorkerGlobalScope', 'Performance']);
const builtins = new Set(['Object', 'Function', 'Array', 'Number', 'parseFloat', 'parseInt', 'Infinity', 'NaN', 'undefined', 'Boolean', 'String', 'Symbol', 'Date', 'Promise', 'RegExp', 'Error', 'AggregateError', 'EvalError', 'RangeError', 'ReferenceError', 'SyntaxError', 'TypeError', 'URIError', 'SuppressedError',
  'JSON', 'Math', 'Intl', 'ArrayBuffer', 'SharedArrayBuffer', 'Atomics', 'Uint8Array', 'Int8Array', 'Uint16Array', 'Int16Array', 'Uint32Array', 'Int32Array', 'Float16Array', 'Float32Array', 'Float64Array', 'Uint8ClampedArray', 'BigUint64Array', 'BigInt64Array', 'DataView', 'Map', 'BigInt', 'Set', 'WeakMap', 'WeakSet', 'WeakRef', 'Iterator',
  'Proxy', 'Reflect', 'FinalizationRegistry', 'DisposableStack', 'AsyncDisposableStack', 'Temporal', 'decodeURI', 'decodeURIComponent', 'encodeURI', 'encodeURIComponent', 'escape', 'unescape', 'eval', 'isFinite', 'isNaN']);

/**
 * 받은 문제나 붙여 넣은 코드가 앱의 저장소를 읽거나 밖으로 보내지 못하게 통신과 저장 기능을 지운다.
 * 이름이 우연히 앱의 것과 겹쳐 fetch나 name 같은 변수가 엉뚱하게 동작하는 일도 막는다.
 */
export function shutDoors(scope: object = self): string[] {
  const left: string[] = [];
  for (let at: object | null = scope; at && at !== Object.prototype; at = Object.getPrototypeOf(at)) {
    const target = typeof EventTarget !== 'undefined' && at === EventTarget.prototype;
    if (target) continue;
    for (const name of Object.getOwnPropertyNames(at)) {
      if (allowed.has(name) || builtins.has(name)) continue;
      let gone = false;
      try { gone = delete (at as Record<string, unknown>)[name]; } catch { /* 지울 수 없는 이름 */ }
      if (!gone) { try { Object.defineProperty(at, name, { value: undefined }); } catch { left.push(name); } }
    }
  }
  return left;
}
