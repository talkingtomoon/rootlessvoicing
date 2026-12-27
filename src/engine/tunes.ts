import type { ChordQuality } from './types';

/**
 * 곡 모드 — 실제 곡의 진행을 순서대로 치는 연습.
 *
 * 차트의 코드를 앱의 여섯 quality로 **옮겨 적는다**. 앱에 없는 모양을 새로 만들지 마라:
 * - `D7(♭5♭9)` · `D7(♯5♯9)` 같은 알터드는 전부 `dom7b9b13`
 * - `F6`는 `maj7`로 친다 (6과 7의 차이는 라벨에 남긴다)
 * - `B♭-`는 `m7` (m6으로 치고 싶으면 그 자리만 바꿔 듣는다)
 *
 * `label`은 **차트에 적힌 표기 그대로**다 — 화면에는 이걸 보여준다.
 * 앱이 만들어내는 심볼(`chordSymbol`)과 다를 수 있고, 그게 맞다.
 */
export type TuneChord = {
  rootPc: number;
  quality: ChordQuality;
  /** 이 코드가 차지하는 박 (4/4의 한 마디 = 4) */
  beats: number;
  /** 차트 표기 그대로 */
  label: string;
};

export type Tune = {
  id: string;
  title: string;
  /** 곡 고르는 버튼에 쓰는 짧은 이름 */
  short: string;
  composer: string;
  /** 조성 (pitch class) — 표시용 */
  keyPc: number;
  beatsPerBar: number;
  /** 마디별 코드 */
  bars: TuneChord[][];
  /**
   * 따로 돌리면서 연습할 구간 — 마디 번호는 **1부터, 양쪽 포함**.
   * 같은 구간이 여러 번 나오면 한 번만 적는다 (AABA면 A와 B 둘).
   */
  sections?: { name: string; bars: [number, number] }[];
};

const bar = (...chords: [number, ChordQuality, string, number?][]): TuneChord[] =>
  chords.map(([rootPc, quality, label, beats]) => ({ rootPc, quality, label, beats: beats ?? 4 }));

/** The Days of Wine and Roses — Henry Mancini, F장조 32마디 */
export const DAYS_OF_WINE_AND_ROSES: Tune = {
  id: 'days-of-wine-and-roses',
  title: 'The Days of Wine and Roses',
  short: 'Wine and Roses',
  composer: 'Mancini',
  keyPc: 5,
  beatsPerBar: 4,
  bars: [
    bar([5, 'maj7', 'Fmaj7']),
    bar([3, 'dom7', 'E♭7']),
    bar([2, 'dom7b9b13', 'D7alt']),
    bar([2, 'dom7', 'D7']),
    bar([7, 'm7', 'Gm7']),
    bar([7, 'm7', 'Gm7']),
    bar([10, 'm7', 'B♭m7']),
    bar([3, 'dom7', 'E♭7']),
    bar([9, 'm7', 'Am7']),
    bar([2, 'm7', 'Dm7']),
    bar([7, 'm7', 'Gm7']),
    bar([0, 'dom7', 'C7']),
    bar([4, 'm7b5', 'Em7♭5', 2], [9, 'dom7b9b13', 'A7♭9', 2]),
    bar([2, 'm7', 'Dm7', 2], [7, 'dom7', 'G7', 2]),
    bar([7, 'm7', 'Gm7']),
    bar([0, 'dom7', 'C7']),
    bar([5, 'maj7', 'Fmaj7']),
    bar([3, 'dom7', 'E♭7']),
    bar([2, 'dom7b9b13', 'D7alt']),
    bar([2, 'dom7', 'D7']),
    bar([7, 'm7', 'Gm7']),
    bar([7, 'm7', 'Gm7']),
    bar([10, 'm7', 'B♭m7']),
    bar([3, 'dom7', 'E♭7']),
    bar([9, 'm7', 'Am7']),
    bar([2, 'm7', 'Dm7']),
    bar([11, 'm7b5', 'Bm7♭5']),
    bar([10, 'dom7', 'B♭7']),
    bar([9, 'm7', 'Am7', 2], [2, 'm7', 'Dm7', 2]),
    bar([7, 'm7', 'Gm7', 2], [0, 'dom7', 'C7', 2]),
    bar([5, 'maj7', 'F6']),
    bar([7, 'm7', 'Gm7', 2], [0, 'dom7', 'C7', 2]),
  ],
  // ABAC — 두 번째 A는 첫 번째과 같아서 적지 않는다
  sections: [
    { name: 'A', bars: [1, 8] },
    { name: 'B', bars: [9, 16] },
    { name: 'C', bars: [25, 32] },
  ],
};


