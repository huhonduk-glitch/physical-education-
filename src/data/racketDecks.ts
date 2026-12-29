import type { BodyDeck } from './bodyDecks'
import { PRINCIPLES as P, rowSteps, step } from './principles'

/** 배드민턴 · 탁구 속 과학 원리 (2026-12-29) */
const COHEN = 'Cohen 외 2015, New J Phys'
const RAMA = 'Ramasamy 외 2024, Sports Biomech'
const LYU = 'Lyu 외 2025, PMC12395179'
const KIDO = 'Kidokoro 외 2025, Sports Biomech'
const STANDARDS = ['[12스과02-01]', '[12스과02-02]', '[12스과02-03]']
const AIR_SOURCE = { label: 'NASA Glenn Research Center. Lift of a Baseball · Soccer Ball', edition: '웹', url: 'https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-of-a-baseball/' }

const B_THREE = [
  ['셔틀콕', '공기에 크게 막히고 스스로 돌아선다'],
  ['팔과 라켓', '몸통에서 라켓 머리로 잇는다'],
  ['발', '멈춰도 바로 다시 움직인다'],
] as const
const SMASH = [
  ['몸통 돌림', '큰 부분이 먼저 돈다'],
  ['어깨 내회전', '위팔이 안쪽으로 돌며 이어받는다'],
  ['라켓 머리', '가장 끝이 가장 빨라진다'],
] as const
const HIT = [
  ['몸보다 앞에서', '몸 뒤에서 맞으면 힘이 끊긴다'],
  ['라켓 가운데로', '빗맞으면 힘이 덜 전해진다'],
  ['팔꿈치는 조금 남기기', '억지로 쭉 뻗지 않는다'],
] as const
const B_TRY = [
  ['높이 띄우기와 낮게 치기', '떨어질 때까지의 시간 재기'],
  ['세게와 약하게', '떨어진 거리 비교하기'],
  ['기록하고 까닭 쓰기', '어떤 원리 때문인지 한 문장'],
] as const

