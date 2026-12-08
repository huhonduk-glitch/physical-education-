import md from '../../portfolio/privacy.md?raw'
import PageHeader from '../components/PageHeader'
import { policyHtml } from '../lib/policyMd'

// 웹 페이지(public/privacy)와 같은 원본. 제목은 머리에 있으니 본문의 # 제목은 뺀다. 앱 안에 들어 있어 인터넷 없이도 열린다
const html = policyHtml(md.replace(/^# .*\n/, ''))

export default function PrivacyPage() {
  return (
    <>
      <PageHeader title="개인정보 처리방침" back />
      <div className="page pb-10">
        <article className="policy" dangerouslySetInnerHTML={{ __html: html }} />
        <p className="hint text-center">
          웹 주소:{' '}
          <a href={`${import.meta.env.BASE_URL}privacy/`} target="_blank" rel="noopener" className="font-bold text-brand">
            huhonduk-glitch.github.io/physical-education-/privacy/
          </a>
        </p>
      </div>
    </>
  )
}
