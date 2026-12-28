import type { BodyDeck, BodyFig, BodyStep, MuscleFig } from './bodyDecks'

/** 근육 묶음 (2026-12-28). 사실은 OpenStax Anatomy and Physiology 2e 10.2~10.4 · 11.1 · 11.6 원문과 대조, 문장 · 그림은 새로 만듦 */
const step = (k: string, line: string, fig: BodyFig): BodyStep => ({ k, line, fig })
const level = (on: 1 | 2 | 3 | 4): BodyFig => ({ kind: 'level', on })
const bridge = (on: Extract<MuscleFig, { kind: 'bridge' }>['on']): BodyFig => ({ kind: 'bridge', on })
const nerve = (on: Extract<MuscleFig, { kind: 'nerve' }>['on']): BodyFig => ({ kind: 'nerve', on })

export const MUSCLE: BodyDeck = {
  id: 'muscle',
  name: '근육과 근수축',
  summary: '근절 · 액틴과 마이오신 · 뼈를 움직이는 법',
  cover: { kind: 'arm', on: 'up', text: '근육이 뼈를 당긴다' },
  standards: ['[12스의01-01]', '[12스의02-01]', '[12스과02-02]'],
  links: [
    { label: '3D로 보기: 팔꿈치 굴곡 (위팔두갈래근)', url: 'https://huhonduk-glitch.github.io/body3d/?move=curl' },
    { label: '3D로 보기: 무릎 신전 (넙다리네갈래근)', url: 'https://huhonduk-glitch.github.io/body3d/?move=kick' },
  ],
  scenes: [
    {
      title: '근육 속으로',
      flow: true,
      steps: [step('근육', '힘줄로 뼈에 붙는다', level(1)), step('근섬유', '길쭉한 세포 하나', level(2)), step('근원섬유', '세포 속 가는 줄', level(3)), step('근절', '힘을 내는 한 칸', level(4))],
      notes: [
        '근육을 점점 크게 확대해 들어가 봐요. 근육 → 근섬유 → 근원섬유 → 근절 순서로 작아져요.',
        '근섬유는 길쭉한 근육 세포 하나예요. 핵이 여러 개 있고, 여러 가닥이 다발로 묶여 근육이 돼요.',
        '근섬유 하나에는 근원섬유가 수백에서 수천 가닥 들어 있어요. 근원섬유는 근절이 기차처럼 한 줄로 이어진 것이에요.',
        '근절은 근육이 힘을 내는 가장 작은 단위예요. 근절 하나하나가 짧아지면 그것이 이어져 근육 전체가 짧아져요.',
        '그림은 차이를 보려고 단순하게 그렸어요. 실제 크기 비율과는 달라요.',
      ],
      ref: 'OpenStax 10.2',
    },
    {
      title: '근절의 생김새',
      steps: [
        step('Z선', '근절의 양쪽 끝', { kind: 'sarcomere', on: 'rest', lit: 'z' }),
        step('마이오신', '가운데 굵은 필라멘트', { kind: 'sarcomere', on: 'rest', lit: 'thick' }),
        step('액틴', 'Z선에 붙은 가는 것', { kind: 'sarcomere', on: 'rest', lit: 'thin' }),
        step('겹친 곳', '여기서 힘이 난다', { kind: 'sarcomere', on: 'rest', lit: 'overlap' }),
      ],
      notes: [
        'Z선에서 다음 Z선까지가 근절 한 칸이에요.',
        '가운데에는 굵은 마이오신 필라멘트가 있어요. 양옆으로 작은 머리가 수없이 튀어나와 있어요. 마이오신은 미오신이라고도 써요.',
        '양쪽 Z선에는 가는 액틴 필라멘트가 붙어 가운데 쪽으로 뻗어 있어요.',
        '마이오신 머리가 액틴에 붙을 수 있는 곳은 두 필라멘트가 겹친 자리뿐이에요. 그래서 겹친 곳에서 힘이 나와요.',
        '굵은 필라멘트가 있는 곳은 어둡고 없는 곳은 밝아서, 현미경으로 보면 줄무늬가 보여요.',
      ],
      ref: 'OpenStax 10.2',
    },
    {
      title: '줄어드는 것은 무엇?',
      steps: [
        step('쉴 때', '조금만 겹쳐 있다', { kind: 'sarcomere', on: 'rest' }),
        step('수축할 때', 'Z선끼리 가까워진다', { kind: 'sarcomere', on: 'short' }),
        step('길이는 그대로', '겹친 곳만 늘어난다', { kind: 'sarcomere', on: 'both' }),
      ],
      notes: [
        '먼저 물어보세요. "근육이 짧아질 때 액틴과 마이오신도 짧아질까요?" 많은 학생이 그렇다고 답해요.',
        '정답은 "아니요"예요. 두 필라멘트의 길이는 그대로이고, 액틴이 마이오신 사이로 미끄러져 들어가면서 겹친 부분이 늘어나요. 이것을 활주설(필라멘트 미끄러짐)이라고 해요.',
        '그래서 근절의 길이, 곧 Z선과 Z선 사이만 짧아져요.',
        '학생 활동: 두 손의 손가락을 살짝 끼운 뒤 깊이 밀어 넣어 보세요. 손가락 길이는 그대로인데 손등 사이가 가까워져요.',
      ],
      ref: 'OpenStax 10.2 · 10.3',
    },
    {
      title: '시작은 신경 신호',
      flow: true,
      steps: [
        step('신호 도착', '운동 신경 끝까지', nerve('signal')),
        step('아세틸콜린', '근섬유에 전하는 물질', nerve('ach')),
        step('신호가 퍼진다', '세포막을 따라', nerve('spread')),
        step('칼슘이 나온다', '근소포체에서', nerve('calcium')),
      ],
      notes: [
        '뼈에 붙은 근육은 운동 신경의 신호를 받아야 수축해요.',
        '신호가 신경 끝에 닿으면 아세틸콜린이라는 물질이 나와 좁은 틈을 건너 근섬유에 전해져요.',
        '그러면 근섬유의 세포막에 전기 신호가 생겨 빠르게 퍼지고, 막이 안으로 파고든 관(가로세관)을 따라 세포 깊숙이 들어가요.',
        '이 신호가 칼슘 창고인 근소포체를 열어 칼슘이 쏟아져 나와요. 칼슘이 다음 단계를 여는 열쇠예요.',
      ],
      ref: 'OpenStax 10.3',
    },
    {
      title: '칼슘이 자리를 연다',
      flow: true,
      steps: [step('덮인 자리', '쉴 때는 못 붙는다', bridge('covered')), step('열린 자리', '칼슘이 오면 비켜난다', bridge('open'))],
      notes: [
        '액틴에는 마이오신 머리가 붙을 자리(노란 점)가 있어요. 쉴 때는 트로포마이오신이라는 단백질이 그 자리를 덮고 있어요.',
        '칼슘이 트로포닌에 붙으면 트로포마이오신이 옆으로 비켜나 자리가 드러나요.',
        '그림의 "가림 단백질"은 트로포마이오신과 트로포닌을 합쳐 쉽게 부른 말이에요.',
      ],
      ref: 'OpenStax 10.2 · 10.3',
    },
    {
      title: '붙고 · 당기고 · 떨어진다',
      flow: true,
      steps: [step('붙는다', '머리와 액틴이 연결', bridge('attach')), step('당긴다', '머리가 꺾인다', bridge('pull')), step('떨어진다', 'ATP가 붙으면', bridge('release')), step('다시 젖힌다', 'ATP를 쪼갠 에너지로', bridge('cock'))],
      notes: [
        '붙는다: 젖혀진 마이오신 머리가 액틴에 붙어 다리(교차다리)를 만들어요. 이때 머리에는 ADP와 인산이 붙어 있어요.',
        '당긴다: 인산과 ADP가 차례로 떨어져 나가며 머리가 꺾이고, 액틴을 근절 가운데 쪽으로 끌어당겨요.',
        '떨어진다: 새 ATP가 머리에 붙어야 액틴에서 떨어져요.',
        '다시 젖힌다: ATP가 ADP와 인산으로 쪼개지며 나온 에너지로 머리가 다시 젖혀져요. 그리고 다음 자리에 또 붙어요.',
        '한 번에 당기는 거리는 아주 짧아요. 수많은 머리가 저마다 다른 때에 이 일을 되풀이해서 부드럽게 이어져요. 줄다리기에서 여럿이 손을 번갈아 바꿔 잡는 것과 비슷해요.',
      ],
      ref: 'OpenStax 10.3',
    },
    {
      title: 'ATP가 하는 일',
      steps: [step('떼어 낸다', '없으면 붙은 채로 굳는다', { kind: 'atp', on: 1 }), step('다시 젖힌다', '다음 당기기를 준비', { kind: 'atp', on: 2 }), step('칼슘을 되돌린다', '힘을 뺄 때도 든다', { kind: 'atp', on: 3 })],
      notes: [
        'ATP는 "당길 때"만 드는 것이 아니에요. 떼어 낼 때, 다시 젖힐 때, 칼슘을 창고로 되돌릴 때 모두 필요해요.',
        'ATP가 전혀 없으면 머리가 액틴에서 떨어지지 못해 근육이 뻣뻣하게 굳어요. 사람이 숨진 뒤 몸이 굳는 까닭이에요.',
        '근육에 저장된 ATP는 몇 초 쓸 만큼뿐이에요. 그래서 몸은 크레아틴인산, 무산소 해당 과정, 산소를 쓰는 과정으로 계속 새로 만들어요.',
      ],
      ref: 'OpenStax 10.3',
    },
    {
      title: '힘을 빼면',
      flow: true,
      steps: [step('신호가 멈춘다', '새 칼슘이 안 나온다', nerve('stop')), step('칼슘이 돌아간다', 'ATP로 퍼 올린다', nerve('back')), step('자리가 덮인다', '머리가 못 붙는다', bridge('covered')), step('늘어날 수 있다', '근육이 풀린다', { kind: 'sarcomere', on: 'rest' })],
      notes: [
        '신경 신호가 멈추면 칼슘 창고의 문이 닫혀요.',
        '나와 있던 칼슘은 ATP를 쓰는 펌프가 창고로 되돌려요.',
        '칼슘이 없어지면 액틴의 자리가 다시 덮여 머리가 붙지 못하고, 근육의 힘이 풀려요.',
        '근육은 스스로 길어지지 못해요. 반대쪽 근육이 당기거나 무게가 걸려야 다시 늘어나요.',
      ],
      ref: 'OpenStax 10.3 · 11.1',
    },
    {
      title: '근절에서 관절까지',
      flow: true,
      steps: [
        step('근절이 짧아진다', '줄줄이 이어진 칸마다', { kind: 'sarcomere', on: 'short' }),
        step('근육이 짧아진다', '짧고 굵어진다', { kind: 'arm', on: 'hold', lit: 'muscle', text: '근육이 짧고 굵어진다' }),
        step('힘줄이 당긴다', '아래팔뼈를 끌어당긴다', { kind: 'arm', on: 'hold', lit: 'tendon', text: '힘이 힘줄을 지나 뼈로' }),
        step('관절이 움직인다', '팔꿈치가 굽는다', { kind: 'arm', on: 'up', lit: 'joint', text: '팔꿈치를 축으로 돈다' }),
      ],
      notes: [
        '지금까지 본 작은 일이 큰 움직임이 되는 길이에요: 근절 → 근육 → 힘줄 → 뼈 → 관절.',
        '위팔두갈래근은 위쪽이 어깨뼈에, 아래쪽이 아래팔의 노뼈에 붙어 있어요. 팔꿈치 관절을 건너서 붙어 있기 때문에 짧아지면 팔꿈치가 굽어요.',
        '힘은 근섬유를 싼 결합 조직을 지나 힘줄로, 힘줄에서 뼈로 전해져요.',
        '팔꿈치를 굽히는 데는 위팔근과 위팔노근도 함께 일해요. 그림에는 하나만 그렸어요.',
        '아래 3D 화면을 띄우면 실제 뼈와 근육 모양으로 같은 움직임을 볼 수 있어요.',
      ],
      ref: 'OpenStax 10.2 · 11.1 · 11.5',
    },
    {
      title: '같은 힘, 다른 길이',
      steps: [step('단축성 수축', '짧아지며 힘을 낸다', { kind: 'arm', on: 'up' }), step('등척성 수축', '길이 그대로 힘을 낸다', { kind: 'arm', on: 'hold' }), step('신장성 수축', '늘어나며 힘을 낸다', { kind: 'arm', on: 'down' })],
      notes: [
        '"수축"이라고 해서 늘 짧아지는 것은 아니에요. 근육이 힘을 내고 있으면 길이가 어떻든 수축이라고 불러요.',
        '단축성(구심성) 수축: 아령을 들어 올릴 때. 위팔두갈래근이 짧아지며 힘을 내요.',
        '등척성 수축: 아령을 들고 멈춰 있을 때. 관절이 움직이지 않고 근육 전체 길이도 그대로예요. 플랭크, 벽 밀기도 같아요.',
        '신장성(편심성) 수축: 아령을 천천히 내릴 때. 같은 위팔두갈래근이 늘어나면서 버텨요. 팔을 펴는 근육이 내리는 것이 아니에요. 무게를 이기지 않고 조금씩 져 주는 거예요.',
        '학생 활동: 한 손을 위팔 앞쪽에 대고 책을 들었다가 아주 천천히 내려 보세요. 내릴 때도 근육이 단단한 것을 느낄 수 있어요.',
      ],
      ref: 'OpenStax 10.4',
    },
    {
      title: '공을 찰 때 무릎 신전',
      flow: true,
      steps: [
        step('앞쪽 근육', '넙다리네갈래근', { kind: 'knee', pose: 'bent', on: 'quad', text: '근육이 짧아지기 시작' }),
        step('정강뼈를 당긴다', '무릎뼈를 지나서', { kind: 'knee', pose: 'mid', on: 'tendon', text: '힘줄 → 무릎뼈 → 정강뼈' }),
        step('무릎이 펴진다', '발이 앞으로 나간다', { kind: 'knee', pose: 'straight', on: 'quad', text: '무릎을 축으로 돈다' }),
      ],
      notes: [
        '허벅지 앞쪽의 넙다리네갈래근은 이름처럼 네 갈래예요. 네 근육의 힘줄이 하나로 모여 무릎뼈에 붙고, 무릎뼈 아래에서 정강뼈로 이어져요.',
        '근육이 짧아지면 무릎뼈를 거쳐 정강뼈 앞쪽을 끌어당기고, 무릎이 펴져요.',
        '무릎 신전은 무릎 관절을 펴는 움직임이에요. 그림은 앉아서 무릎만 펴는 모습이에요. 실제로 공을 찰 때는 엉덩이 관절과 몸통도 함께 움직여요.',
        '아래 3D 화면에서 무릎 신전을 돌려 볼 수 있어요.',
      ],
      ref: 'OpenStax 11.1 · 11.6',
    },
    {
      title: '근육은 당기기만 한다',
      steps: [
        step('펴는 근육', '앞쪽이 당긴다', { kind: 'knee', pose: 'straight', on: 'quad', text: '앞쪽이 당기면 펴진다' }),
        step('굽히는 근육', '뒤쪽이 당긴다', { kind: 'knee', pose: 'bent', on: 'ham', text: '뒤쪽이 당기면 굽는다' }),
      ],
      notes: [
        '근육은 뼈를 당길 수만 있고 밀 수는 없어요. 그래서 관절마다 반대로 움직이게 하는 근육이 짝으로 있어요.',
        '무릎을 펼 때는 앞쪽 넙다리네갈래근이 주동근, 뒤쪽 넙다리뒤근육(햄스트링)이 길항근이에요. 굽힐 때는 역할이 바뀌어요.',
        '길항근은 놀고 있는 것이 아니라 자세를 지키고 빠른 움직임을 멈추게도 해요.',
        '연결 질문: "팔굽혀펴기에서 팔을 펼 때 일하는 근육은 어디일까요?" 위팔 뒤쪽의 위팔세갈래근이에요.',
      ],
      ref: 'OpenStax 11.1 · 11.5 · 11.6',
    },
  ],
  asks: [
    { q: '근육이 짧아질 때 액틴과 마이오신의 길이는?', options: ['둘 다 짧아진다', '액틴만 짧아진다', '둘 다 그대로다'], answer: 2, why: '길이는 그대로, 겹친 부분이 늘어난다', ref: 'OpenStax 10.2' },
    { q: '근육이 수축하는 순서는?', options: ['머리가 액틴에 붙는다', '신경 신호가 온다', '액틴을 끌어당긴다', '칼슘이 나온다'], answer: [1, 3, 0, 2], why: '신호 → 칼슘 → 붙기 → 당기기', ref: 'OpenStax 10.3' },
    { q: '마이오신 머리가 액틴에서 떨어지려면 필요한 것은?', options: ['ATP', '칼슘', '산소가 많은 피'], answer: 0, why: 'ATP가 머리에 붙어야 떨어진다', ref: 'OpenStax 10.3' },
    { q: '아령을 천천히 내릴 때 위팔두갈래근은?', options: ['힘을 빼고 쉰다', '늘어나면서 힘을 낸다', '짧아지면서 힘을 낸다'], answer: 1, why: '신장성 수축. 늘어나며 버틴다', ref: 'OpenStax 10.4' },
    { q: '무릎 신전 때 주로 일하는 근육은?', options: ['넙다리뒤근육', '넙다리네갈래근', '위팔세갈래근'], answer: 1, why: '허벅지 앞쪽이 정강뼈를 당긴다', ref: 'OpenStax 11.1' },
  ],
  sources: [
    ['10.2 Skeletal Muscle', '10-2-skeletal-muscle'],
    ['10.3 Muscle Fiber Contraction and Relaxation', '10-3-muscle-fiber-contraction-and-relaxation'],
    ['10.4 Nervous System Control of Muscle Tension', '10-4-nervous-system-control-of-muscle-tension'],
    ['11.1 Interactions of Skeletal Muscles', '11-1-interactions-of-skeletal-muscles-their-fascicle-arrangement-and-their-lever-systems'],
    ['11.5 Muscles of the Pectoral Girdle and Upper Limbs', '11-5-muscles-of-the-pectoral-girdle-and-upper-limbs'],
    ['11.6 Appendicular Muscles of the Pelvic Girdle and Lower Limbs', '11-6-appendicular-muscles-of-the-pelvic-girdle-and-lower-limbs'],
  ].map(([t, u]) => ({ label: `OpenStax, Anatomy and Physiology 2e — ${t}`, edition: '2판', url: `https://openstax.org/books/anatomy-and-physiology-2e/pages/${u}` })),
}
