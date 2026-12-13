# AGENTS.md — AI 코딩 도구 공통 지침 (Claude · Gemini · Codex · Cursor 등)

이 저장소는 학교 현장(교사 · 학생 · 학부모)에서 쓰는 앱 · 자료다. **어떤 AI 도구로, 어느 기기에서 작업하든** 아래를 지킨다. 이 저장소에 `CLAUDE.md`가 있으면 그 앱만의 규칙이 들어 있으니 함께 읽고 따른다.
(2026-12-13 작성. 원본은 portfolio 저장소 `docs/claude-settings/AGENTS-공통.md` — 고칠 때는 원본을 고치고 모든 저장소에 다시 배포한다.)

## 0. 기본

- 답변 · 보고는 **한국어**, 쉬운 말로 한다(사용자는 비전공 교사).
- **GitHub `main`이 최신본이다.** 사용자는 여러 기기 · 여러 AI 도구로 번갈아 작업한다. 시작할 때 `git pull`로 최신본을 받고, 끝나면 커밋 · 푸시해서 GitHub에 올려 둔다. 다른 사람(다른 세션)이 커밋하지 않은 변경 · 다른 작업 브랜치는 건드리지 않는다.
- **비밀값은 커밋하지 않는다**: API 키 · 토큰 · 비밀번호 · Deploy Hook 주소는 `.env`(gitignore) · 배포 플랫폼 환경변수 · Apps Script 스크립트 속성에만 둔다. 저장소에는 `.env.example`(빈 값)만.

## 1. 개인정보 (학생 · 교사 · 학부모)

- 코드 · 저장소 · 화면 예시 · 시연 자료에 **실제 학생 이름 · 학번 · 연락처 · 주민등록번호 · 얼굴 사진을 넣지 않는다.** 예시는 가상 이름(「학생A」) · 별명 · 좌석번호로.
- 앱은 꼭 필요한 정보만 받는다(최소 수집). 실명 대신 별명 · 익명 코드로 되는지 먼저 본다.
- 만 14세 미만 학생의 개인정보를 받으면 **법정대리인 동의**가 필요하다. 학생이 쓰는 앱은 **학교운영위원회 심의 대상인지**(초·중등교육법 제29조의2) 기획 단계에서 확인해 사용자에게 알린다.
- 나이스(NEIS) 학적 · 생활기록부 자료는 외부로 보내지 않는다. 공개 API(급식 · 학사일정 · 시간표 · 학교정보)는 써도 되지만 **인증키를 프론트엔드 코드에 넣지 않는다.**
- 사용자의 이메일 · 실명 · 학교 이름은 공개 자료 · 공개 저장소에 넣지 않는다.

## 2. 보안

- API 키를 HTML/JS(브라우저에서 보이는 코드)에 넣지 않는다. 문자열을 나눠 붙이는 꼼수도 마찬가지다.
- 입력받은 자료를 webhook.site · Discord/Slack/Telegram 웹훅 · Google Forms `formResponse` 같은 곳으로 **몰래 보내지 않는다.** 자료를 보내는 곳은 사용자가 정한 곳뿐이다.
- 개인정보 · 학교 정보가 든 앱은 공개 배포하지 않는다(포트폴리오에서는 `public: false`로 두고 사용법 · 시연만 보여 준다).
- **앱 링크를 처음 불특정 다수에게 공개하기 전 점검**(로그인 안 한 새 브라우저로):
  1. 연결된 시트 주소를 직접 열면 막히는가
  2. 주인 검사 없이 부를 수 있는 서버 함수가 없는가 — Apps Script는 함수 이름이 `_`로 **끝나야** 숨겨진다(`_`로 시작만 하면 누구나 부를 수 있다)
  3. 주소만으로 시트 · 자료를 통째로 내려받지 못하는가
  4. 언제든 앱을 멈출 스위치(스크립트 속성 등)가 있는가
  5. 시트 공유가 「링크가 있는 모든 사용자」로 열려 있지 않은가
- 화면에 보이는 내용은 100% 막을 수 없다는 점은 사용자에게 솔직히 말한다.

## 3. 검사 도구 — school-vibe-guard MCP (있으면 반드시 쓴다)

학교 앱 개인정보 · 보안 검사 MCP 서버. 출처 https://github.com/BRT-cloud/school-vibe-guard-mcp (MIT) — 2026-12-13 커밋 `7098813`을 코드 검토(네트워크 · 외부 실행 · 삭제 없음)한 뒤 쓰기로 함.

- **기획 전**: `validate_app_spec`(학생이 쓰면 `mode="student_deploy"`, 교사 혼자 쓰는 도구면 `"teacher_only"`) → 판정 · 학운위 심의 · 법정대리인 동의 여부를 보고에 적는다.
- **커밋 · 배포 · 링크 공개 전**: 바뀐 HTML/JS를 `scan_code_security`(읽기 전용)로 검사한다. **BLOCK이면 고치기 전에는 공개하지 않는다.** REVIEW_REQUIRED는 보고에 적는다.
- 자동 정화(`audit_and_sanitize_code` · `sanitize_file`) 결과로 **원본을 덮어쓰지 않는다** — 참고만 하고 필요한 곳만 직접 고친다.
- 권고 도구다(정규식 검사). Next.js · TypeScript · Apps Script(.gs)에서는 놓치거나 잘못 잡을 수 있다. 이미 쓰는 Apps Script 웹앱 주소로 보내는 코드는 `EXFIL_APPS_SCRIPT`로 잡히는데, 혼자 구조를 바꾸지 말고 사용자에게 알린다.
- 이 기기에 MCP가 없어도 1 · 2절은 그대로 지킨다.

새 기기에 설치(Windows, Python 3.11+):

```powershell
git clone https://github.com/BRT-cloud/school-vibe-guard-mcp.git "$HOME\.claude\mcp-servers\school-vibe-guard-mcp"
cd "$HOME\.claude\mcp-servers\school-vibe-guard-mcp"; git checkout 7098813
python -m venv .venv; .\.venv\Scripts\python.exe -m pip install -r requirements.txt
```

- Claude Code: `claude mcp add -s user school-vibe-guard -e PYTHONIOENCODING=utf-8 -- "$HOME\.claude\mcp-servers\school-vibe-guard-mcp\.venv\Scripts\python.exe" "$HOME\.claude\mcp-servers\school-vibe-guard-mcp\server.py"`
- Gemini CLI: `~/.gemini/settings.json`의 `"mcpServers"`에 `"school-vibe-guard": { "command": "<위 폴더>\\.venv\\Scripts\\python.exe", "args": ["<위 폴더>\\server.py"], "env": { "PYTHONIOENCODING": "utf-8" } }`를 넣는다.
- 새 버전으로 올릴 때(`git pull`)는 바뀐 코드를 다시 검토한다.

## 4. 일하는 방식

- 시킨 곳만, 필요한 만큼만 고친다.
- 자료에 없는 사실 · 날짜 · 숫자는 지어내지 않고 「확인 필요」로 남긴다.
- 지울 때는 되돌릴 수 있게(휴지통 · git 커밋).
- **먼저 사용자에게 묻는 것**: 돈이 드는 일 · 비밀번호 입력 · 개인정보를 바깥으로 보내기 · 영구 삭제 · 남에게 보내는 메시지 · 공개 발행.