/** I'm Beginning to See the Light — Ellington·Hodges·James·George, C장조 AABA.
 *  차트의 반복과 1·2번 엔딩을 펴서 34마디 (마지막 A에서 D7·G7이 한 마디씩 늘어난다). */
/**
 * A — 8마디. **끝 마디만 다르다**:
 * 위로 되돌아갈 땐 턴어라운드(`C · D−7 G7` — 차트의 1번 엔딩),
 * B로 넘어갈 땐 C 한 마디(2번 엔딩).
 * 마지막 A가 더 길게 늘어나는 차트의 끝부분은 뜨지 않는다 — D7·G7은 한 마디에 둘씩이다.
 */
const SEE_THE_LIGHT_A = (turnaround: boolean): TuneChord[][] => [
  bar([0, 'maj7', 'C6', 2], [5, 'm6', 'F−6', 2]),
  bar([0, 'maj7', 'C6', 2], [9, 'dom7', 'A7', 2]),
  bar([2, 'dom7', 'D7', 2], [7, 'dom7', 'G7', 2]),
  bar([3, 'm7', 'E♭−7', 2], [8, 'dom7', 'A♭7', 2]),
  bar([0, 'maj7', 'C6', 2], [11, 'dom7', 'B7', 2]),
  bar([10, 'dom7', 'B♭7', 2], [9, 'dom7', 'A7', 2]),
  bar([2, 'dom7', 'D7', 2], [7, 'dom7', 'G7', 2]),
  turnaround
    ? bar([0, 'maj7', 'C', 2], [2, 'm7', 'D−7', 1], [7, 'dom7', 'G7', 1])
    : bar([0, 'maj7', 'C']),
];

const SEE_THE_LIGHT_B: TuneChord[][] = [
  bar([4, 'dom7', 'E7']),
  bar([4, 'dom7', 'E7']),
  bar([3, 'dom7', 'E♭7']),
  bar([3, 'dom7', 'E♭7']),
  bar([2, 'dom7', 'D7']),
  bar([2, 'dom7', 'D7']),
  bar([3, 'm7', 'E♭−7', 2], [8, 'dom7', 'A♭7', 2]),
  bar([2, 'm7', 'D−7', 2], [7, 'dom7', 'G7', 2]),
];

export const SEE_THE_LIGHT: Tune = {
  id: 'im-beginning-to-see-the-light',
  title: "I'm Beginning to See the Light",
  short: 'See the Light',
  composer: 'Ellington',
  keyPc: 0,
  beatsPerBar: 4,
  bars: [...SEE_THE_LIGHT_A(true), ...SEE_THE_LIGHT_A(false), ...SEE_THE_LIGHT_B, ...SEE_THE_LIGHT_A(true)],
  sections: [
    { name: 'A', bars: [1, 8] },
    { name: 'B', bars: [17, 24] },
  ],
};

export const TUNES: Tune[] = [DAYS_OF_WINE_AND_ROSES, SEE_THE_LIGHT];

/** 마디를 펴서 코드 순서대로 */
export function tuneChords(tune: Tune): TuneChord[] {
  return tune.bars.flat();
}

/**
 * 구간(마디 번호, 1부터 양쪽 포함)에 해당하는 **코드 인덱스** — `[처음, 개수]`.
 * 한 마디에 코드가 여럿이라 마디 번호로 바로 자를 수 없다. 화면·재생·연습이 다 이걸 쓴다.
 */
export function sectionRange(tune: Tune, bars?: [number, number]): [number, number] {
  const count = (bs: TuneChord[][]) => bs.reduce((n, b) => n + b.length, 0);
  if (!bars) return [0, count(tune.bars)];
  return [count(tune.bars.slice(0, bars[0] - 1)), count(tune.bars.slice(bars[0] - 1, bars[1]))];
}
