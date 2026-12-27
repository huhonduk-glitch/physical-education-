import { describe, expect, it } from 'vitest'
import cases from './fixtures/seteuk-cases.json'
import { canConfirm } from '../src/db/seteukRepo'
import { countText } from '../src/lib/seteukCheck'
import { applyIssueFix, runLocalReview, type ReviewIssue } from '../src/lib/seteukReview'

const flagged = (t: string, o = {}) => runLocalReview(t, { subject: '체육1', ...o }).filter((i) => i.severity !== 'info')
const say = (l: ReviewIssue[]) => l.map((i) => `${i.id} ${i.title} ${i.quote ?? ''} ${i.reason}`).join('\n')

describe('공통 시험 문장 (PE LOG · 생기부 입력 전 점검이 같은 파일로 시험)', () => {
  it.each(cases.hit)('잡는다: $text', ({ text, word }) => expect(say(flagged(text))).toContain(word))
  it.each(cases.ok)('잡지 않는다: $text', ({ text }) => expect(say(flagged(text))).toBe(''))
  it.each(cases.clean)('체육 예문에서 헛짚지 않는다: %s', (text) => expect(say(flagged(text))).toBe(''))
})

describe('확정은 화면과 같은 검사 결과를 쓴다', () => {
  const names = { studentName: '가나린', classNames: ['가나린', '나도빈'] }
  it('이름 · 한자가 든 글은 확정할 수 없다', () => {
    expect(canConfirm({ text: '가나린은 맡은 일을 해냄.' }, names).ok).toBe(false)
    expect(canConfirm({ text: '나도빈에게 풀이를 알려 줌.' }, names).ok).toBe(false)
    expect(canConfirm({ text: '기초 體力을 기름.' }).ok).toBe(false)
    expect(canConfirm({ text: '맡은 일을 끝까지 해냄.' }, names)).toEqual({ ok: true, reasons: [] })
  })
  it('허용된 과목의 연구보고서는 확정할 수 있다', () => {
    const text = '연구보고서를 작성하며 가설을 세움.'
    expect(canConfirm({ text }, { subject: '과학과제 연구' }).ok).toBe(true)
    expect(canConfirm({ text }, { subject: '체육1' }).ok).toBe(false)
  })
  it('보통 낱말과 같은 이름은 사람을 가리킬 때만 막는다', () => {
    const o = { studentName: '이상', classNames: ['이상', '안정은', '정보라'] }
    expect(canConfirm({ text: '세 번 이상 연습하고 정서적 안정은 운동에 도움이 된다는 정보라고 설명함.' }, o).ok).toBe(true)
    expect(canConfirm({ text: '이상 학생이 시범을 보임.' }, o).ok).toBe(false)
    expect(canConfirm({ text: '안정은 학생과 자료를 나눔.' }, o).ok).toBe(false)
    expect(canConfirm({ text: '안정은은 자료를 나눔.' }, o).ok).toBe(false)
  })
})

describe('다른 점검 도구와 견주어 더한 규칙', () => {
  const ids = (t: string) => runLocalReview(t).map((i) => i.id)
  it('개인정보와 교외체험학습만 확정을 막고, 나머지는 알리기만 한다', () => {
    expect(canConfirm({ text: '비상 연락처 010-1234-5678을 적어 둠.' }).ok).toBe(false)
    expect(canConfirm({ text: '교외체험학습으로 숲길을 걸음.' }).ok).toBe(false)
    for (const text of ['흥사단 활동에 참여함.', '이케아의 판매 방식을 분석함.', '김민준 교수의 특강을 듣고 질문함.', '경기 참여률을 정리함.']) expect(canConfirm({ text }).ok).toBe(true)
  })
  it('종목의 유래로 나온 YMCA는 청소년단체로 보지 않는다', () => {
    expect(ids('배구가 YMCA에서 처음 만들어진 까닭을 설명함.')).not.toContain('local:official-youth-group')
    expect(ids('YMCA에서 활동함.')).toContain('local:official-youth-group')
  })
  it('긴 문장은 참고로만 알린다', () => {
    expect(runLocalReview(`${'자세를 살펴 고치고 '.repeat(20)}기록함.`).find((i) => i.id === 'local:format-long-sentence')?.severity).toBe('info')
  })
})

describe('[바꾸기]와 글자 수', () => {
  const fix = (t: string, q: string) => applyIssueFix(t, runLocalReview(t).find((i) => i.quote === q)!)
  it('바꾼 말의 받침에 맞게 뒤 조사도 고친다', () => {
    expect(fix('유튜브를 보고 자세를 익힘.', '유튜브')).toBe('동영상 플랫폼을 보고 자세를 익힘.')
    expect(fix('인스타그램으로 소식을 나눔.', '인스타그램')).toBe('소셜네트워크서비스로 소식을 나눔.')
    expect(fix('경기 기록를 정리함.', '기록를')).toBe('경기 기록을 정리함.')
    expect(fix('친구 를 도움.', '친구 를')).toBe('친구를 도움.')
  })
  it('책 제목 안의 같은 말은 바꾸지 않는다', () => {
    expect(fix('‘유튜브의 시대’를 읽고 유튜브를 살펴봄.', '유튜브')).toBe('‘유튜브의 시대’를 읽고 동영상 플랫폼을 살펴봄.')
  })
  it('겹친 이름은 긴 이름 하나로만 알린다', () => {
    expect(runLocalReview('구글 클래스룸에 자료를 올림.').filter((i) => i.category === 'substitute').map((i) => i.quote)).toEqual(['구글 클래스룸'])
  })
  it('엑셀 · VR · AR은 참고로만 알린다', () => {
    const l = runLocalReview('엑셀로 기록을 정리하고 VR 영상을 살펴봄.').filter((i) => i.category === 'substitute')
    expect(l.map((i) => i.severity)).toEqual(['info', 'info'])
  })
  it('엔터는 1바이트 (기재요령 208쪽)', () => expect(countText('가\n').bytes).toBe(4))
})
