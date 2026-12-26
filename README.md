# khcg
교하성당 클래식기타반 운영
출석부

## 연주 영상 사용법

영상 목록에서 **분류 → 공연 → 연주자**를 선택하거나 곡명으로 검색합니다. **전체 보기**로 조건을 모두 지웁니다. **▶ 재생**은 등록한 OneDrive 또는 Google Drive 주소를 새 탭에서 엽니다. **링크 복사**는 단원용 홈페이지 주소를 복사합니다. 기존 영상은 공연명으로 자동 분류되며 운영자가 **수정 → 영상 분류**에서 직접 바꿀 수 있습니다.

1. 운영자 계정으로 [연주 영상](https://khmass-liturgy.github.io/khcg/?video=)을 엽니다. 편집은 PC의 최신 Chrome 또는 Edge에서 권장합니다.
2. **연주별 영상 편집 → 원본 영상 선택**으로 긴 파일을 엽니다. PC에서 바로 편집할 수 있어 원본을 먼저 업로드할 필요가 없습니다. 원본과 임시 편집본을 담을 여유 공간을 확인합니다.
3. 화면을 보면서 **현재 위치로 시작**, **현재 위치로 끝**을 누르거나 시각을 입력합니다. 예를 들어 1시간 3분 20초는 `01:03:20`입니다.
4. 월례발표회와 발표 순서를 선택해 이름과 곡명을 불러오거나 다른 공연 정보를 직접 적습니다. 캡션은 첫 7초 또는 전체 구간에 새겨집니다. 미리보기 후 **구간 추가**를 누르고 다음 연주도 반복합니다.
5. 개별 내려받기 또는 저장, 전체 일괄 처리를 선택합니다. 같은 탭에서 같은 원본을 다시 선택하면 구간을 불러올 수 있습니다. 편집 완료 전에는 탭과 PC를 닫지 않습니다. 브라우저의 인코더에 따라 MP4 또는 WebM으로 저장합니다.

### 저장소 선택

OneDrive가 1TB라면 원본과 단원용 편집본을 보관하고, 다른 PC에서는 [폴더 선택](https://support.microsoft.com/ko-kr/onedrive/choose-which-onedrive-folders-you-want-to-sync-on-windows-or-macos)에서 영상 폴더를 제외하거나 [공간 확보](https://support.microsoft.com/ko-kr/onedrive/save-disk-space-with-onedrive-files-on-demand-for-windows)를 사용합니다. 동기화가 끝나고 클라우드에서 재생되는지 먼저 확인하세요. 파일을 삭제하면 안 됩니다. 동기화 폴더 없이 작업하려면 편집 구간 옆 **내려받기**로 동기화 폴더 밖에 저장한 뒤 **OneDrive 웹에서 업로드 → 업로드 후 링크 등록**을 사용합니다.

- **OneDrive**가 기본값입니다. 동기화 중인 OneDrive 안에 전용 폴더를 만들고 브라우저에서 그 폴더에만 쓰기를 허용합니다. 원본과 편집본을 구분합니다. 로컬 저장이 완료된 뒤 OneDrive 동기화 상태를 별도로 확인합니다. 파일 탐색기에서 [특정 사용자에게 보기 권한을 주고 링크를 복사](https://support.microsoft.com/en-us/office/share-onedrive-files-and-folders-9fcc2f7d-de0c-4cec-93b0-a82024800c07)하여 편집본 옆의 **링크 등록**에 붙여넣습니다.
- **Google Drive**는 운영자 계정으로 추가 연결합니다. [drive.file 범위](https://developers.google.com/workspace/drive/api/guides/api-specific-auth)로 앱이 만든 영상과 전용 폴더를 관리합니다. **게시** 시 전용 폴더에 승인된 계정의 읽기 권한을 설정하고 편집본을 업로드합니다. [이어 올리기](https://developers.google.com/workspace/drive/api/guides/manage-uploads) 세션은 현재 작업 중 일시적인 통신 오류에 사용합니다. 장시간 작업으로 권한이 만료되면 재연결하고 남은 구간을 저장합니다. 원본 백업은 공유 폴더 밖에 저장합니다.
- **단원 변경 시** Google Drive는 단원 권한 동기화를 실행하고, OneDrive와 직접 등록한 링크는 해당 저장소에서 권한을 갱신합니다. 목록에서 내리기는 홈페이지에서만 적용됩니다. Google Drive 파일을 휴지통으로 옮기는 작업은 별도입니다.
- **용량 관리**는 중복 백업을 피하고 공유용은 720p부터 사용합니다. 1시간 기준 720p 약 1.2GB, 1080p 약 2.3GB입니다. 실제 파일 크기는 내용과 인코더에 따라 달라집니다. 저장 공간 관리에서 큰 파일부터 확인하고 보존할 원본은 별도로 백업합니다.

### OneDrive 링크 자동 등록

1. Windows 개인 OneDrive 바로 아래에 **교하성당 클래식기타반 연주영상** 폴더와 그 안의 **원본**, **편집본** 폴더를 만듭니다. 상위 폴더와 원본은 비공개로 유지하고 편집본만 승인 단원에게 **특정 사용자 · 보기**로 공유합니다. 이 폴더의 영상은 홈페이지에 게시하기 전에도 폴더 접근자가 볼 수 있습니다. 단원 변경 시 공유 대상을 직접 갱신합니다.
2. PC에서 `onedrive-links.ps1`을 실행합니다. 이 PC에는 같은 폴더에 모듈을 준비한 `OneDrive-Links.cmd` 실행 파일이 있습니다. 다른 PC는 PowerShell에서 `Install-Module Microsoft.Graph.Authentication -RequiredVersion 2.42.0 -Scope CurrentUser`로 준비한 뒤 `.\onedrive-links.ps1`을 실행합니다. OneDrive와 같은 개인 계정으로 로그인합니다. 요청하는 [Files.Read](https://learn.microsoft.com/en-us/graph/api/driveitem-list-permissions?view=graph-rest-1.0) 권한은 사용자 파일 전체를 읽을 수 있습니다. 프로그램은 편집본 폴더의 권한 및 파일 정보만 조회하며 동영상 내용과 원본을 읽거나 공유 권한을 변경하지 않습니다.
3. PC Chrome 또는 Edge에서 **동기화 폴더 선택**으로 상위 폴더를 연결합니다. **폴더에 저장 후 링크 자동 등록**을 켜고 게시에 동의한 편집본을 저장합니다. 기존 파일은 저장 공간 관리에서 **자동 등록**으로 선택합니다. PC 프로그램과 연주 영상 탭을 열어 두세요. 등록 대기는 운영자별로 이 브라우저에 저장되며 취소할 수 있습니다. 다시 열면 폴더를 다시 연결합니다.
4. PC 프로그램은 15초마다 목록을 확인하고 변경 시 또는 5분마다 상위 폴더의 `khcg-onedrive-links.json`을 갱신합니다. 폴더에 읽기 공유가 있고 공개·편집 권한이 검출되지 않으며 요청한 파일명과 크기가 일치하면 [OneDrive 파일 보기 주소](https://learn.microsoft.com/en-us/graph/api/resources/driveitem?view=graph-rest-1.0)를 등록합니다. 단원별 권한이나 개별 파일의 별도 공유 설정까지 대조하지 않으므로 운영자가 확인하세요. 연결 프로그램은 Ctrl+C 또는 4시간 후 종료됩니다.
5. **Brave 등 폴더 선택이 없는 경우**에는 **전체 편집본 내려받기**를 누릅니다. 여러 다운로드가 차단되면 만들어진 파일명을 각각 누릅니다. 편집본 폴더로 옮기거나 웹에 올린 뒤 **OneDrive 링크 목록 불러오기**에서 상위 폴더의 JSON을 선택하고 필요한 곡만 등록합니다. PC 프로그램 없이도 각 편집본의 보기 주소를 **공유 링크 등록**에 붙여 넣을 수 있습니다.

### 구현 및 검증

브라우저 편집 모듈은 [Mediabunny](https://mediabunny.dev/guide/converting-media-files) 1.66.8의 배포본을 수정 없이 제공합니다. [MPL 2.0](vendor/mediabunny/LICENSE) · [동일 버전 원본 소스와 배포 파일](https://registry.npmjs.org/mediabunny/-/mediabunny-1.66.8.tgz). 프로젝트에 영상 파일을 커밋하지 않습니다. Node.js 24에서 `node --test test-videos.mjs`로 시각, 링크 검증, 권한 갱신, 분할 업로드 오류 처리와 취소를 검사합니다.
