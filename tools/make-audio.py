"""Record every clip in tools/tts-list.json with Microsoft Sonia (en-GB-SoniaNeural, -7%). Keeps clips whose text is unchanged."""
import asyncio, json, os, hashlib, edge_tts
VOICE, RATE = 'en-GB-SoniaNeural', '-7%'
L = json.load(open('tools/tts-list.json', encoding='utf8'))
MAN = 'audio/manifest.json'
old = json.load(open(MAN)) if os.path.exists(MAN) else {}
new = {}
async def one(it, sem):
    h = hashlib.md5((VOICE + RATE + it['text']).encode()).hexdigest()[:10]
    new[it['file']] = h
    if old.get(it['file']) == h and os.path.exists(it['file']) and os.path.getsize(it['file']) > 1500: return
    os.makedirs(os.path.dirname(it['file']), exist_ok=True)
    async with sem:
        for k in range(4):
            try:
                await edge_tts.Communicate(it['text'], VOICE, rate=RATE).save(it['file'])
                if os.path.getsize(it['file']) > max(1500, 60 * len(it['text'])): print('made', it['file']); return
            except Exception as e: print('retry', it['file'], repr(e))
            await asyncio.sleep(2)
        raise SystemExit('FAILED ' + it['file'])
async def main():
    sem = asyncio.Semaphore(6)
    await asyncio.gather(*[one(it, sem) for it in L])
asyncio.run(main())
json.dump(new, open(MAN, 'w'), indent=1)
