import { Link } from 'react-router-dom'
import BottomSheet from '../../components/BottomSheet'
import Icon, { type IconName } from '../../components/Icon'
import type { ClassGroup } from '../../db/types'
import { featureOn } from '../../lib/features'
import { useApp } from '../../state/AppContext'

/** 수업반 화면의 [수업 도구]: 이 반 학생으로 바로 뽑기 · 팀 나누기 · PAPS · 다른 앱으로 보내기 */
export default function ClassToolsSheet({ group, onClose, onTeamSend, onRollCall, onQuickSay, holders }: { group: ClassGroup; onClose: () => void; onTeamSend: () => void; onRollCall?: () => void; onQuickSay?: () => void; holders?: string }) {
  const { settings } = useApp()
  const tools = featureOn(settings.features, 'tools')
  const paps = featureOn(settings.features, 'paps') && group.kind === 'homeroom'
  const links: { to: string; icon: IconName; title: string; desc: string; show: boolean }[] = [
    { to: `/groups/${group.id}/stats?tab=timeline`, icon: 'search', title: '누가기록 타임라인 · 검색', desc: '이 반 기록을 날짜순 조회 · 검색 · ★ 세특 중요 지정', show: true },
    { to: `/groups/${group.id}/checklists`, icon: 'check', title: '수업 체크리스트', desc: '수행평가 제출 · 동의서 · 교구 반납 체크 · 미완료 명단 복사', show: true },
    { to: `/groups/${group.id}/stats`, icon: 'list', title: '누적 기록 합계표', desc: '학생별 칭찬 · 지도 · 견학 합계 · 엑셀', show: true },
    { to: `/tools/pick?g=${group.id}`, icon: 'dice', title: '뽑기', desc: '오늘 참여 학생 중에서', show: tools },
    { to: `/tools/teams?g=${group.id}`, icon: 'shuffle', title: '팀 나누기', desc: group.squads ? `저장한 팀 ‘${group.squads.name}’ ${group.squads.teams.length}팀 · 불러오기` : '무작위 · 남녀 고르게 · 실력 고르게 · 팀 저장', show: tools },
    { to: '/sports', icon: 'book', title: '종목 수업자료', desc: '규칙 · 경기 방법 · 리그전 · 토너먼트 설정 안내', show: featureOn(settings.features, 'sports') },
    { to: `/paps?c=${group.grade}-${group.classNo}`, icon: 'paps', title: 'PAPS', desc: '이 반 측정 입력 · 등급', show: paps },
    { to: `/timer?tab=paps&aid=shuttle&c=${group.grade}-${group.classNo}`, icon: 'flag', title: '왕복오래달리기', desc: '신호마다 한 번 · 늦은 학생만 누르기', show: paps && tools },
    { to: `/groups/${group.id}/journal`, icon: 'book', title: '수업 일지', desc: '단원 · 한 일 · 다음 시간 메모', show: true },
    { to: `/groups/${group.id}/roles`, icon: 'team', title: '수업 역할', desc: holders || '준비운동 리더 · 교구 담당 … 맡기기 · 돌리기', show: true },
    { to: `/plans?g=${group.id}`, icon: 'calendar', title: '교과 진도표', desc: '이 반 차시 · 날짜 · 진도', show: featureOn(settings.features, 'plans') },
    { to: `/seteuk/write?g=${group.id}`, icon: 'edit', title: '세특 쓰기', desc: '기록으로 초안 · 기재요령 검사 · AI 다듬기 · 확정', show: featureOn(settings.features, 'seteuk') },
    { to: `/more/keywords?g=${group.id}`, icon: 'tag', title: '세특 모아보기', desc: '학생별 키워드 · 근거 기록', show: featureOn(settings.features, 'seteuk') },
    { to: `/groups/${group.id}/report`, icon: 'file', title: '학생 리포트 인쇄', desc: '한 장에 한 명 · 상담·피드백용', show: true },
  ]
  return (
    <BottomSheet title="이 반 메뉴" sub={group.name} onClose={onClose}>
      <div className="space-y-2">
        {onRollCall && (
          <button type="button" className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl bg-fill px-4 text-left active:bg-fill-2" onClick={onRollCall}>
            <Icon name="clipboard" className="text-brand" />
            <span className="flex-1">
              <b className="block">간편 인원점검 (점호)</b>
              <span className="hint">야외·이동수업 원터치 점호 · 미확인 명단 복사 · 결석/견학 바로 기록</span>
            </span>
            <Icon name="chevronRight" className="text-ink-3" />
          </button>
        )}
        {onQuickSay && (
          <button type="button" className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl bg-fill px-4 text-left active:bg-fill-2" onClick={onQuickSay}>
            <Icon name="edit" className="text-brand" />
            <span className="flex-1">
              <b className="block">빠른 입력</b>
              <span className="hint">“3 7 체육복” · “3 관찰 팀원 격려 #협동심”처럼 글로 적기</span>
            </span>
            <Icon name="chevronRight" className="text-ink-3" />
          </button>
        )}
        {links
          .filter((l) => l.show)
          .map((l) => (
            <Link key={l.to} to={l.to} className="flex min-h-[64px] items-center gap-3 rounded-2xl bg-fill px-4 active:bg-fill-2">
              <Icon name={l.icon} className="text-brand" />
              <span className="flex-1">
                <b className="block">{l.title}</b>
                <span className="hint">{l.desc}</span>
              </span>
              <Icon name="chevronRight" className="text-ink-3" />
            </Link>
          ))}
        <button type="button" className="flex min-h-[64px] w-full items-center gap-3 rounded-2xl bg-fill px-4 text-left active:bg-fill-2" onClick={onTeamSend}>
          <Icon name="share" className="text-brand" />
          <span className="flex-1">
            <b className="block">팀 편성 · 전술 보드 앱으로 보내기</b>
            <span className="hint">SPORTS BRACKET · K-TacticBoard</span>
          </span>
          <Icon name="chevronRight" className="text-ink-3" />
        </button>
      </div>
    </BottomSheet>
  )
}
