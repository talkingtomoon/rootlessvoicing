import type { ChordQuality } from './types';
import { degreeSemitone } from './degrees';
import { stackAscending } from './grading';
import { ROOT_NAMES, spellDegree } from './spelling';

/**
 * 코드톤 — 근음을 포함한 네 음(1 3 5 7). rootless를 외우기 전에 쓰는 층이다.
 *
 * rootless는 여기서 **1과 5를 빼고 9·13을 넣은 것**이다. 그래서 코드톤을 따로 외울 게 아니라,
 * 같은 코드를 두 층으로 보여주는 것이다 (`engine/voicings.ts`의 표가 여전히 유일한 출처).
 *
 * 알터드(`dom7b9b13`)의 ♭9·♭13은 구성음이 아니라 텐션이라 이 층에는 없다 —
 * 코드톤 층에서는 그냥 7로 친다. 그 색이 필요하면 rootless 층으로 가야 한다.
 */
export const TONE_DEGREES: Record<ChordQuality, string[]> = {
  m7: ['1', 'b3', '5', 'b7'],
  dom7: ['1', '3', '5', 'b7'],
  maj7: ['1', '3', '5', '7'],
  m7b5: ['1', 'b3', 'b5', 'b7'],
  dom7b9b13: ['1', '3', '5', 'b7'],
  m6: ['1', 'b3', '5', '6'],
};

/** 맨 아래 음은 C3 위 — 그 아래로 내려가면 네 음이 뭉쳐서 탁해진다 */
export const TONE_MIN = 48; // C3
/** 맨 위 음은 C5 아래 — 오른손 자리를 비워둔다 */
export const TONE_MAX = 72; // C5
/** 이 음 아래에서는 맨 아래 두 음을 단3도보다 좁게 두지 않는다 — 소리가 탁해진다 */
const MUD_BELOW = 55; // G3

export type ToneVoicing = {
  /** 0 = 근음 자리, 1·2·3 = 전위 */
  inversion: number;
  /** 낮은 음부터 */
  midi: number[];
  /** midi와 같은 순서의 도수 라벨 */
  degrees: string[];
};

const rotate = <T>(xs: T[], n: number): T[] => [...xs.slice(n), ...xs.slice(0, n)];

/** 전위 이름 — 화면에 그대로 쓴다 */
export const inversionName = (inv: number): string => (inv === 0 ? '근음 자리' : `${inv}전위`);
/** 차트 칸에 쓰는 한 글자 */
export const inversionTag = (inv: number): string => (inv === 0 ? '근' : String(inv));

/**
 * 이 코드가 치는 네 음.
 * 차트가 **6화음으로 적었으면 7 대신 6을 친다** (`C6` → C E G A).
 * 앱은 maj7로 옮겨 적혀 있지만(앱에 m6 외에는 6화음이 없다), 구성음을 보여주는
 * 층에서까지 B를 칠 이유는 없다. 라벨이 차트의 표기라 라벨에서 읽는다.
 */
export function toneDegrees(quality: ChordQuality, label = ''): string[] {
  if (quality === 'maj7' && /6$/.test(label)) return ['1', '3', '5', '6'];
  return TONE_DEGREES[quality];
}

/** 한 코드의 코드톤 후보 — 전위 네 가지 × 옥타브, 음역 밖은 버린다 */
export function toneCandidates(rootPc: number, quality: ChordQuality, label = ''): ToneVoicing[] {
  const out: ToneVoicing[] = [];
  for (let inversion = 0; inversion < 4; inversion++) {
    const degrees = rotate(toneDegrees(quality, label), inversion);
    const pcs = degrees.map((d) => (rootPc + degreeSemitone(d)) % 12);
    for (const base of [TONE_MIN, TONE_MIN + 12]) {
      const midi = stackAscending(pcs, base);
      if (midi[0] < TONE_MIN || midi[midi.length - 1] > TONE_MAX) continue;
      // 낮은 자리에서 아래 두 음이 붙으면 물에 가라앉는다 (3전위가 주로 여기 걸린다)
      if (midi[0] < MUD_BELOW && midi[1] - midi[0] < 3) continue;
      out.push({ inversion, midi, degrees });
    }
  }
  return out;
}

/** 코드톤 음이름 (midi와 같은 순서) */
export function toneNoteNames(rootPc: number, degrees: string[]): string[] {
  return degrees.map((d) => spellDegree(ROOT_NAMES[rootPc], d, degreeSemitone(d)));
}