export const BADMINTON_SMASH: BodyDeck = {
  id: 'badminton-smash',
  field: '운동역학',
  sport: 'badminton',
  name: '배드민턴 스매시',
  summary: '공기 저항 · 운동 사슬',
  cover: { kind: 'slow', v: 50, air: true, marks: [5, 10], text: '빠를 때 가장 많이 줄어든다' },
  standards: STANDARDS,
  links: [{ label: '자세 분석으로 내 스매시 보기', url: '#/tools/pose' }],
  scenes: [
    {
      title: '스매시 속 세 원리',
      steps: rowSteps(B_THREE, ['셔틀콕', '팔과 라켓', '발'], ['공기', '운동 사슬', '균형']),
      notes: [
        '질문: 배드민턴 스매시는 자동차보다 빠른데 왜 받을 수 있을까요?',
        'Ramasamy 등(2024)이 잰 말레이시아 남자 선수 19명의 스매시는 평균 97 m/s였어요. 한 시간에 약 350 km를 가는 빠르기예요. 하지만 이것은 맞은 직후의 속도이고, 상대에게 갈 때는 훨씬 느려져 있어요.',
        '셔틀콕 → 팔과 라켓 → 발 순서로 하나씩 봐요.',
      ],
      ref: RAMA,
    },
    ...P.drag.scenes,
    {
      title: '스스로 돌아서는 콕',
      steps: [
        step('맞는 순간', '콕이 뒤에 있다', { kind: 'shuttle', on: 'hit', text: '깃털이 앞으로 간다' }),
        step('돌아선다', '공기가 돌린다', { kind: 'shuttle', on: 'turn', text: '저항은 깃털에 크게 걸린다' }),
        step('바로 날아간다', '콕이 앞', { kind: 'shuttle', on: 'fly', text: '무거운 콕이 앞장선다' }),
      ],
      notes: [
        '상대가 보낸 셔틀콕은 콕을 앞으로 하고 와요. 라켓이 콕을 때리면 방향이 바뀌면서 깃털이 앞에 놓여요.',
        '왜: 무게중심은 무거운 콕 가까이에 있고, 공기 저항은 넓은 깃털 쪽에 크게 걸려요. 그래서 저항이 깃털을 뒤로 밀어 돌려놓아요. 화살의 깃과 같은 원리예요.',
        '그래서 셔틀콕은 언제나 콕부터 와요. 어느 쪽으로 쳐도 같은 자리를 맞힐 수 있어요.',
        '깃털이 부러진 셔틀콕은 저항이 고르지 않아 흔들려요. 수업 전에 깃털을 확인해요. 그림의 크기는 보기 쉽게 키웠어요.',
      ],
      ref: COHEN,
    },
    {
      title: '몸통에서 라켓으로',
      flow: true,
      steps: rowSteps(SMASH, ['몸통 돌림', '어깨 내회전', '라켓 머리'], ['큰 것부터', '이어받는다', '끝이 가장 빠르다']),
      notes: [
        '발로 땅을 밀고 몸통이 돌면, 어깨 내회전(위팔이 안쪽으로 도는 움직임)이 이어받고, 마지막에 라켓 머리가 가장 빨라져요. 운동 사슬이에요.',
        '왜: 라켓은 팔을 길게 만든 것과 같아요. 같은 빠르기로 돌아도 돌림의 중심에서 먼 곳이 더 빨리 움직여요.',
        '흔한 실수: 몸이 정면을 본 채 팔로만 치기, 처음부터 라켓을 꽉 쥐기. 힘을 빼고 있다가 맞는 순간에 쥐어요.',
      ],
      ref: 'OpenStax 물리 6.1',
    },
    {
      title: '팔은 쭉 뻗어야 할까',
      steps: [
        step('빠른 선수는', '셋이 달랐다', { kind: 'calc', rows: [['어깨 내회전', '더 크다'], ['위팔 높이', '덜 든다'], ['팔꿈치 신전', '덜 편다']], ans: '끝까지 펴지 않는다', study: 'Ramasamy 외 2024 · 남자 선수 19명' }),
        ...rowSteps(HIT, ['몸보다 앞', '라켓 가운데', '여유 남기기'], ['미리 돌아선다', '정확히 맞힌다', '팔꿈치 여유']),
      ],
      notes: [
        'Ramasamy 등(2024)은 남자 선수 19명의 점프 스매시를 쟀어요. 스매시가 빠른 선수일수록 맞는 순간 어깨가 더 안쪽으로 돌아 있었고, 위팔을 덜 들었고, 팔꿈치 신전이 덜 되어 있었어요.',
        '팔을 끝까지 뻗으면 더 높이 칠 수 있지만, 위팔이 도는 빠르기를 라켓에 전하기 어려워져요. 높이와 빠르기는 서로 주고받는 사이예요. 뛰어난 남자 선수의 결과라 우리 반에 그대로 맞지는 않을 수 있어요.',
        '같은 선수의 빠른 스매시와 느린 스매시를 견주면 라켓 가운데에 맞히는 정확함과 타이밍이 달랐다는 분석도 있어요. 아직 심사 전에 공개된 글이라 참고로만 봐요.',
        '흔한 실수: 더 세게 치려고 어깨에 힘을 주다가 빗맞히기. 먼저 가운데에 맞히고, 그다음 빠르게 해요.',
      ],
      ref: `${RAMA} · Ramasamy 외 2024 (심사 전 공개)`,
    },
    ...P.balance.scenes,
    P.impulse.scenes[1],
    {
      title: '직접 해 보기',
      steps: rowSteps(B_TRY, ['시간 재기', '거리 재기', '까닭 쓰기'], ['높이에 따라', '세기에 따라', '원리와 잇기']),
      notes: [
        '활동지: ① 높이 띄우기와 낮게 치기를 다섯 번씩 하고 떨어질 때까지의 시간을 재요. ② 같은 자리에서 세게와 약하게를 다섯 번씩 치고 떨어진 거리를 재요. ③ 두 배로 세게 쳤는데 거리가 두 배가 되지 않은 까닭을 써요.',
        '폰 자세 분석으로 스매시를 옆에서 찍어 몸통이 먼저 도는지 봐요. 번호로만 적고 순위를 매기지 않아요.',
        '안전: 라켓이 닿지 않게 앞뒤 좌우로 두 걸음씩 떨어지고, 같은 방향으로 쳐요. 어깨가 아프면 바로 쉬어요.',
      ],
      ref: 'PE LOG 활동 예시',
    },
  ],
  asks: [
    ...P.drag.asks,
    { q: '셔틀콕이 콕부터 날아가는 까닭은?', options: ['콕이 더 가벼워서', '깃털에 저항이 크게 걸려서', '라켓이 돌려 줘서'], answer: 1, why: '깃털이 뒤로 밀리고 콕이 앞에 온다', ref: COHEN },
    { q: '연구에서 스매시가 빠른 선수의 팔은?', options: ['팔꿈치를 끝까지 폈다', '팔꿈치를 조금 덜 폈다', '팔을 전혀 쓰지 않았다'], answer: 1, why: '어깨 내회전은 더 크고 팔꿈치는 덜 폈다', ref: RAMA },
    ...P.balance.asks,
    ...P.impulse.asks,
  ],
  sources: [
    { label: 'Cohen C 외. The physics of badminton', edition: '2015', url: 'https://doi.org/10.1088/1367-2630/17/6/063001' },
    { label: 'Ramasamy Y 외. Determinants of shuttlecock speed in the forehand jump smash (초록)', edition: '2024', url: 'https://doi.org/10.1080/14763141.2021.1877336' },
    { label: 'Ramasamy Y 외. Intra-individual variation in the jump smash (초록, 심사 전 공개)', edition: '2024', url: 'https://doi.org/10.20944/preprints202412.0305.v1' },
    { label: 'OpenStax, College Physics 2e — 5.2 · 6.1 · 8.2 · 9.3', edition: '2판', url: 'https://openstax.org/books/college-physics-2e/pages/5-2-drag-forces' },
  ],
}

