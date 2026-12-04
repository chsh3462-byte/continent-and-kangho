# 멀티플레이 연결

기본 설정으로 실행하면 한 명이 맵의 몬스터와 전투를 시뮬레이션합니다. 온라인 모드에서는 Firebase 익명 인증과 Realtime Database를 사용합니다.

1. Firebase 콘솔에서 프로젝트에 웹 앱을 등록합니다.
2. **Authentication → Sign-in method**에서 **익명** 로그인을 사용 설정합니다.
3. **Realtime Database**를 생성하고 **규칙** 탭에 프로젝트의 `database.rules.json` 내용을 적용합니다.
4. **프로젝트 설정 → 내 앱 → SDK 설정**에서 웹 앱의 구성 객체를 복사해 `src/network/firebase-config.js`의 빈 객체를 교체합니다. `databaseURL`에는 Realtime Database 화면에 표시된 인스턴스 URL을 사용합니다.
5. 웹 페이지를 두 창에 열고 같은 대륙으로 입장합니다. 각 창은 독립적인 익명 세션을 사용합니다. 이동, 지역 채팅, 호스트 창 종료 후의 몬스터 움직임을 확인할 수 있습니다.

## 동기화 방식

- 현재 맵의 `maps/{mapId}/players/{uid}`만 구독합니다. 이동은 좌표를 정수화해 최대 150ms에 한 번 전송하며, 마지막 정지 상태도 반영합니다.
- 서버가 기록한 입장 시간과 UID 순으로 첫 플레이어가 `hostId`를 획득합니다. 서버에 퇴장 처리를 등록한 뒤 입장 정보를 쓰며, 승계자는 마지막 몬스터·드롭 상태를 읽은 뒤 시뮬레이션을 시작합니다. 변경된 개체만 최대 약 초당 4회 전송합니다.
- 전체 채팅은 대륙 간에 전달되고 지역 채팅은 현재 맵에 전달됩니다. 파티 채팅은 같은 맵에서 같은 `partyId`로 입장한 캐릭터가 받습니다. 파티 코드가 없으면 개인 채널을 사용합니다. 구독 시 채널별 최근 30개 메시지를 불러옵니다.
- 일시적인 단절 중에는 싱글 플레이로 전환합니다. 연결이 돌아오면 다시 입장하여 서버의 맵 상태를 받습니다. 초기 접속 실패 시에는 싱글 플레이를 유지하며 다음 입장 때 연결을 다시 시도합니다.

웹 앱 설정에는 Firebase 콘솔에서 제공하는 공개용 설정만 넣습니다. 이 프로토타입에서 맵 호스트는 전투와 보상을 결정할 권한을 가집니다.

[웹 설정](https://firebase.google.com/docs/web/alt-setup) · [실시간 연결과 접속 상태](https://firebase.google.com/docs/database/web/offline-capabilities) · [Realtime Database 보안 규칙](https://firebase.google.com/docs/database/security)
