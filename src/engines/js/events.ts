type Listener = (...args: any[]) => void;
/** 앱이 만들어 넣은 클래스의 이름표. 추적 화면이 속을 열지 않고 이름만 보여 준다. */
export const builtinName = Symbol('cs.builtin');
export const markBuiltin = (made: Function, name: string) => { Object.defineProperty(made, builtinName, { value: name }); };
/** Node.js의 EventEmitter 가운데 자주 쓰는 것 */
export class EventEmitter {
  #all = new Map<string | symbol, { call: Listener; once: boolean }[]>();
  on(name: string | symbol, call: Listener) { this.#all.set(name, [...this.#all.get(name) ?? [], { call, once: false }]); return this; }
  once(name: string | symbol, call: Listener) { this.#all.set(name, [...this.#all.get(name) ?? [], { call, once: true }]); return this; }
  addListener(name: string | symbol, call: Listener) { return this.on(name, call); }
  off(name: string | symbol, call: Listener) {
    const list = this.#all.get(name) ?? [], at = list.map(each => each.call).lastIndexOf(call);
    if (at >= 0) this.#all.set(name, list.filter((_, index) => index !== at));
    return this;
  }
  removeListener(name: string | symbol, call: Listener) { return this.off(name, call); }
  removeAllListeners(name?: string | symbol) { if (name === undefined) this.#all.clear(); else this.#all.delete(name); return this; }
  listenerCount(name: string | symbol) { return this.#all.get(name)?.length ?? 0; }
  emit(name: string | symbol, ...args: unknown[]) {
    const list = this.#all.get(name) ?? [];
    if (!list.length) { if (name === 'error') throw args[0]; return false; }
    if (list.some(each => each.once)) this.#all.set(name, list.filter(each => !each.once));
    for (const { call } of list) call.apply(this, args);
    return true;
  }
}
markBuiltin(EventEmitter, 'EventEmitter');
