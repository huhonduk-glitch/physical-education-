import Icon from '../components/Icon'
import PageHeader from '../components/PageHeader'
import { FORM_FOLDERS, FORM_LINKS } from '../data/formLinks'

/** 체육 업무 서식 (2026-12-30 교사 요청 '행정파트에 반영해'): 업무별 구글 드라이브 폴더를 한곳에 */
export default function WorkFormsPage() {
  return (
    <>
      <PageHeader title="체육 업무 서식" sub="업무 · 행정 · 예산" back />
      <div className="page space-y-4 pb-10">
        <p className="hint px-1">업무를 누르면 한글 서식이 모인 구글 드라이브 폴더가 새 탭으로 열려요. 로그인하지 않아도 받을 수 있어요.</p>
        <div className="grid gap-3 lg:grid-cols-2">
          {FORM_FOLDERS.map((f) => (
            <a key={f.title} href={f.url} target="_blank" rel="noopener" className="card flex min-h-[64px] items-center gap-3 active:bg-fill">
              <Icon name="file" className="shrink-0 text-brand" />
              <span className="min-w-0 flex-1">
                <b className="block">{f.title}</b>
                <span className="hint block">{f.desc}</span>
              </span>
              <Icon name="download" size={18} className="shrink-0 text-ink-3" />
            </a>
          ))}
        </div>
        <a href={FORM_LINKS.all} target="_blank" rel="noopener" className="btn btn-outline w-full">
          <Icon name="download" size={18} /> 전체 폴더 열기 (새 탭)
        </a>
        <p className="hint px-1">학교마다 양식이 달라요. 받아서 학교에 맞게 고쳐 쓰고, 시 · 도교육청이 정한 서식이 따로 있으면 그 서식을 먼저 쓰세요. 학생 이름을 적은 파일은 이 폴더가 아니라 학교 안에 보관하세요.</p>
      </div>
    </>
  )
}
