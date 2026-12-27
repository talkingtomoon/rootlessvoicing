import { describe, expect, it } from 'vitest';
import {
  TONE_DEGREES,
  TONE_MAX,
  TONE_MIN,
  toneCandidates,
  toneDegrees,
  toneNoteNames,
} from '../chordTones';
import { QUALITIES } from '../voicings';
import { SEE_THE_LIGHT, DAYS_OF_WINE_AND_ROSES, tuneChords } from '../tunes';
import { voiceTune, voiceTuneTones } from '../tuneVoicing';
import { degreeSemitone } from '../degrees';
import { toGlyphs } from '../spelling';

describe('코드톤 (구성음)', () => {
  it('여섯 quality 모두 근음부터 네 음이다', () => {
    for (const q of QUALITIES) {
      const d = TONE_DEGREES[q];
      expect(d, q).toHaveLength(4);
      expect(d[0], q).toBe('1');
      // 오름차순 — 근음 자리니까
      const semis = d.map(degreeSemitone);
      expect(semis, q).toEqual([...semis].sort((a, b) => a - b));
    }
    // 알터드의 ♭9·♭13은 구성음이 아니다 — 코드톤 층에서는 그냥 7로 친다
    expect(TONE_DEGREES.dom7b9b13).toEqual(TONE_DEGREES.dom7);
  });

  it('차트가 6화음이면 7 대신 6 (C6 → C E G A)', () => {
    expect(toneDegrees('maj7', 'C6')).toEqual(['1', '3', '5', '6']);
    expect(toneDegrees('maj7', 'Fmaj7')).toEqual(['1', '3', '5', '7']);
    expect(toneDegrees('maj7', 'C')).toEqual(['1', '3', '5', '7']);
    expect(toneNoteNames(0, toneDegrees('maj7', 'C6'))).toEqual(['C', 'E', 'G', 'A']);
  });

  it('후보는 음역 안에 있고, 낮은 자리에서 아래 두 음이 붙지 않는다', () => {
    for (const rootPc of [0, 3, 7, 11]) {
      for (const q of QUALITIES) {
        const cands = toneCandidates(rootPc, q);
        expect(cands.length, `${rootPc} ${q}`).toBeGreaterThan(0);
        for (const c of cands) {
          expect(c.midi[0]).toBeGreaterThanOrEqual(TONE_MIN);
          expect(c.midi[3]).toBeLessThanOrEqual(TONE_MAX);
          expect([...c.midi], '오름차순').toEqual([...c.midi].sort((a, b) => a - b));
          if (c.midi[0] < 55) expect(c.midi[1] - c.midi[0], '탁한 밑바닥').toBeGreaterThanOrEqual(3);
        }
      }
    }
  });
});

describe('곡의 코드톤 층 (voiceTuneTones)', () => {
  const tones = voiceTuneTones(SEE_THE_LIGHT);

  it('rootless 층과 코드 수가 같다 — 같은 곡의 두 층이다', () => {
    expect(tones).toHaveLength(tuneChords(SEE_THE_LIGHT).length);
    expect(tones).toHaveLength(voiceTune(SEE_THE_LIGHT).length);
    expect(tones.map((t) => t.chord.label)).toEqual(voiceTune(SEE_THE_LIGHT).map((v) => v.chord.label));
  });

  it('근음이 들어 있다 (rootless와 다른 점)', () => {
    for (const t of tones) {
      expect(t.degrees, t.chord.label).toContain('1');
      expect(t.midi.map((m) => m % 12), t.chord.label).toContain(t.chord.rootPc % 12);
    }
  });

  it('C6는 B가 아니라 A를 친다', () => {
    const c6 = tones.find((t) => t.chord.label === 'C6')!;
    expect(c6.noteNames.map(toGlyphs).sort()).toEqual(['A', 'C', 'E', 'G']);
  });

  it('손이 한 자리에 머문다 — 성부당 4반음 이하', () => {
    for (let i = 1; i < tones.length; i++) {
      const d = tones[i].midi.map((n, j) => Math.abs(n - tones[i - 1].midi[j]));
      expect(Math.max(...d), `${tones[i - 1].chord.label} → ${tones[i].chord.label}`).toBeLessThanOrEqual(4);
    }
  });

  it('다른 곡에서도 음역을 지킨다', () => {
    for (const t of voiceTuneTones(DAYS_OF_WINE_AND_ROSES)) {
      expect(t.midi[0], t.chord.label).toBeGreaterThanOrEqual(TONE_MIN);
      expect(t.midi[3], t.chord.label).toBeLessThanOrEqual(TONE_MAX);
    }
  });
});
