import type { Form } from './types';
import type { Tune, TuneChord } from './tunes';
import { tuneChords } from './tunes';
import { getVoicing } from './voicings';
import { HAND_MAX, HAND_MIN, placeVoicing, TOP_MAX, TOP_MIN } from './placement';
import { spellVoicing } from './spelling';
import { ROOT_NAMES } from './spelling';
import { inversionName, inversionTag, toneCandidates, toneNoteNames } from './chordTones';

/**
 * 곡 한 곡의 보이싱을 고른다 — **폼(A/B)과 옥타브를 보이스리딩으로 정한다.**
 *
 * 후보는 각 코드의 A형·B형 × 옥타브(canonical ±1). 손 범위(HAND_MIN..HAND_MAX) 밖은 버린다.
 * 직전 코드와 성부별 이동량 합이 가장 작은 후보를 고르고, 같으면 **폼을 유지하는 쪽**을 고른다
 * (ii–V 안에서 폼이 흔들리면 손 모양이 깨진다).
 *
 * 첫 코드는 엄지가 G4(67) 근처인 후보로 시작한다 — 너무 낮지도 높지도 않은 자리.
 *
 * **엄지 C4–C5는 곡 안에선 무른 제약이다.** 밖으로 나가면 반음당 `OUT_OF_BAND`를
 * 비용에 더해, 보이스리딩이 확실히 이길 때만 나간다. 반음으로 내려가는 도미넌트 연쇄
 * (E7→E♭7→D7)에서 마지막 한 칸이 범위를 넘는다고 손을 위로 튀게 할 수는 없다.
 * 첫 코드만은 반드시 밴드 안에서 시작한다.
 *
 * 코드톤 층(`voiceTuneTones`)도 **같은 고르개**를 쓴다 — 후보만 전위로 바뀐다.
 */
export type VoicedChord = {
  chord: TuneChord;
  form: Form;
  /** 화면에 그대로 쓰는 모양 이름 ('A형') */
  shape: string;
  /** 차트 칸에 쓰는 한 글자 ('A') */
  tag: string;
  /** 낮은 성부부터 */
  midi: number[];
  /** midi와 같은 순서의 음이름 */
  noteNames: string[];
  /** midi와 같은 순서의 도수 라벨 */
  degrees: string[];
  /** 직전 코드에서 움직인 성부 수 (첫 코드는 0) */
  moved: number;
};

/** 코드톤 층 — 근음을 포함한 네 음. 폼 대신 전위가 있다 */
export type TonedChord = Omit<VoicedChord, 'form'> & { inversion: number };

/** 두 층이 같이 쓰는 모양 — 화면은 이것만 본다 */
export type ShownChord = Omit<VoicedChord, 'form'>;

const FORMS: Form[] = ['A', 'B'];
const START_TOP = 67; // G4
/** 코드톤은 더 낮게 앉는다 — 근음이 들어와서 한 음만큼 아래로 내려간다 */
const TONE_START_TOP = 64; // E4
/** 엄지가 C4–C5 밖으로 나간 반음당 비용. 성부 이동 반음과 같은 단위다 */
const OUT_OF_BAND = 8;

/** 엄지가 C4–C5 밖으로 나간 반음 수 (안에 있으면 0) */
export function bandMiss(midi: number[]): number {
  const top = midi[midi.length - 1];
  if (top < TOP_MIN) return TOP_MIN - top;
  if (top > TOP_MAX) return top - TOP_MAX;
  return 0;
}

function candidates(chord: TuneChord): { form: Form; midi: number[] }[] {
  const out: { form: Form; midi: number[] }[] = [];
  for (const form of FORMS) {
    const base = placeVoicing(chord.rootPc, getVoicing(chord.quality, form));
    for (const shift of [-12, 0, 12]) {
      const midi = base.map((n) => n + shift);
      const top = midi[midi.length - 1];
      // 손 범위만 단호하게 걸러낸다. 엄지 밴드는 bandMiss가 비용으로 물어놓는다
      if (midi[0] < HAND_MIN || top > HAND_MAX) continue;
      out.push({ form, midi });
    }
  }
  return out;
}

