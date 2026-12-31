// 매주 갱신이 돌아갈 조건 점검 (GenRank 호출 2번)
import { GenRank } from './lib/genrank.mjs';
const note = (t, o) => console.log(`::notice title=${t}::${JSON.stringify(o)}`), key = process.env.GENRANK_API_KEY;
if (!key) { console.log('::error title=GenRank 키::비밀값 GENRANK_API_KEY가 비어 있습니다'); process.exit(1); }
if (key !== key.trim()) note('GenRank 키', '앞뒤에 빈칸이나 줄바꿈이 있습니다');
const g = new GenRank(key.trim());
try {
  const runs = (await g.runs('regional', 4)).runs ?? []; note('측정 주', runs.map((r) => ({ ...r })).slice(0, 4));
  const r = (await g.results(['places-dining--seoul-gangnam'])).results ?? []; note('질문 답', { 받은질문: r.length, 답변: r[0]?.responses?.length, 남은한도: g.quota, 부른횟수: g.used });
} catch (e) { console.log(`::error title=GenRank 키::${e.message}`); process.exitCode = 1; }
const UA = { 'User-Agent': 'Mozilla/5.0 (compatible; amudena-build)' };
for (const [n, u] of [['상가정보', 'https://www.data.go.kr/data/15083033/fileData.do'], ['역사정보', 'https://data.kric.go.kr/rips/dataset/download.file?type=filedata&id=32&operation=1']]) {
  try { const x = await fetch(u, { headers: UA, signal: AbortSignal.timeout(40000) }), b = Buffer.from(await x.arrayBuffer()); note(n, { 상태: x.status, 크기: b.length, 파일번호: n === '상가정보' ? /publicDataDetailPk" value="/.test(b.toString()) : undefined, 이용조건: n === '상가정보' ? b.toString().replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').match(/이용허락범위.{0,60}/)?.[0] : undefined }); } catch (e) { note(n, e.message); }
}
