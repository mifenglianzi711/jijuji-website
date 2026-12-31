#!/usr/bin/env python3
"""预生成《集句集》朗诵音频（女声，微软神经网络语音 晓晓，按旧体诗读法处理节奏）。

每首诗合成一条完整音频（pNN.mp3），按旧体诗的读法做停顿与押韵处理：
  · 句内顿挫：七言按「四 / 三」顿（二二三节奏），五言按「二 / 三」顿，用逗号让语气自然提起而不落死
  · 句间停顿：上句收在逗号（悬着），下句收在句号（落定）；一联之间短停（340ms），两联之间长停（950ms）
  · 押韵收音：二、四句（韵脚句）放慢、压低，让韵字自然拖长收音；第四句收得最沉
  · 前端按 audio/timeline.json 里的句首时间高亮当前句

  aNN.mp3  第 NN 首的集句解析（整段，平缓女声）

用法：
  python3 scripts/generate_audio.py            # 生成缺的
  python3 scripts/generate_audio.py --force    # 全部重生成
  python3 scripts/generate_audio.py 1 2 3      # 只生成指定首
"""
import asyncio
import json
import os
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
POEMS = ROOT / 'src' / 'data' / 'poems.json'
OUT = ROOT / 'public' / 'audio'

VOICE = 'zh-CN-XiaoxiaoNeural'   # 晓晓：温暖女声

# 四句各自的读法：(语速, 音高, 句末标点, 后面留的停顿秒数)
# 一、三句用逗号收，语气悬着；二、四句是韵脚句，放慢压低，用句号落定
LINE_STYLE = [
    ('-16%', '-1Hz', '，', 0.34),   # 第一句：起
    ('-26%', '-3Hz', '。', 0.95),   # 第二句：韵脚，收第一联，长停
    ('-16%', '-1Hz', '，', 0.34),   # 第三句：转
    ('-28%', '-4Hz', '。', 0.45),   # 第四句：韵脚，全诗收束，收得最沉
]

ANALYSIS_RATE = '-8%'
ANALYSIS_PITCH = '-1Hz'
BITRATE = '40k'                  # 单声道 40kbps，够清楚又省流量
SAMPLE_RATE = 24000
CONCURRENCY = 5
LEAD_MS = 60                     # 每句开头留一点气口，避免贴脸起音


def recite_text(line: str, idx: int) -> str:
    """给诗句标上朗诵的顿挫与句末语气。"""
    n = len(line)
    if n >= 7:
        body = line[:4] + '，' + line[4:]      # 七言：四 / 三顿
    elif n == 5:
        body = line[:2] + '，' + line[2:]      # 五言：二 / 三顿
    elif n == 6:
        body = line[:2] + '，' + line[2:4] + '，' + line[4:]
    else:
        body = line
    return body + LINE_STYLE[idx][2]


def decode_pcm(raw_mp3: bytes) -> bytes:
    """mp3 → 24k 单声道 s16le PCM，并裁掉首尾静音。"""
    with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as f:
        f.write(raw_mp3)
        src = f.name
    try:
        res = subprocess.run(
            ['ffmpeg', '-loglevel', 'error', '-i', src,
             '-af', 'silenceremove=start_periods=1:start_threshold=-45dB,'
                    'areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse',
             '-ac', '1', '-ar', str(SAMPLE_RATE), '-f', 's16le', '-'],
            check=True, capture_output=True,
        )
        return res.stdout
    finally:
        try:
            os.remove(src)
        except OSError:
            pass


def silence(seconds: float) -> bytes:
    return b'\x00\x00' * int(SAMPLE_RATE * seconds)


def encode_mp3(pcm: bytes) -> bytes:
    """PCM → 响度归一后的单声道 mp3。"""
    with tempfile.NamedTemporaryFile(suffix='.wav', delete=False) as f:
        wav_path = f.name
    out_path = wav_path + '.out.mp3'
    try:
        with wave.open(wav_path, 'wb') as w:
            w.setnchannels(1)
            w.setsampwidth(2)
            w.setframerate(SAMPLE_RATE)
            w.writeframes(pcm)
        subprocess.run(
            ['ffmpeg', '-y', '-loglevel', 'error', '-i', wav_path,
             '-af', 'highpass=f=50,loudnorm=I=-18:TP=-1.5:LRA=11',
             '-ac', '1', '-ar', str(SAMPLE_RATE), '-b:a', BITRATE, out_path],
            check=True,
        )
        return Path(out_path).read_bytes()
    finally:
        for p in (wav_path, out_path):
            try:
                os.remove(p)
            except OSError:
                pass


