/*
 * 제출 전 확인용 콘솔 코드 (index.html에는 넣지 않는다)
 * 사용법: 배포된 웹앱(또는 index.html)을 연 뒤 F12 → Console에 이 파일 전체를 붙여 넣고 Enter.
 * 결과는 표(console.table)로 나온다. T-06은 창 폭에 따라 달라지므로
 * 개발자도구 기기 모드를 390px로 맞춘 뒤 새로고침하고 다시 실행해야 의미가 있다.
 * T-07(본문과 출처 대조)은 사람이 직접 하며, 이 코드는 대조할 목록만 보여 준다.
 * 실행이 끝나면 선택한 시, 가중치, 직접 입력 상태를 처음대로 되돌린다.
 */
(() => {
  const R = [];
  const add = (T, 검사, pass, 내용 = '') => R.push({ 테스트: T, 검사, 결과: pass ? 'OK' : 'FAIL', 내용 });
  const start = { sel: selId, w: W, custom };
  const txt = id => document.getElementById(id).textContent.trim();

  // ---- T-01 시 목록에서 16편을 차례로 누르면 본문과 감정 결과가 바뀐다
  const btns = [...document.querySelectorAll('#shelf button')];
  add('T-01', '시 목록 버튼이 16개', btns.length === 16, btns.length + '개');
  const seen = [];
  let changed = 0, prev = null;
  btns.forEach(b => {
    b.click();
    const snap = { title: txt('ptitle'), body: txt('ptext'), bars: document.getElementById('bars').innerHTML };
    seen.push(snap);
    if (prev && snap.title !== prev.title && snap.body !== prev.body && snap.bars !== prev.bars) changed++;
    prev = snap;
  });
  add('T-01', '누를 때마다 제목·본문·감정 결과가 모두 바뀜', changed === 15, '바뀐 횟수 ' + changed + '/15');
  add('T-01', '16편의 제목이 모두 다름', new Set(seen.map(s => s.title)).size === 16, '');
  add('T-01', '화면 제목이 누른 시의 제목과 같음', btns.every((b, i) => seen[i].title === POEMS.find(p => p.id === b.dataset.id).title), '');

  // ---- T-02 한 시의 감정 비율을 더하면 100% (±1)
  const rows = [];
  [0, 0.4, 1].forEach(w => POEMS.forEach(p => {
    const a = analyze(p, w);
    rows.push({ w, id: p.id, 합: pctList(a.vec).reduce((x, y) => x + y, 0), vec합: +a.vec.reduce((x, y) => x + y, 0).toFixed(6), 지배: a.dominant });
  }));
  add('T-02', '16편 × w(0, 0.4, 1) 비율 합이 100±1', rows.every(r => Math.abs(r.합 - 100) <= 1), '검사 ' + rows.length + '건, 이탈 ' + rows.filter(r => Math.abs(r.합 - 100) > 1).length + '건');
  add('T-02', 'vec 합이 1', rows.every(r => Math.abs(r.vec합 - 1) < 1e-6), '');
  add('T-02', '화면에 표시된 %의 합이 100±1 (16편)', btns.every(b => {
    b.click();
    const s = [...document.querySelectorAll('#bars .v')].reduce((t, e) => t + parseInt(e.textContent), 0);
    return Math.abs(s - 100) <= 1;
  }), '');

  // ---- T-03 감지 시어가 없는 문장을 직접 입력하면 안내 문구가 나오고 화면이 깨지지 않는다
  let err3 = '';
  try {
    document.getElementById('mtitle').value = '';
    document.getElementById('mtext').value = 'abc xyz 123';
    document.getElementById('mine').requestSubmit();
  } catch (e) { err3 = e.message; }
  const m3 = document.getElementById('mineMsg');
  add('T-03', '안내 문구가 보임', !m3.hidden && m3.textContent.includes('감지된 시어 없음'), m3.textContent.slice(0, 40));
  add('T-03', '예외 없이 화면이 그려짐(감정 막대 영역에 안내, 추천 영역에 안내)',
    !err3 && document.getElementById('bars').textContent.includes('일치하는 시어가 없어') && document.getElementById('recs').textContent.includes('감지된 시어가 없어'), err3);
  add('T-03', '주요 영역이 비어 있지 않음', ['ptitle', 'dominant', 'interp', 'lines', 'radar', 'flow', 'sankey', 'map', 'heat'].every(id => document.getElementById(id).innerHTML.length > 0), '');

  // ---- T-04 빈 입력으로 분석을 누르면 분석하지 않고 입력을 요청한다
  document.getElementById('mtext').value = '   \n  ';
  const customBefore = custom, selBefore = selId;
  document.getElementById('mine').requestSubmit();
  add('T-04', '입력 요청 문구가 보임', !m3.hidden && m3.textContent.includes('입력해 주세요'), m3.textContent.slice(0, 40));
  add('T-04', '분석을 하지 않음(선택한 시와 입력한 시가 그대로)', custom === customBefore && selId === selBefore, '');

  // ---- T-05 추천된 시를 누르면 그 시로 이동하고 추천 목록이 다시 계산된다
  custom = null; select(POEMS[0].id);
  let ok5 = 0, bad5 = [];
  POEMS.forEach(p => {
    select(p.id);
    const before = [...document.querySelectorAll('#recs .rec')].map(b => b.dataset.id);
    if (before.length !== 3 || before.includes(p.id)) { bad5.push(p.id + ':개수/자기포함'); return; }
    document.querySelector('#recs .rec').click();
    const now = [...document.querySelectorAll('#recs .rec')].map(b => b.dataset.id);
    if (selId === before[0] && now.length === 3 && !now.includes(before[0]) && txt('ptitle') === POEMS.find(q => q.id === before[0]).title) ok5++;
    else bad5.push(p.id);
  });
  add('T-05', '16편 모두: 추천 3편(자기 제외) → 1위를 누르면 그 시로 이동하고 추천이 다시 계산됨', ok5 === 16, ok5 + '/16 ' + bad5.join(','));
  add('T-05', '추천이 유사도 내림차순, 0~100%', POEMS.every(p => { const r = getRecs(p); return r[0].s >= r[1].s && r[1].s >= r[2].s && r[2].s >= 0 && r[0].s <= 1.0000001; }), '');

  // ---- T-06 휴대폰(390px) 가로로 밀리지 않고 모든 메뉴를 쓸 수 있다
  const de = document.documentElement;
  add('T-06', '창 폭 ' + innerWidth + 'px: 문서가 가로로 밀리지 않음', de.scrollWidth <= de.clientWidth, 'scrollWidth ' + de.scrollWidth + ' / clientWidth ' + de.clientWidth);
  add('T-06', '모든 기능 영역이 있음(목록·가중치·입력·본문·행별·프로필·흐름·다이어그램·이미지·추천·지도·히트맵)',
    ['shelf', 'w', 'mine', 'ptext', 'lines', 'radar', 'flow', 'sankey', 'imgSec', 'recs', 'map', 'heat'].every(id => document.getElementById(id)), '');
  const main = document.getElementById('main'), shelf = document.getElementById('shelf');
  add('T-06', innerWidth <= 820 ? '820px 이하: 시 목록 → 본문 → 가중치 → 입력 순서' : '820px 초과: 이 순서 검사는 건너뜀(좁은 창에서 다시 실행)',
    innerWidth > 820 || (shelf.getBoundingClientRect().top < main.getBoundingClientRect().top && main.getBoundingClientRect().top < document.querySelector('.ctrl').getBoundingClientRect().top && document.querySelector('.ctrl').getBoundingClientRect().top < document.getElementById('mine').getBoundingClientRect().top), '');
  if (innerWidth <= 820) add('T-06', '시 제목·감정 비율의 문서 위쪽 거리(px)', true, '제목 ' + Math.round(document.getElementById('ptitle').getBoundingClientRect().top + scrollY) + ', 비율 ' + Math.round(document.getElementById('bars').getBoundingClientRect().top + scrollY));

  // ---- 데이터 규칙(CLAUDE.md 2장)
  add('데이터', '감정 범주 6~10개, 색 중복 없음', EMOS.length >= 6 && EMOS.length <= 10 && new Set(EMOS.map(e => e.color)).size === EMOS.length, EMOS.length + '개');
  add('데이터', '범주마다 시어 10개 이상', EMOS.every(e => LEX[e.k].length >= 10), EMOS.map(e => e.name + ' ' + LEX[e.k].length).join(', '));
  add('데이터', '같은 시어가 두 범주에 없음', KW.length === KWMAP.size, '');
  add('데이터', '시 16편, id 중복 없음', POEMS.length === 16 && new Set(POEMS.map(p => p.id)).size === 16, POEMS.length + '편');
  const need = p => p.title && p.poet && typeof p.year === 'string' && typeof p.poetDeath === 'number' && p.source && p.text && p.theme && p.interp;
  add('데이터', '필수 필드(title, poet, year, poetDeath, source, text, theme, interp)', POEMS.every(need), POEMS.filter(p => !need(p)).map(p => p.id).join(','));
  add('데이터', 'poetDeath ≤ 1962', POEMS.every(p => p.poetDeath <= 1962), '');
  add('데이터', 'interp 3문장 이상', POEMS.every(p => (p.interp.match(/[.!?。](\s|$)/g) || []).length >= 3), POEMS.filter(p => (p.interp.match(/[.!?。](\s|$)/g) || []).length < 3).map(p => p.id).join(','));
  add('데이터', 'profile 키가 EMOS에 있고 값이 0~1', POEMS.every(p => Object.keys(p.profile || {}).every(k => EMOS.some(e => e.k === k) && p.profile[k] >= 0 && p.profile[k] <= 1)), '');
  add('데이터', '"[작성필요]", "[초안-검토필요]" 표시가 남지 않음', !POEMS.some(p => /\[작성필요\]|\[초안-검토필요\]/.test(JSON.stringify(p))), '');
  add('데이터', '시어 정규식이 긴 것부터 정렬됨', KW.every((o, i) => i === 0 || KW[i - 1].w.length >= o.w.length), '');
  add('데이터', '분석 행에 빈 줄이 없음', POEMS.every(p => p.lex.lines.every(l => l.t.length > 0)), '');

  // 상태 되돌리기
  W = start.w; custom = start.custom;
  document.getElementById('mtext').value = ''; document.getElementById('mineMsg').hidden = true;
  select(start.sel);

  console.table(R);
  console.log('%c' + (R.every(r => r.결과 === 'OK') ? '전부 통과' : 'FAIL 항목을 확인하세요'), 'font-weight:bold');
  // ---- T-07은 사람이 직접: 아래 목록에서 시 하나를 골라 출처와 글자·행 구분을 대조한다
  console.log('T-07 대조용 목록(제목, 행 수, 출처)');
  console.table(POEMS.map(p => ({ 제목: p.title, 시인: p.poet, 행수: p.lex.lines.length, 출처: p.source })));
  return R;
})();
