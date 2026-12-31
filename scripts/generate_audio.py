#!/usr/bin/env python3
"""预生成《集句集》朗诵音频（女声，微软神经网络语音 晓晓）。

产物放在 public/audio/：
  pNN-1.mp3 … pNN-4.mp3   第 NN 首的四句诗（逐句分开，前端按句高亮）
  aNN.mp3                 第 NN 首的集句解析（整段）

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
from pathlib import Path

import edge_tts

ROOT = Path(__file__).resolve().parent.parent
POEMS = ROOT / 'src' / 'data' / 'poems.json'
OUT = ROOT / 'public' / 'audio'

VOICE = 'zh-CN-XiaoxiaoNeural'   # 晓晓：温暖女声，适合朗诵
POEM_RATE = '-12%'               # 诗句慢一点，留出气息
POEM_PITCH = '-2Hz'              # 略低一点，更沉静
ANALYSIS_RATE = '-4%'
ANALYSIS_PITCH = '+0Hz'
BITRATE = '32k'                  # 单声道 32kbps，够清楚又省流量
SAMPLE_RATE = '24000'
CONCURRENCY = 5


def transcode(raw: bytes) -> bytes:
    """把 edge-tts 的 48kbps 原始 mp3 压成更小的单声道 mp3。"""
    with tempfile.NamedTemporaryFile(suffix='.mp3', delete=False) as fin:
        fin.write(raw)
        src = fin.name
    dst = src + '.out.mp3'
    try:
        subprocess.run(
            ['ffmpeg', '-y', '-loglevel', 'error', '-i', src,
             '-ac', '1', '-ar', SAMPLE_RATE, '-b:a', BITRATE, dst],
            check=True,
        )
        return Path(dst).read_bytes()
    finally:
        for p in (src, dst):
            try:
                os.remove(p)
            except OSError:
                pass


async def synth(text: str, rate: str, pitch: str, sem: asyncio.Semaphore) -> bytes:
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
                return await asyncio.to_thread(transcode, raw)
            except Exception as e:  # 网络偶发失败，退避重试
                last = e
                await asyncio.sleep(1.5 * (attempt + 1))
    raise RuntimeError(f'语音合成失败: {text[:12]}… {last}')


async def main() -> None:
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    force = '--force' in sys.argv
    nums = {int(a) for a in args} if args else None

    poems = json.loads(POEMS.read_text(encoding='utf-8'))
    OUT.mkdir(parents=True, exist_ok=True)
    sem = asyncio.Semaphore(CONCURRENCY)
    jobs = []  # (path, text, rate, pitch)

    for p in poems:
        n = p['num']
        if nums and n not in nums:
            continue
        for i, line in enumerate(p['lines']):
            jobs.append((OUT / f'p{n:02d}-{i + 1}.mp3', line, POEM_RATE, POEM_PITCH))
        jobs.append((OUT / f'a{n:02d}.mp3', p['analysis'], ANALYSIS_RATE, ANALYSIS_PITCH))

    todo = [j for j in jobs if force or not j[0].exists() or j[0].stat().st_size == 0]
    print(f'共 {len(jobs)} 个音频，待生成 {len(todo)} 个')
    done = 0
    lock = asyncio.Lock()

    async def run(job):
        nonlocal done
        path, text, rate, pitch = job
        data = await synth(text, rate, pitch, sem)
        tmp = path.with_suffix('.tmp')
        tmp.write_bytes(data)
        tmp.replace(path)
        async with lock:
            done += 1
            if done % 20 == 0 or done == len(todo):
                print(f'  进度 {done}/{len(todo)}')

    # 分批并发
    for start in range(0, len(todo), CONCURRENCY * 2):
        await asyncio.gather(*(run(j) for j in todo[start:start + CONCURRENCY * 2]))
    print('完成')


if __name__ == '__main__':
    asyncio.run(main())
