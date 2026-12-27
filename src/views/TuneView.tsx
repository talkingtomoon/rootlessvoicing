import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Tune } from '../engine/tunes';
import { TUNES } from '../engine/tunes';
import { beatSeconds, voiceTune, voiceTuneTones, type ShownChord, type VoicedChord } from '../engine/tuneVoicing';
import { keyName, toGlyphs } from '../engine/spelling';
import { playChord, playProgression, stopAll } from '../audio/audio';
import { Keyboard, type KeyHighlight } from '../components/Keyboard';
import { Seg } from '../components/Seg';

type Props = {
  /** 이 곡으로 순서대로 연습하기 */
  onPractice: (tune: Tune) => void;
};

const TEMPOS = [
  { id: 'slow', label: '느리게', bpm: 60 },
  { id: 'medium', label: '보통', bpm: 100 },
  { id: 'fast', label: '빠르게', bpm: 140 },
] as const;

type TempoId = (typeof TEMPOS)[number]['id'];

/** 치는 층 — rootless(연습하는 것)와 코드톤(어제까지 치던 것) */
type Layer = 'rootless' | 'tones';
const LAYERS: Layer[] = ['rootless', 'tones'];
const LAYER_LABELS = ['rootless', '코드톤'];

/**
 * 곡 모드 — 차트를 보고, 한 코드씩 듣고, 전체를 이어서 듣는다.
 * 폼(A/B)과 옥타브는 `voiceTune`이 보이스리딩으로 정한다 — 손으로 적지 마라.
 */
