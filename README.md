# ㈜영재기술 정적 홈페이지 운영 안내

운영 서버에는 정적 파일만 올립니다. 웹서버에서 Node.js나 DB를 운영할 필요가 없습니다. 문의는 Formspree에서 처리합니다. 편집용 PC에서 JSON을 바꾸면 빌드 도구가 회사소개, 제품 목록과 상세, 상담 및 견적문의, 기술지원, 오시는 길 페이지를 생성합니다.

## GitHub Pages 자동 배포

1. [제품 정보](content/products.json)나 [회사 정보](content/site.json)를 수정합니다. 제품 이미지는 [제품_에너팩](제품_에너팩/)에 추가합니다.
2. 변경한 파일을 커밋하고 `main` 브랜치에 푸시합니다. GitHub에서 직접 편집한 경우에도 `main`에 반영되면 배포가 시작됩니다.
3. [GitHub Actions](https://github.com/lkw2222/youngjaetech_v2/actions/workflows/pages.yml)에서 빌드와 배포 결과를 확인합니다. 빌드 도구는 Node.js 22로 실행하며 생성된 `dist/`만 게시합니다.
4. [영재기술 홈페이지](https://lkw2222.github.io/youngjaetech_v2/)에서 변경한 페이지를 확인합니다.

GitHub Pages의 배포 소스는 저장소 Settings → Pages → GitHub Actions입니다. ZIP을 따로 업로드할 필요가 없습니다.

## Nginx 서버에서 Git으로 배포하기

`main`에 푸시하면 GitHub Actions의 `publish-nginx` 작업이 GitHub Pages와 동일한 빌드 결과를 `deploy` 브랜치의 `public/`에 게시합니다. 아래 타이머를 한 번 설치하면 서버가 새 배포본을 자동으로 적용합니다. 공개 저장소이므로 서버에 GitHub 토큰, SSH 키, Node.js가 필요하지 않습니다. 제품과 회사 정보는 계속 `main`에서 수정합니다.

### 최초 연결

서버에서 아래 명령을 실행합니다. Git 저장소는 Nginx 문서 루트 밖에 두고 `public` 폴더만 연결합니다.

```bash
git clone --single-branch --branch deploy https://github.com/lkw2222/youngjaetech_v2.git /var/www/youngjaetech-deploy
ls -l /var/www/youngjaetech-deploy/public/index.html
```

위 명령이 성공했는지 확인합니다. 기존 `/var/www/youngjaetech`가 있다면 이 사이트 전용 디렉터리인지 먼저 확인하고 최초 한 번만 백업합니다. 이미 심볼릭 링크로 연결되어 있다면 아래 초기 설정을 건너뜁니다.

```bash
mv -T /var/www/youngjaetech "/var/www/youngjaetech-backup-$(date +%Y%m%d-%H%M%S)"
```

기존 디렉터리가 없거나 백업을 마쳤으면 연결합니다. 아래 명령은 기존 디렉터리를 덮어쓰지 않습니다.

```bash
ln -sT /var/www/youngjaetech-deploy/public /var/www/youngjaetech
ls -l /var/www/youngjaetech/index.html
```

Nginx 설정의 `root /var/www/youngjaetech;`를 유지합니다. `server_name youngjaetech.kr www.youngjaetech.kr;`를 사용하는 HTTP 설정이 적용돼 있다면 다음과 같이 접속을 확인할 수 있습니다.

```bash
curl -fsS -H 'Host: youngjaetech.kr' http://127.0.0.1/ | grep '<title>'
```

### 자동 업데이트 설정

이미 위 경로로 운영 중이라면 복제나 링크 생성을 반복할 필요가 없습니다. systemd 서버에서 root로 [설치 스크립트](ops/youngjaetech-update.sh)를 받아 내용을 확인한 뒤 실행합니다. 서버에서 GitHub로 HTTPS 접속이 가능해야 합니다.

```bash
curl -fsSL https://raw.githubusercontent.com/lkw2222/youngjaetech_v2/main/ops/youngjaetech-update.sh -o /root/youngjaetech-update.sh
less /root/youngjaetech-update.sh
bash /root/youngjaetech-update.sh install
```

설치 시 최초 업데이트에 성공하면 `youngjaetech-update.timer`가 활성화되고 재부팅 후에도 실행됩니다. 각 확인이 끝난 뒤 약 30초 후에 다시 확인합니다. 푸시부터 실제 반영까지는 GitHub Actions 빌드와 게시 시간, 서버의 확인 대기 시간과 다운로드 시간이 걸립니다. 빌드 결과가 동일하면 새 배포 커밋이 생기지 않습니다.

서비스는 배포 저장소 소유자 권한으로 동작합니다. Nginx와 Certbot 설정은 바꾸지 않습니다. 파일은 기존 경로에서 순차적으로 갱신되므로 큰 배포 도중에는 잠시 이전 파일과 새 파일이 함께 보일 수 있습니다.

```bash
# 다음 확인 시간과 최근 실행 기록
systemctl list-timers --all youngjaetech-update.timer
journalctl -u youngjaetech-update.service -n 20 --no-pager

# 예약 시간 전에 한 번 확인
systemctl start youngjaetech-update.service

# 자동 확인 중지 (현재 사이트 유지)
systemctl disable --now youngjaetech-update.timer

# 자동 확인 재개
systemctl enable --now youngjaetech-update.timer
```

업데이트가 안 되면 [GitHub Actions](https://github.com/lkw2222/youngjaetech_v2/actions)의 `publish-nginx` 결과와 위 로그를 확인하세요. 경로, 원격 저장소, 브랜치가 다르거나 서버에 직접 편집한 파일이 있는 경우에는 자동으로 덮어쓰지 않습니다. 최초 설치가 실패했다면 원인을 해결하고 설치 명령을 다시 실행합니다.

### 타이머를 사용하지 않을 때 수동 업데이트

최초 복제한 계정으로 다음 명령을 실행합니다. Nginx 설정을 바꾸지 않았다면 재시작이나 reload가 필요 없습니다.

```bash
git -C /var/www/youngjaetech-deploy pull --ff-only
```

서버의 배포 파일을 직접 편집하지 마세요. 업데이트가 거부되면 `git -C /var/www/youngjaetech-deploy status`로 변경 내역을 확인합니다. 잘못 배포했다면 `main`에서 해당 변경을 되돌린 뒤 새 빌드가 성공하면 다시 업데이트합니다.

## 일반 웹서버에 수동 배포할 경우

1. [제품 정보](content/products.json) 또는 [회사 정보](content/site.json)를 UTF-8로 수정하고 저장합니다. 새 제품 사진은 [제품_에너팩](제품_에너팩/)에 추가합니다.
2. Windows에서 **배포파일_만들기.cmd**를 더블클릭합니다. 편집용 PC에는 Node.js 22.13 이상과 npm이 필요합니다. 필요한 패키지가 없으면 첫 실행 때 인터넷을 통해 설치합니다.
3. 화면에 `Ready`가 표시되면 새로 만들어진 **youngjaetech.zip**을 사용합니다. 오류가 표시되면 이전 ZIP을 배포하지 말고 메시지에 나온 항목을 수정한 뒤 다시 실행합니다.
4. ZIP을 풀어 **내용물**을 웹사이트 전용 루트에 배포합니다. [dist](dist/)의 내용물을 직접 업로드해도 됩니다. 기존 버전을 백업하고 새 배포본으로 교체하세요. 파일만 덮어쓰면 삭제한 제품의 이전 주소가 남을 수 있습니다. 다른 서비스와 공유하는 폴더는 통째로 교체하지 마세요.
5. 메인과 수정한 페이지를 확인합니다. 캐시가 남아 있다면 새로고침하고 웹서버나 CDN 캐시도 확인합니다.

빌드한 페이지의 내부 링크는 상대 경로이므로 도메인 루트와 하위 폴더 모두에 배포할 수 있습니다. 각 디렉터리의 기본 문서는 `index.html`입니다. JSON은 빌드할 때 HTML에 반영하므로 서버의 JSON만 바꿔서는 변경 사항이 적용되지 않습니다.

## 제품 추가와 수정

[content/products.json](content/products.json)의 `products` 배열 안에 기존 항목을 복사한 뒤 수정합니다. 항목 사이는 쉼표로 구분하며 마지막 항목 뒤에는 쉼표를 붙이지 않습니다. 아래는 기존 제품 한 건의 예시입니다.

```json
{
  "slug": "aluminium-jack",
  "category": "cylinder",
  "title": "알루미늄 유압잭",
  "model": "Aluminium Jack",
  "description": "장비를 자주 옮기는 현장에서 쓰기 좋은 가벼운 알루미늄 유압잭입니다.",
  "thumb": "aluminium-jack-t.png",
  "details": ["aluminium-jack-d1.png"],
  "featured": true,
  "visible": true
}
```

| 항목 | 관리 방법 |
| --- | --- |
| slug | 주소에 쓰는 고유 코드. 영문 소문자와 숫자, 단어 사이 하이픈을 씁니다. 기존 코드 변경 시 상세 주소가 바뀝니다. |
| category | 파일 위쪽 categories에 등록한 분류 코드. 현재 cylinder, pump, component, press, puller, tool, bolting이 있습니다. 분류를 추가하면 상단 제품소개 메뉴와 제품 필터, 견적문의 목록에 함께 반영됩니다. 메뉴의 제품 수는 공개된 제품만 집계합니다. |
| title, model, description | 한글 제품명, 시리즈·모델, 상세 설명입니다. |
| thumb, details | 제품_에너팩 폴더 안의 대표 이미지 한 장과 순서대로 표시할 상세 이미지 목록입니다. PNG, JPG, JPEG, WebP를 지원합니다. 파일명에 경로를 넣지 마세요. 상세 이미지가 없으면 []를 씁니다. |
| fillThumb | true면 목록과 상세에서 사진 주변의 여백을 없앱니다. 배경이 있는 제품 사진에 사용합니다. |
| featured | true면 메인에 표시합니다. 아무것도 지정하지 않으면 공개 제품 중 앞 3개를 표시합니다. |
| featuredImage | 메인에 따로 표시할 현장 사진 파일명입니다. 제품_에너팩 폴더에 가로형 이미지를 넣습니다. 생략하면 thumb를 사용합니다. |
| visible | false면 목록, 상세, 메인과 견적 선택에서 제외합니다. 생략하면 공개합니다. |
| keywords | 추가 검색어를 공백으로 구분한 문자열입니다. 선택 항목입니다. |
| catalogTitle | 여러 장의 문서를 썸네일 목록으로 보여 줄 때 쓰는 제목입니다. 선택 항목입니다. |
| catalogPdf | 원본 카탈로그 다운로드용 PDF 파일명입니다. 예를 들어 `제품_에너팩/xc-pump.pdf`를 넣고 `"catalogPdf": "xc-pump.pdf"`로 지정합니다. 생략하면 다운로드 버튼이 표시되지 않습니다. |

제품 순서는 배열 순서입니다. 원본 `제품_에너팩/enerpac.json`은 보관용이며 수정할 필요가 없습니다. 원본 중 SG 풀러 도면인 torque-wrench-d1.png는 SG 자료로 연결했습니다.

스캔 카탈로그는 페이지별 WebP 파일로 저장해 `details`에 순서대로 넣고 `catalogTitle`을 지정합니다. 예를 들어 XC 펌프는 `xc-pump-catalog-1.webp`와 `xc-pump-catalog-2.webp`를 사용합니다. 빌드할 때 작은 미리보기가 생성되며, 방문자가 자료를 열면 확대용 이미지를 불러옵니다.

`catalogPdf`에는 경로 없이 파일명만 입력합니다. 영문, 숫자, 한글, 공백, 하이픈, 밑줄과 마침표를 사용할 수 있습니다. 빌드하면 원본이 `dist/catalogs/<slug>.pdf`로 복사되고 버튼에 용량이 표시됩니다. 미리보기 없이 PDF만 제공하려면 `details`에 `[]`를 입력합니다. PDF를 교체할 때 미리보기 이미지도 함께 갱신해 주세요.

## 회사 정보와 문의

[content/site.json](content/site.json)의 company에서 대표자, 연락처, 주소, 문의 이메일을 관리합니다. home은 메인 문구, about은 인사말과 대리점 안내, services는 기술지원 목록입니다. 줄을 나눌 때는 `\n`을 입력합니다. 기존 3개 슬라이드의 image 값과 순서는 유지하세요. 메인 이미지 파일은 assets 폴더의 hero.png, company.png, service.png입니다. 주소가 바뀌면 지도 검색 링크는 자동으로 바뀌지만 약도 파일 assets/map.svg와 설명 mapAlt는 직접 수정하세요.

견적 문의는 고객의 브라우저에서 Formspree로 직접 전송합니다. [content/site.json](content/site.json)의 `formspreeId`는 현재 `mvkrkzwb`입니다. 폼을 바꾸려면 ID만 교체하고 다시 빌드하세요. 공개 폼 ID만 사용하며 API 키나 계정 비밀번호를 입력하지 마세요.

접수 내역과 알림 수신처는 Formspree 대시보드에서 관리합니다. 홈페이지에 표시하는 company.email을 바꿔도 Formspree 수신처는 바뀌지 않습니다. 도면과 사진은 별도 이메일로 안내합니다. 사이트에 콘텐츠 보안 정책(CSP)을 설정했다면 connect-src와 form-action에서 https://formspree.io를 허용하세요.

## 편집 PC에서 확인하기

- `npm ci`로 개발 도구를 설치합니다.
- `npm run dev`는 정적 파일을 생성하고 [로컬 미리보기](http://127.0.0.1:3000/)를 엽니다. 서버 종료는 Ctrl+C입니다.
- `npm run build`로 dist를 다시 생성합니다. dist 안의 파일을 직접 편집하면 다음 빌드 때 덮어쓰거나 정리합니다.
- `npm test`는 빌드 후 설치된 Chrome에서 페이지 연결, 검색, 모바일 화면, 자료 확대와 Formspree 전송 흐름을 검사합니다. 테스트에서 외부 요청을 가로채므로 실제 문의가 접수되지 않습니다.
- 현재 YJ 심벌은 새 시안이고 메인 연출 이미지는 AI로 제작했습니다. 공개 전에 기존 홈페이지 하단 기준의 대표자와 연락처, 대리점 정보가 맞는지 확인하세요.