const distance = (a: number[], b: number[]) => a.reduce((sum, n, i) => sum + Math.abs(n - b[i]), 0);

/**
 * 후보 줄에서 한 줄을 고른다 — 두 층이 함께 쓴다.
 * 첫 자리는 `startTop`에 가장 가깝게, 그다음부터는 이동량 + 밴드 비용이 최소인 쪽.
 * 비기면 `same`(폼·전위 유지)이 이긴다.
 */
function pickChain<T extends { midi: number[] }>(
  perChord: T[][],
  opts: { startTop: number; miss?: (midi: number[]) => number; same: (a: T, b: T) => boolean },
): T[] {
  const miss = opts.miss ?? (() => 0);
  const top = (m: number[]) => m[m.length - 1];
  const chosen: T[] = [];
  let prev: T | null = null;

  for (const options of perChord) {
    const best = options.reduce((bestSoFar, cand) => {
      if (!prev) {
        // 첫 코드: 밴드 안에서, 꼭대기가 startTop에 가장 가까운 자리
        const score = Math.abs(top(cand.midi) - opts.startTop) + 99 * miss(cand.midi);
        const bestScore = Math.abs(top(bestSoFar.midi) - opts.startTop) + 99 * miss(bestSoFar.midi);
        return score < bestScore ? cand : bestSoFar;
      }
      const cost = distance(cand.midi, prev.midi) + OUT_OF_BAND * miss(cand.midi);
      const bestCost = distance(bestSoFar.midi, prev.midi) + OUT_OF_BAND * miss(bestSoFar.midi);
      if (cost !== bestCost) return cost < bestCost ? cand : bestSoFar;
      if (opts.same(cand, prev) && !opts.same(bestSoFar, prev)) return cand;
      return bestSoFar;
    }, options[0]);

    chosen.push(best);
    prev = best;
  }
  return chosen;
}

const movedFrom = (midi: number[], prev: number[] | null) =>
  prev ? midi.filter((n, i) => n !== prev[i]).length : 0;

export function voiceTune(tune: Tune): VoicedChord[] {
  const chords = tuneChords(tune);
  const picked = pickChain(chords.map(candidates), {
    startTop: START_TOP,
    miss: bandMiss,
    same: (a, b) => a.form === b.form,
  });

  return picked.map((best, i) => ({
    chord: chords[i],
    form: best.form,
    shape: `${best.form}형`,
    tag: best.form,
    midi: best.midi,
    noteNames: spellVoicing(ROOT_NAMES[chords[i].rootPc], getVoicing(chords[i].quality, best.form)),
    degrees: getVoicing(chords[i].quality, best.form).degrees,
    moved: movedFrom(best.midi, i > 0 ? picked[i - 1].midi : null),
  }));
}

/**
 * 코드톤 층 — 근음을 포함한 네 음으로 같은 곡을 친다.
 * 후보는 전위 네 가지 × 옥타브(`toneCandidates`)고, 음역은 거기서 단호하게 걸린다.
 * 그래서 밴드 비용은 없다 — 자리를 고르는 것은 보이스리딩뿐이다.
 */
export function voiceTuneTones(tune: Tune): TonedChord[] {
  const chords = tuneChords(tune);
  const picked = pickChain(
    chords.map((c) => toneCandidates(c.rootPc, c.quality, c.label)),
    { startTop: TONE_START_TOP, same: (a, b) => a.inversion === b.inversion },
  );

  return picked.map((best, i) => ({
    chord: chords[i],
    inversion: best.inversion,
    shape: inversionName(best.inversion),
    tag: inversionTag(best.inversion),
    midi: best.midi,
    noteNames: toneNoteNames(chords[i].rootPc, best.degrees),
    degrees: best.degrees,
    moved: movedFrom(best.midi, i > 0 ? picked[i - 1].midi : null),
  }));
}

/** 한 박의 길이(초) */
export function beatSeconds(bpm: number): number {
  return 60 / bpm;
}
