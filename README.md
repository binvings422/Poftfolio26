# Yeobin Portfolio

빌드 도구 없는 정적 사이트입니다 (HTML/CSS/JS).

## 파일 구조
- `index.html` : 지금은 티저 페이지 (assets/teaser.css, assets/teaser.js). 오픈할 때 이 파일을 지우고 portfolio.html 을 index.html 로 바꾸고, 링크의 portfolio.html 을 ./ 로 되돌리면 됩니다.
- `portfolio.html` : 포트폴리오 메인 (작업 목록, 카테고리 필터, About, Contact)
- `project.html` : 작업 상세 페이지 (`project.html#arka` 형식)
- `assets/projects.js` : **작업 데이터. 작업 추가·수정은 이 파일만 고치면 됩니다.**
- `assets/style.css` : 색, 글꼴, 레이아웃
- `assets/main.js`, `assets/project.js` : 목록·필터·상세 페이지 동작
- 이미지는 `assets/img/작업id/` 폴더에 넣고 `cover`, `images`에 경로를 적으세요.

## 내 컴퓨터에서 보기
폴더에서 `python3 -m http.server` 실행 후 http://localhost:8000 접속
(또는 VS Code의 Live Server 확장)

## GitHub Pages로 무료 배포
1. GitHub에서 새 저장소 만들기 (예: `portfolio`, Public)
2. 이 폴더의 파일을 모두 올리기
3. 저장소 Settings → Pages → Branch: `main` / `(root)` → Save
4. 1–2분 뒤 `https://아이디.github.io/portfolio/` 에서 확인
5. 개인 도메인은 Settings → Pages → Custom domain에서 연결

## 도메인 연결 (yeobinjeong.com, 가비아 → GitHub Pages)
이 폴더의 `CNAME` 파일에 도메인이 적혀 있어야 합니다 (이미 들어 있음).
1. GitHub 저장소 Settings → Pages → Custom domain에 `yeobinjeong.com` 입력 → Save
2. 가비아: My가비아 → 서비스 관리 → 도메인 → yeobinjeong.com의 [관리] → DNS 정보 → DNS 설정(레코드 수정)
3. 아래 레코드 추가 (기존 @ A 레코드나 www 레코드가 있으면 삭제)
   - 타입 A, 호스트 @, 값 185.199.108.153
   - 타입 A, 호스트 @, 값 185.199.109.153
   - 타입 A, 호스트 @, 값 185.199.110.153
   - 타입 A, 호스트 @, 값 185.199.111.153
   - 타입 CNAME, 호스트 www, 값 깃허브아이디.github.io.
4. 반영까지 수십 분~하루. 이후 Settings → Pages에서 Enforce HTTPS 체크
