// 고르는 중인 색과 글씨체. 주소에 ?look=1 처럼 붙이면 그 안으로 보인다. 정해지면 style.css 기본값으로 옮기고 이 파일은 지운다.
const LOOK = {
  1: [{ bg: '#f2c14a', fg: '#2b1708', chip: '#dfa72c', line: '#8a5a14', go: '#b92a18', gofg: '#ffffff', ink: '#b92a18', disp: "'Yeon Sung'", head: "'Yeon Sung'", ws: '0em' }, { top: '#fff8ea', skirt: '#8a4b26', susan: '#2f8060', rim: '#25694e', knob: '#fff8ea', shade: 'rgba(0,0,0,.26)' }],
  2: [{ bg: '#0e5a45', fg: '#fff8e6', chip: '#2a7560', line: '#86bba9', go: '#ffd21f', gofg: '#141414', ink: '#0e5a45', disp: "'Do Hyeon'", head: "'Do Hyeon'", ws: '-.05em' }, { skirt: '#d8371f', shade: 'rgba(0,0,0,.28)' }],
  3: [{ bg: '#d3341c', fg: '#ffffff', chip: '#ad2612', line: '#ffb3a3', go: '#ffd21f', gofg: '#141414', ink: '#c42d17', disp: 'Jua', head: 'Jua' }, { skirt: '#1d6a4b', stick: '#1d6a4b', shade: 'rgba(0,0,0,.24)' }],
};
export function look(table) {
  let k = new URLSearchParams(location.search).get('look'); try { k ? sessionStorage.setItem('look', k) : (k = sessionStorage.getItem('look')); } catch { /* 저장이 막힌 브라우저 */ }
  const l = LOOK[k]; if (!l) return; for (const [a, b] of Object.entries(l[0])) document.documentElement.style.setProperty('--' + a, b); table.dress(l[1]); document.documentElement.dataset.look = k; document.querySelector('meta[name=theme-color]').content = l[0].bg;
}
