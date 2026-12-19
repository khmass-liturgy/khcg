# 단원 승인 신청 알림

farm-pro의 알리고 등록 서버에서 `khcg-sms.service`가 실행됩니다. 운영자 브라우저가 닫혀 있어도 동작하며 기존 문자 서버와 별도 프로세스입니다. 외부에서 접속할 포트가 없습니다. 운영 서버에서 확인한 Node.js 버전은 20.20.2입니다.

1. Firebase 프로젝트 `khmasscg`에서 이 작업자만 사용하는 전용 이메일/비밀번호 계정을 생성합니다. 신뢰할 수 있는 관리자 환경에서 Firebase Admin SDK의 `setCustomUserClaims(uid, { khcg_sms: true })`로 전용 계정에만 권한을 줍니다. 운영자 Google 계정이나 단원 계정을 사용하지 않습니다. 이 계정은 알림 대기 경로만 읽고 처리할 수 있습니다.
2. 서버의 `/etc/khcg-sms.env`에 `KHCG_FIREBASE_API_KEY`, `KHCG_WORKER_EMAIL`, `KHCG_WORKER_PASSWORD`를 설정합니다. 기존 `/etc/sms-relay.env`의 `ALIGO_USER_ID`, `ALIGO_API_KEY`, `ALIGO_SENDER`를 함께 사용합니다. 두 파일 모두 root 전용(600)입니다. 서비스의 `KHCG_ADMIN_PHONE=@sender`는 등록 발신번호를 수신번호로도 사용한다는 뜻입니다. 발신번호 변경 후 작업자를 재시작하면 수신번호도 바뀝니다.
3. 같은 환경에서 `node /opt/khcg-sms/worker.cjs --test`로 알리고 비과금 테스트를, `--check`로 대기 건수를 확인합니다. 두 명령 모두 대기 기록을 변경하지 않습니다.
4. `sms/worker.cjs`는 `/opt/khcg-sms/worker.cjs`에, 서비스 파일은 `/etc/systemd/system/khcg-sms.service`에 설치합니다. `systemctl daemon-reload`와 `systemctl enable --now khcg-sms.service`로 자동 실행을 설정합니다. 승인 신청이 저장되면 15초 간격으로 한 건씩 처리합니다. SMS 비용은 알리고 계정에서 차감됩니다.

`gyoha-guitar-sms/{uid}`에는 이름, 연락처, 이메일 없이 신청 시각만 기록합니다. 발송 직전에 조건부 쓰기로 시각의 부호를 변경합니다. 다른 작업자가 먼저 처리했거나 새 신청으로 바뀌었다면 건너뜁니다. 알리고가 접수하면 해당 기록만 지우고, 명시적으로 거절하면 해당 건만 15분 뒤에 다시 시도합니다. 통신 중단 등으로 접수 여부가 불명확하면 음수 상태를 유지합니다. 이 경우 알리고 발송 내역을 확인하고 미접수일 때만 동일 시각의 양수로 복구합니다. 사이트에서 승인이나 거절을 먼저 처리하면 남은 알림을 정리합니다. 실제 수신 여부는 알리고 발송 내역에서 확인합니다.

승인 완료 문자는 `gyoha-guitar-approved-sms/{uid}`에서 별도로 처리합니다. 운영자가 대기 중인 신청을 승인할 때만 해당 신청 시각과 휴대폰 번호가 함께 저장됩니다. 승인된 신청서에는 번호가 남지 않습니다. 발송 직전에 같은 신청이 아직 승인 상태인지 Firebase 규칙으로 확인합니다. 알리고 접수 후에는 수신번호가 든 대기 항목을 삭제합니다. 거절·승인 취소로는 새 문자가 만들어지지 않습니다. 이미 알리고가 접수한 문자는 취소할 수 없습니다.

`--check`는 두 목록의 건수만 확인하고 `--test-approval`은 운영자 번호에 승인 문구를 비과금 테스트합니다. 모의 테스트는 `node test-sms.cjs`로 실행합니다. 실제 발송이나 외부 통신은 없습니다.
