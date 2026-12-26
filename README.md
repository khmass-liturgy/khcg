# khcg
교하성당 클래식기타반 운영
출석부

## 연주 영상 사용법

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

### 구현 및 검증

브라우저 편집 모듈은 [Mediabunny](https://mediabunny.dev/guide/converting-media-files) 1.66.8의 배포본을 수정 없이 제공합니다. [MPL 2.0](vendor/mediabunny/LICENSE) · [동일 버전 원본 소스와 배포 파일](https://registry.npmjs.org/mediabunny/-/mediabunny-1.66.8.tgz). 프로젝트에 영상 파일을 커밋하지 않습니다. Node.js 24에서 `node --test test-videos.mjs`로 시각, 링크 검증, 권한 갱신, 분할 업로드 오류 처리와 취소를 검사합니다.