/** ITTF 2.3.1: 공 지름 40 mm */
const ROUND = Math.PI * 0.04
const T_THREE = [
  ['날아갈 때', '공기가 공을 아래로 누른다'],
  ['탁구대에서', '마찰이 튀는 길을 바꾼다'],
  ['라켓에서', '받은 회전만큼 각도를 바꾼다'],
] as const
const ANGLE = [
  ['톱스핀이 오면', '라켓을 앞으로 덮는다'],
  ['백스핀이 오면', '라켓을 열거나 위로 쓸어 올린다'],
  ['회전이 없으면', '라켓을 거의 세운다'],
] as const
const BODY = [
  ['골반과 몸통 돌림', '팔보다 먼저 돈다'],
  ['위팔', '어깨에서 이어받는다'],
  ['라켓', '공의 뒤쪽 위를 쓸어 올린다'],
] as const
const T_TRY = [
  ['세 가지 회전 넣기', '톱스핀 / 백스핀 / 회전 없음'],
  ['라켓 세워 받기', '튀는 쪽을 화살표로 적기'],
  ['각도 바꿔 받기', '까닭을 한 문장으로 쓰기'],
] as const

export const TABLE_TENNIS_DRIVE: BodyDeck = {
  id: 'table-tennis-drive',
  field: '운동역학',
  sport: 'tabletennis',
  name: '탁구 드라이브',
  summary: '회전 · 마찰 · 라켓 각도',
  cover: { kind: 'spin', dir: 'top', on: 'racket', text: '톱스핀을 세운 라켓으로 받으면' },
  standards: STANDARDS,
  links: [{ label: '자세 분석으로 내 드라이브 보기', url: '#/tools/pose' }],
  scenes: [
    {
      title: '회전이 세 번 바꾼다',
      steps: rowSteps(T_THREE, ['공기', '탁구대', '라켓'], ['날아갈 때', '튈 때', '받을 때']),
      notes: [
        '질문: 드라이브를 받으면 왜 공이 위로 튀어 나갈까요? 상대가 친 공의 어떤 점이 달랐을까요?',
        '탁구공은 지름 40 mm, 무게 2.7 g으로 아주 가벼워요. 그래서 공기와 마찰의 힘에 길이 크게 바뀌어요.',
        '드라이브는 공에 톱스핀을 많이 걸어 치는 기술이에요. 공기 → 탁구대 → 라켓 순서로 봐요.',
      ],
      ref: 'ITTF 규칙 2.3.1 · 2.3.2',
    },
    P.air.scenes[0],
    P.spin.scenes[0],
    {
      title: '라켓에서 튀는 쪽',
      steps: [
        step('톱스핀', '위로 튄다', { kind: 'spin', dir: 'top', on: 'racket', text: '세운 라켓으로 받으면' }),
        step('백스핀', '아래로 튄다', { kind: 'spin', dir: 'back', on: 'racket', text: '네트에 걸리기 쉽다' }),
        ...rowSteps(ANGLE, ['덮기', '열기', '세우기'], ['톱스핀에는', '백스핀에는', '무회전에는']),
      ],
      notes: [
        '오는 공의 앞면이 라켓에 닿아요. 톱스핀이면 앞면이 아래로 도니까 마찰이 공을 위로 밀고, 백스핀이면 앞면이 위로 도니까 공을 아래로 밀어요.',
        '쓰는 법: 톱스핀이 오면 라켓을 앞으로 덮어 위로 튀는 만큼을 빼 줘요. 백스핀이 오면 라켓을 열거나 위로 쓸어 올려요.',
        '흔한 실수: 오는 회전을 보지 않고 늘 같은 각도로 받기. 상대 라켓이 위로 움직였는지 아래로 움직였는지를 먼저 봐요.',
        '그림의 튀는 길은 방향만 보여 주는 것이에요. 고무의 마찰과 회전의 빠르기에 따라 달라져요.',
      ],
      ref: 'OpenStax 물리 5.1 (마찰은 미끄러지는 방향의 반대)',
    },
    {
      title: '회전은 어떻게 만들까',
      steps: [
        step('계산해 보기', '둘레 × 회전수', { kind: 'calc', rows: [['공의 둘레', `3.14 × 0.04 = ${ROUND.toFixed(3)} m`], ['1초 80바퀴', `겉면 ${(ROUND * 80).toFixed(1)} m/s`], ['1초 110바퀴', `겉면 ${(ROUND * 110).toFixed(1)} m/s`]], ans: '빨리 쓸어야 많이 돈다' }),
        step('많이 돌면', '더 빨리 온다', { kind: 'calc', rows: [['110바퀴 이상', '먼저 온다'], ['80바퀴 이하', '0.027초 늦다']], ans: '처음 속도가 같아도 다르다', study: 'Kidokoro 외 2025 · 선수 6명과 지도자 1명' }),
      ],
      notes: [
        `계산: 공이 한 바퀴 돌면 겉면은 둘레 ${ROUND.toFixed(3)} m를 움직여요. 1초에 110바퀴면 겉면의 속도는 ${(ROUND * 110).toFixed(1)} m/s예요. 라켓이 공을 쓸어 올리는 속도가 이만큼은 되어야 그 회전을 줄 수 있어요.`,
        'Kidokoro 등(2025)은 젊은 선수 6명과 지도자 1명의 드라이브를 쟀어요. 공은 1초에 평균 117바퀴 돌았어요. 1초에 110바퀴 넘게 도는 공은 80바퀴보다 적게 도는 공보다, 처음 속도가 같아도 받는 자리에 0.027초 먼저 왔어요.',
        '차이는 주로 공중에서 덜 느려지고 탁구대에서 앞으로 나가는 데서 나와요. 기계로 쏜 공으로도 확인했어요.',
      ],
      ref: `${KIDO} · OpenStax 물리 6.1`,
    },
    {
      title: '팔보다 몸통이 먼저',
      flow: true,
      steps: rowSteps(BODY, ['몸통 돌림', '위팔', '라켓'], ['골반부터', '이어받는다', '쓸어 올린다']),
      notes: [
        '드라이브도 운동 사슬이에요. 골반과 몸통이 먼저 돌고, 위팔이 이어받고, 라켓이 공을 쓸어 올려요.',
        'Lyu 등(2025)은 여자 선수 34명(9~21세)의 포핸드 320번을 영상으로 분석했어요. 같은 선수 안에서 골반과 어깨가 더 빨리 돌고 위팔이 더 많이 움직인 공이 빨랐어요. 팔꿈치만 많이 굽혔다 편 공은 오히려 느린 편이었어요.',
        '흔한 실수: 몸은 멈춘 채 팔꿈치만 굽히기, 공을 앞으로만 밀어 회전이 걸리지 않기.',
      ],
      ref: LYU,
    },
    P.spin.scenes[1],
    {
      title: '직접 해 보기',
      steps: rowSteps(T_TRY, ['회전 넣기', '세워서 받기', '각도 바꾸기'], ['다섯 번씩', '튀는 쪽 적기', '원리와 잇기']),
      notes: [
        '활동지: ① 짝이 톱스핀 · 백스핀 · 회전 없는 공을 다섯 번씩 보내요. ② 라켓을 세운 채로 대기만 하고 위 · 가운데 · 아래 중 어디로 튀는지 적어요. ③ 라켓 각도를 바꿔 네트를 넘기고, 왜 그 각도였는지 한 문장으로 써요.',
        '회전이 잘 안 보이면 공에 펜으로 줄을 하나 그어요. 폰의 느린 영상으로 찍으면 도는 방향이 보여요.',
        '안전: 옆 탁구대와 두 걸음 넘게 떨어지고, 바닥에 떨어진 공은 바로 주워요. 밟으면 넘어져요.',
      ],
      ref: 'PE LOG 활동 예시',
    },
  ],
  asks: [
    { q: '톱스핀 공을 세운 라켓으로 받으면?', options: ['위로 튄다', '아래로 튄다', '똑바로 돌아간다'], answer: 0, why: '앞면이 아래로 돌아 마찰이 위로 민다', ref: 'OpenStax 물리 5.1' },
    { q: '백스핀 공이 오면 라켓은?', options: ['앞으로 덮는다', '열거나 위로 쓸어 올린다', '그대로 세워 둔다'], answer: 1, why: '아래로 튀는 만큼 위로 보내야 한다', ref: 'OpenStax 물리 5.1' },
    ...P.air.asks,
    ...P.spin.asks,
    { q: '드라이브에서 먼저 움직이는 순서는?', options: ['라켓', '골반과 몸통', '위팔'], answer: [1, 2, 0], why: '큰 부분에서 작은 부분으로 이어진다', ref: LYU },
  ],
  sources: [
    { label: 'Kidokoro S 외. A topspin rate exceeding 110 rps reduces the ball time of arrival (초록)', edition: '2025', url: 'https://doi.org/10.1080/14763141.2022.2156916' },
    { label: 'Lyu Y 외. Biomechanical quantification of table tennis forehand strokes (초록)', edition: '2025', url: 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12395179/' },
    AIR_SOURCE,
    { label: 'ITTF Laws of Table Tennis — 2.3.1 · 2.3.2', edition: '2026', url: 'https://www.tabletennisengland.co.uk/content/uploads/2026/07/Laws-of-Table-Tennis-2026-27.pdf' },
    { label: 'OpenStax, College Physics 2e — 5.1 · 6.1', edition: '2판', url: 'https://openstax.org/books/college-physics-2e/pages/5-1-friction' },
  ],
}
