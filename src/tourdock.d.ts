// TourDock の型定義
// https://github.com/monou-jp/tourdock

export type TourDockSide = 'top' | 'bottom' | 'left' | 'right';
export type TourDockEndReason = 'done' | 'skip' | 'restart';

export interface TourDockStep {
    /** 案内する要素。CSS セレクタか要素。省略すると画面中央に出す */
    target?: string | Element | null;
    /** 見出し */
    title?: string;
    /** 説明文。改行もそのまま出る（HTML としては解釈しない） */
    text?: string;
    /** 吹き出しを優先して置く側 */
    side?: TourDockSide | '';
}

export interface TourDockStorage {
    get(key: string): string | null | undefined;
    set(key: string, value: string): void;
    remove(key: string): void;
    /** TourDock.resetAll() で呼ばれる（任意） */
    clear?(): void;
}

export interface TourDockLabels {
    next: string;
    prev: string;
    done: string;
    skip: string;
    title: string;
}

export interface TourDockOptions extends Partial<TourDockLabels> {
    /** 見終わったことを覚える名前。省略するとページの場所 */
    key?: string;
    /** 1つのページに複数の案内を置くときの名前 */
    tour?: string;
    /** once: 初めての人にだけ自動で出す / manual: 自動では出さない / always: 毎回出す */
    auto?: 'once' | 'manual' | 'always';
    /** 案内の内容。省略すると data-tourdock 属性から作る */
    steps?: TourDockStep[] | null;
    /** 枠と対象の間のすき間（px）。既定は 6 */
    padding?: number;
    /** 吹き出しを優先して置く側 */
    side?: TourDockSide | '';
    /** false にすると、見た目を埋め込まない */
    css?: boolean;
    /** CSP の nonce */
    nonce?: string;
    /** 見終わったことの保存先。省略すると localStorage */
    storage?: TourDockStorage | null;
    /** ボタンの言語。省略すると <html lang> から決める */
    lang?: string;
    onStart?: ((total: number) => void) | null;
    onStep?: ((index: number, step: TourDockStep) => void) | null;
    onEnd?: ((reason: TourDockEndReason, index: number) => void) | null;
}

export interface TourDockPlacement {
    side: TourDockSide | 'over';
    left: number;
    top: number;
}

export interface TourDockRect {
    left: number;
    top: number;
    width: number;
    height: number;
    right: number;
    bottom: number;
}

export interface TourDockApi {
    readonly version: string;
    /** 埋め込まれる CSS */
    readonly css: string;
    /** ボタンなどの文言。言語を足せる */
    labels: Record<string, TourDockLabels>;
    start(options?: TourDockOptions): boolean;
    stop(): void;
    next(): void;
    prev(): void;
    goTo(index: number): boolean;
    isActive(): boolean;
    current(): number;
    seen(keyOrOptions?: string | TourDockOptions): boolean;
    reset(keyOrOptions?: string | TourDockOptions): void;
    resetAll(options?: TourDockOptions): void;
    place(target: TourDockRect, width: number, height: number, viewportWidth: number, viewportHeight: number, gap?: number, prefer?: TourDockSide | ''): TourDockPlacement;
}

export interface TourDockStartEventDetail { tour: string; total: number; }
export interface TourDockStepEventDetail { tour: string; index: number; total: number; step: TourDockStep; }
export interface TourDockEndEventDetail { tour: string; reason: TourDockEndReason; step: number; }

declare global {
    interface Window {
        TourDock: TourDockApi;
        TOURDOCK_CONFIG?: TourDockOptions;
    }
    interface DocumentEventMap {
        'tourdock:start': CustomEvent<TourDockStartEventDetail>;
        'tourdock:step': CustomEvent<TourDockStepEventDetail>;
        'tourdock:end': CustomEvent<TourDockEndEventDetail>;
    }
}

declare const TourDock: TourDockApi;
export default TourDock;