async def synth_pcm(text: str, rate: str, pitch: str, sem: asyncio.Semaphore) -> bytes:
    last = None
    for attempt in range(4):
        async with sem:
            try:
                raw = b''
                comm = edge_tts.Communicate(text, VOICE, rate=rate, pitch=pitch)
                async for chunk in comm.stream():
                    if chunk['type'] == 'audio':
                        raw += chunk['data']
                if not raw:
                    raise RuntimeError('empty audio')
                return await asyncio.to_thread(decode_pcm, raw)
            except Exception as e:  # 网络偶发失败，退避重试
                last = e
                await asyncio.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f'语音合成失败: {text[:12]}… {last}')


async def build_poem(p: dict, sem: asyncio.Semaphore, out_dir: Path) -> dict:
    """合成一首诗：四句分别按朗诵处理，再拼成一条完整音频。"""
    pcm = silence(LEAD_MS / 1000)
    starts: list[float] = []
    for i, line in enumerate(p['lines']):
        rate, pitch, _, gap = LINE_STYLE[i]
        starts.append(len(pcm) / 2 / SAMPLE_RATE)
        chunk = await synth_pcm(recite_text(line, i), rate, pitch, sem)
        pcm += chunk + silence(gap)
        if i < len(p['lines']) - 1:
            pcm += silence(LEAD_MS / 1000)
    data = await asyncio.to_thread(encode_mp3, pcm)
    write_atomic(out_dir / f"p{p['num']:02d}.mp3", data)
    return {'lines': [round(t, 3) for t in starts],
            'duration': round(len(pcm) / 2 / SAMPLE_RATE, 3)}


async def build_analysis(p: dict, sem: asyncio.Semaphore, out_dir: Path) -> None:
    chunk = await synth_pcm(p['analysis'], ANALYSIS_RATE, ANALYSIS_PITCH, sem)
    data = await asyncio.to_thread(encode_mp3, silence(0.05) + chunk)
    write_atomic(out_dir / f"a{p['num']:02d}.mp3", data)


def write_atomic(path: Path, data: bytes) -> None:
    tmp = path.with_suffix('.tmp')
    tmp.write_bytes(data)
    tmp.replace(path)


async def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    force = '--force' in sys.argv
    nums = {int(a) for a in args} if args else None

    poems = json.loads(POEMS.read_text(encoding='utf-8'))
    OUT.mkdir(parents=True, exist_ok=True)

    # 清掉旧版逐句音频（已改为整首一条）
    for old in OUT.glob('p??-?.mp3'):
        old.unlink()

    sem = asyncio.Semaphore(CONCURRENCY)
    timeline_path = OUT / 'timeline.json'
    timeline: dict = {}
    if timeline_path.exists() and not force:
        try:
            timeline = json.loads(timeline_path.read_text(encoding='utf-8'))
        except Exception:
            timeline = {}

    selected = [p for p in poems if not nums or p['num'] in nums]
    todo_poem = [p for p in selected
                 if force or not (OUT / f"p{p['num']:02d}.mp3").exists()
                 or str(p['num']) not in timeline]
    todo_ana = [p for p in selected
                if force or not (OUT / f"a{p['num']:02d}.mp3").exists()]
    total = len(todo_poem) + len(todo_ana)
    print(f'共 {len(selected)} 首，待生成：诗 {len(todo_poem)} 条 + 解析 {len(todo_ana)} 条')
    done = 0
    lock = asyncio.Lock()

    async def tick(label: str):
        nonlocal done
        async with lock:
            done += 1
            if done % 10 == 0 or done == total:
                print(f'  进度 {done}/{total}  {label}')

    async def run_poem(p: dict):
        key = str(p['num'])
        if p in todo_poem:
            timeline[key] = await build_poem(p, sem, OUT)
            await tick(f"诗 p{p['num']:02d}")
        if p in todo_ana:
            await build_analysis(p, sem, OUT)
            await tick(f"解析 a{p['num']:02d}")

    # 分批并发，每批之间写一次 timeline，中途断了也不白跑
    batch = CONCURRENCY * 2
    for start in range(0, len(selected), batch):
        await asyncio.gather(*(run_poem(p) for p in selected[start:start + batch]))
        write_atomic(timeline_path, json.dumps(timeline, ensure_ascii=False,
                                                separators=(',', ':')).encode('utf-8'))
    print('完成')


if __name__ == '__main__':
    asyncio.run(main())