export function TuneView({ onPractice }: Props) {
  const [tuneId, setTuneId] = useState(TUNES[0].id);
  const [layer, setLayer] = useState<Layer>('rootless');
  const tune = TUNES.find((t) => t.id === tuneId) ?? TUNES[0];
  const rootless = useMemo(() => voiceTune(tune), [tune]);
  const tones = useMemo(() => voiceTuneTones(tune), [tune]);
  const voiced: ShownChord[] = layer === 'tones' ? tones : rootless;

  const [tempo, setTempo] = useState<TempoId>('medium');
  const bpm = TEMPOS.find((t) => t.id === tempo)!.bpm;
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  const clearTimers = useCallback(() => {
    for (const t of timers.current) clearTimeout(t);
    timers.current = [];
  }, []);

  const stop = useCallback(() => {
    clearTimers();
    stopAll();
    setPlaying(false);
  }, [clearTimers]);

  useEffect(() => stop, [stop]);
  useEffect(() => {
    stop();
    setCursor(0);
  }, [tuneId, stop]);
  // 층을 바꾸면 멈춘다 — 예약된 오디오가 옆 층의 음을 들고 있다
  useEffect(() => stop(), [layer, stop]);

  /** 전체 재생 — 오디오는 한 번에 스케줄하고, 화면 커서만 타이머로 따라간다 */
  function playAll(from = 0) {
    clearTimers();
    stopAll();
    const beat = beatSeconds(bpm);
    const rest = voiced.slice(from);
    const offsets = playProgression(rest.map((v) => ({ midi: v.midi, seconds: v.chord.beats * beat })));
    setPlaying(true);
    setCursor(from);
    offsets.forEach((ms, i) => {
      timers.current.push(setTimeout(() => setCursor(from + i), ms));
    });
    const total = rest.reduce((s, v) => s + v.chord.beats * beat, 0);
    timers.current.push(setTimeout(() => setPlaying(false), total * 1000));
  }

  function tapChord(index: number) {
    stop();
    setCursor(index);
    playChord(voiced[index].midi);
  }

  const current = voiced[cursor];
  const next = voiced[cursor + 1];
  const highlights: KeyHighlight[] = current.midi.map((midi, i) => ({
    midi,
    label: current.degrees[i],
    kind: 'answer',
  }));

  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-5 px-4 py-6">
      <div className="flex flex-wrap items-center justify-center gap-2">
        {TUNES.length > 1 && (
          <Seg
            options={TUNES.map((t) => t.id)}
            labels={TUNES.map((t) => t.short)}
            value={tuneId}
            onChange={setTuneId}
          />
        )}
        <Seg options={LAYERS} labels={LAYER_LABELS} value={layer} onChange={setLayer} />
      </div>

      <div className="text-center">
        <h2 className="font-display text-2xl text-ivory">{tune.title}</h2>
        <div className="mt-1 text-xs tracking-widest text-muted">
          {tune.composer} · {toGlyphs(keyName(tune.keyPc))} · {tune.bars.length}마디
        </div>
      </div>

      {/* 차트 — 한 줄에 네 마디 */}
      <div className="grid grid-cols-4 gap-1">
        {tune.bars.map((barChords, barIdx) => {
          const firstIndex = tune.bars.slice(0, barIdx).reduce((n, b) => n + b.length, 0);
          const active = cursor >= firstIndex && cursor < firstIndex + barChords.length;
          return (
            <div
              key={barIdx}
              className={`flex min-h-14 flex-col justify-center gap-0.5 rounded-lg border px-1 py-1.5 ${
                active ? 'border-brass bg-surface' : 'border-line bg-felt-deep'
              }`}
            >
              {barChords.map((chord, i) => {
                const index = firstIndex + i;
                const v = voiced[index];
                const here = cursor === index;
                return (
                  <button
                    key={i}
                    onClick={() => tapChord(index)}
                    className="flex items-baseline justify-center gap-1 leading-tight"
                  >
                    <span className={`font-display text-sm ${here ? 'text-ivory' : 'text-ivory-dim'}`}>
                      {chord.label}
                    </span>
                    <span className="text-[10px] text-muted">{v.tag}</span>
                  </button>
                );
              })}
            </div>
          );
        })}
      </div>

      {/* 지금 코드 — 오른쪽에 다음 코드 기호만 (노래방처럼) */}
      <div className="text-center">
        <div className="flex items-baseline justify-center gap-3">
          <span className="font-display text-3xl text-ivory">{current.chord.label}</span>
          {next && <span className="font-display text-xl text-muted">{next.chord.label}</span>}
        </div>
        <div className="mt-1 text-sm text-ivory-dim">
          {current.shape} · {current.noteNames.map(toGlyphs).join(' ')}
          {current.moved > 0 && <span className="text-muted"> · 앞 코드에서 {current.moved}성부</span>}
        </div>
      </div>

      <Keyboard highlights={highlights} onKeyPress={() => {}} />

      <div className="flex flex-wrap items-center justify-center gap-3">
        <button
          onClick={() => (playing ? stop() : playAll(0))}
          className="rounded-full border border-brass px-6 py-2.5 text-ivory hover:bg-surface"
        >
          {playing ? '■ 멈춤' : '▶ 전체 재생'}
        </button>
        <button
          onClick={() => playAll(cursor)}
          className="rounded-full border border-line px-5 py-2.5 text-sm text-ivory-dim hover:border-brass hover:text-ivory"
        >
          여기부터
        </button>
        <Seg
          options={TEMPOS.map((t) => t.id) as TempoId[]}
          labels={TEMPOS.map((t) => t.label)}
          value={tempo}
          onChange={(id) => {
            stop();
            setTempo(id);
          }}
        />
      </div>

      <button
        onClick={() => onPractice(tune)}
        className="self-center rounded-full bg-brass px-8 py-3 font-display text-xl text-felt-deep hover:opacity-90"
      >
        이 곡으로 연습
      </button>

      <p className="text-center text-xs text-muted">
        {layer === 'tones'
          ? '코드톤은 근음을 포함한 네 음(1 3 5 7)이다. 전위는 보이스리딩으로 정해지고, 맨 아래 음은 C3 위로 두어 탁해지지 않게 한다. 알터드의 ♭9·♭13은 구성음이 아니라 여기엔 없다. 연습 버튼은 rootless로 돌아간다.'
          : '폼과 옥타브는 보이스리딩으로 정해진다. 차트 표기는 손으로 쓴 그대로고, 알터드는 7♭9♭13으로, F6는 maj7로 친다.'}
      </p>
    </div>
  );
}

/** 곡의 코드 순서를 그대로 연습 item으로 (중복은 처음 한 번만) */
export function tuneItems(tune: Tune): { rootPc: number; quality: VoicedChord['chord']['quality']; form: 'A' | 'B' }[] {
  const seen = new Set<string>();
  const out: { rootPc: number; quality: VoicedChord['chord']['quality']; form: 'A' | 'B' }[] = [];
  for (const v of voiceTune(tune)) {
    const id = `${v.chord.rootPc}:${v.chord.quality}:${v.form}`;
    if (seen.has(id)) continue;
    seen.add(id);
    out.push({ rootPc: v.chord.rootPc, quality: v.chord.quality, form: v.form });
  }
  return out;
}
