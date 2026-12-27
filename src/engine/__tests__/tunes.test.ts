import { describe, expect, it } from 'vitest';
import { DAYS_OF_WINE_AND_ROSES, SEE_THE_LIGHT, TUNES, sectionRange, tuneChords } from '../tunes';
import { bandMiss, voiceTune } from '../tuneVoicing';
import { HAND_MIN, TOP_MAX, TOP_MIN } from '../placement';
import { QUALITIES } from '../voicings';
import { toGlyphs } from '../spelling';

const tune = DAYS_OF_WINE_AND_ROSES;
const voiced = voiceTune(tune);

describe('곡 데이터', () => {
  it('32마디, 마디마다 4박', () => {
    expect(tune.bars).toHaveLength(32);
    for (const [i, bar] of tune.bars.entries()) {
      const beats = bar.reduce((s, c) => s + c.beats, 0);
      expect(beats, `${i + 1}마디`).toBe(tune.beatsPerBar);
    }
    expect(tuneChords(tune).reduce((s, c) => s + c.beats, 0)).toBe(128);
  });

  it('모든 코드가 앱의 여섯 quality 안에 있다 (차트 표기는 label에 남는다)', () => {
    for (const c of tuneChords(tune)) {
      expect(QUALITIES, c.label).toContain(c.quality);
      expect(c.rootPc).toBeGreaterThanOrEqual(0);
      expect(c.rootPc).toBeLessThan(12);
      expect(c.label.length).toBeGreaterThan(0);
    }
    // 알터드는 7♭9♭13으로, F6는 maj7로 옮겨 적는다
    expect(tuneChords(tune).find((c) => c.label === 'D7alt')!.quality).toBe('dom7b9b13');
    expect(tuneChords(tune).find((c) => c.label === 'F6')!.quality).toBe('maj7');
  });

  it('TUNES에 등록돼 있다', () => {
    expect(TUNES.map((t) => t.id)).toContain(tune.id);
  });
});

describe('곡 보이싱 (voiceTune)', () => {
  it('엄지는 C4–C5, 전체는 손 범위 안', () => {
    for (const v of voiced) {
      const top = v.midi[v.midi.length - 1];
      expect(top, v.chord.label).toBeGreaterThanOrEqual(TOP_MIN);
      expect(top, v.chord.label).toBeLessThanOrEqual(TOP_MAX);
      expect(v.midi[0], v.chord.label).toBeGreaterThanOrEqual(HAND_MIN);
    }
  });

  it('첫 코드부터 손 이동이 작다 (성부당 5반음 이하)', () => {
    for (let i = 1; i < voiced.length; i++) {
      const d = voiced[i].midi.map((n, j) => Math.abs(n - voiced[i - 1].midi[j]));
      expect(Math.max(...d), `${voiced[i - 1].chord.label} → ${voiced[i].chord.label}`).toBeLessThanOrEqual(5);
    }
  });

  it('ii–V는 한 음만 움직인다 (Gm7 → C7, Dm7 → G7, B♭m7 → E♭7)', () => {
    const at = (label: string) => voiced.findIndex((v) => v.chord.label === label);
    const pair = (a: string, b: string) => {
      const i = voiced.findIndex((v, k) => v.chord.label === a && voiced[k + 1]?.chord.label === b);
      expect(i, `${a} → ${b}`).toBeGreaterThanOrEqual(0);
      return voiced[i + 1].moved;
    };
    expect(pair('Gm7', 'C7')).toBe(1);
    expect(pair('Dm7', 'G7')).toBe(1);
    expect(pair('B♭m7', 'E♭7')).toBe(1);
    expect(at('Em7♭5')).toBeGreaterThanOrEqual(0);
  });

  it('첫 네 코드의 보이싱 (손검산)', () => {
    const show = (i: number) => `${voiced[i].form} ${voiced[i].noteNames.map(toGlyphs).join(' ')}`;
    expect(show(0)).toBe('A A C E G'); // Fmaj7
    expect(show(1)).toBe('B G C D♭ F'); // E♭7
    expect(show(2)).toBe('B F♯ B♭ C E♭'); // D7alt
    expect(show(3)).toBe('B F♯ B C E'); // D7 — 텐션만 풀린다
  });

  it('같은 코드는 거의 같은 자리에 온다 — 두 번째 A 머리에서만 다시 잡는다', () => {
    const shapes = new Map<string, Set<string>>();
    for (const v of voiced) {
      const key = v.chord.label;
      if (!shapes.has(key)) shapes.set(key, new Set());
      shapes.get(key)!.add(`${v.form}:${v.midi.join(',')}`);
    }
    // 두 자리 이상 쓰는 코드는 둘뿐이고, 둘 다 두 자리까지만
    const multi = [...shapes].filter(([, set]) => set.size > 1).map(([label]) => label);
    expect(multi.sort()).toEqual(['E♭7', 'Fmaj7']);
    for (const [label, set] of shapes) expect(set.size, label).toBeLessThanOrEqual(2);
    // 둘째 A는 C7에서 가장 가까운 자리로 다시 잡는다
    const secondF = voiced.findIndex((v, i) => v.chord.label === 'Fmaj7' && i > 16);
    expect(voiced[secondF].form).toBe('B');
    expect(voiced[secondF].moved).toBeLessThanOrEqual(3);
  });
});

