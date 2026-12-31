// AI 답변 글에서 한 가게를 말한 부분만 골라내는 순수 함수
export function clean(text) {
  return String(text ?? '').replace(/https?:\/\/[^\s)]+/g, '').replace(/\[([^\]]+)\]\([^)]*\)?/g, '$1').replace(/\[(\d+(, ?\d+)*)\]/g, '').replace(/[*_`#>|]+/g, ' ').replace(/^\s*(?:[-•·]|\d+[.)])\s*/gm, '').replace(/[ \t]+/g, ' ').trim();
}
export const sentences = (t) => clean(t).split(/\n+|(?<=[.!?。])\s+/u).map((s) => s.trim()).filter((s) => s.length > 1);
const forms = (n) => { const f = [n, n.replace(/\s*\([^)]*\)/g, '').trim()]; const m = f[1].match(/^(.{3,}?)\s+\S*(점|역)$/); if (m) f.push(m[1]); return [...new Set(f)].filter((x) => x.length >= 2); };
const at = (s, n) => { for (const f of forms(n)) { const i = s.indexOf(f); if (i >= 0) return i; } return -1; };

// 이름이 나온 문장부터 다른 가게 이름이 나오기 전까지. 한 문장에 여러 가게가 있으면 이 이름과 다음 이름 사이만 쓴다.
export function aboutPlace(list, name, names, max = 5) {
  const others = names.filter((n) => n !== name && !forms(n).some((f) => forms(name).includes(f))), out = [];
  for (let i = 0; i < list.length; i++) {
    const p = at(list[i], name); if (p < 0) continue;
    const next = others.map((n) => at(list[i], n)).filter((x) => x > p).sort((a, b) => a - b)[0];
    out.push(list[i].slice(p, next)); if (next !== undefined) continue;
    for (let k = i + 1; k < list.length && k <= i + max; k++) { if (others.some((n) => at(list[k], n) >= 0) || /추천 (이유|순서|기준)|비교|정리하면|다른 |기타 |하나만|방문 전|원하시|알려 ?주시/.test(list[k])) break; out.push(list[k]); }
  }
  return out;
}
export const isPlace = (n) => n.length <= 28 && !/^(네이버|카카오|구글|다이닝코드|캐치테이블|망고플레이트|블루리본|미쉐린|미슐랭|인스타|유튜브|트립어드바이저|식신|테이블링|배달의민족|쿠팡|요기요|스타벅스|투썸|이디야)|(예약|시장|골목|거리|타운|백화점|아울렛|플레이스|지도)$/.test(n.trim());