describe("I'm Beginning to See the Light", () => {
  const light = SEE_THE_LIGHT;
  const lit = voiceTune(light);
  const at = (label: string, from = 0) => lit.findIndex((v, i) => i >= from && v.chord.label === label);
  /** a → b가 네 성부 모두 같은 방향으로 반음 움직였는가 */
  const slide = (i: number, step: number) =>
    lit[i + 1].midi.every((n, j) => n - lit[i].midi[j] === step);

  it('A A B A 32마디, 마디마다 4박', () => {
    expect(light.bars).toHaveLength(32);
    for (const [i, bar] of light.bars.entries()) {
      expect(bar.reduce((s, c) => s + c.beats, 0), `${i + 1}마디`).toBe(light.beatsPerBar);
    }
    expect(TUNES.map((t) => t.id)).toContain(light.id);
  });

  it('끝부분 늘어난 마디(outro)는 없고, 턴어라운드는 남아 있다', () => {
    const label = (bars: typeof light.bars) => bars.map((b) => b.map((c) => `${c.label}:${c.beats}`).join('/'));
    const a1 = label(light.bars.slice(0, 8));
    const a2 = label(light.bars.slice(8, 16));
    const a3 = label(light.bars.slice(24, 32));
    // 마지막 A는 첫 A와 같다 — D7·G7이 한 마디씩 늘어나지 않는다
    expect(a3).toEqual(a1);
    expect(a1[6]).toBe('D7:2/G7:2');
    // 되돌아가는 A는 턴어라운드로 끝난다 (차트의 괄호 부분)
    expect(a1[7]).toBe('C:2/D\u22127:1/G7:1');
    // B로 넘어가는 A만 2번 엔딩으로 C 한 마디
    expect(a2.slice(0, 7)).toEqual(a1.slice(0, 7));
    expect(a2[7]).toBe('C:4');
  });

  it('따로 돌릴 구간은 A와 B — 같은 구간을 두 번 적지 않는다', () => {
    expect(light.sections).toEqual([
      { name: 'A', bars: [1, 8] },
      { name: 'B', bars: [17, 24] },
    ]);
    for (const tune of TUNES) {
      for (const sec of tune.sections ?? []) {
        expect(sec.bars[0], `${tune.short} ${sec.name}`).toBeGreaterThanOrEqual(1);
        expect(sec.bars[1], `${tune.short} ${sec.name}`).toBeLessThanOrEqual(tune.bars.length);
        expect(sec.bars[0]).toBeLessThan(sec.bars[1]);
      }
    }
  });

  it('차트 표기는 label에, 코드는 여섯 quality로', () => {
    for (const c of tuneChords(light)) expect(QUALITIES, c.label).toContain(c.quality);
    // F−6은 m6으로 (앞에 m7로 물러앉지 마라), C6는 maj7로
    expect(tuneChords(light).find((c) => c.label === 'F−6')!.quality).toBe('m6');
    expect(tuneChords(light).find((c) => c.label === 'C6')!.quality).toBe('maj7');
    // 알터드로 적힐 자리가 없다 — 차트에 없으면 만들지 않는다
    expect(tuneChords(light).some((c) => c.quality === 'dom7b9b13')).toBe(false);
  });

  it('구간을 코드 인덱스로 자른다 (sectionRange)', () => {
    expect(sectionRange(light)).toEqual([0, tuneChords(light).length]);
    // A는 1–8마디 = 앞의 13개 (두 코드짜리 일곱 마디 + C 한 마디)
    const [aFrom, aCount] = sectionRange(light, [1, 8]);
    expect(aFrom).toBe(0);
    expect(lit.slice(aFrom, aFrom + aCount).map((v) => v.chord.label)).toEqual([
      'C6', 'F\u22126', 'C6', 'A7', 'D7', 'G7', 'E\u266d\u22127', 'A\u266d7', 'C6', 'B7', 'B\u266d7', 'A7', 'D7', 'G7',
      // 끝 마디에 턴어라운드가 붙어 있다 — A를 혼자 돌려도 제자리로 돌아온다
      'C', 'D\u22127', 'G7',
    ]);
    // B는 17–24마디
    const [bFrom, bCount] = sectionRange(light, [17, 24]);
    expect(lit.slice(bFrom, bFrom + bCount).map((v) => v.chord.label)).toEqual([
      'E7', 'E7', 'E\u266d7', 'E\u266d7', 'D7', 'D7', 'E\u266d\u22127', 'A\u266d7', 'D\u22127', 'G7',
    ]);
  });

  it('B에서 E7 → E♭7 → D7은 네 성부가 반음씩 내려간다', () => {
    const e7 = at('E7');
    expect(lit[e7 + 1].chord.label).toBe('E7');
    expect(slide(e7 + 1, -1), 'E7 → E♭7').toBe(true);
    expect(lit[e7 + 3].chord.label).toBe('E♭7');
    expect(slide(e7 + 3, -1), 'E♭7 → D7').toBe(true);
    expect(lit[e7 + 4].chord.label).toBe('D7');
  });

  it('A의 B7 → B♭7 → A7도 반음 하행이다', () => {
    const b7 = at('B7');
    expect(slide(b7, -1), 'B7 → B♭7').toBe(true);
    expect(slide(b7 + 1, -1), 'B♭7 → A7').toBe(true);
  });

  it('ii–V는 한 음만 (E♭−7 → A♭7, D−7 → G7)', () => {
    expect(lit[at('A♭7')].moved).toBe(1);
    expect(lit[at('G7', at('D−7'))].moved).toBe(1);
  });

  it('밴드를 나가도 손 범위 안이고, 멀리 흘러가지 않는다', () => {
    expect(bandMiss(lit[0].midi), '첫 코드는 밴드 안').toBe(0);
    for (const v of lit) {
      const top = v.midi[v.midi.length - 1];
      expect(v.midi[0], v.chord.label).toBeGreaterThanOrEqual(HAND_MIN);
      expect(top, v.chord.label).toBeLessThanOrEqual(TOP_MAX);
      // 반음 하행으로 내려가는 것까지만 허용한다 — 옥타브가 통째로 샤다면 버그다
      expect(top, `${v.chord.label} 너무 낮다`).toBeGreaterThanOrEqual(TOP_MIN - 4);
    }
  });
});
