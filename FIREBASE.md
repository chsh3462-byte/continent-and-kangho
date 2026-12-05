# 멀티플레이 연결과 검증

`continent-and-kangho` 프로젝트의 익명 로그인과 싱가포르(`asia-southeast1`) Realtime Database를 연결했습니다. `src/network/firebase-config.js`에는 웹 앱 공개 설정이 있으며, 현재 `database.rules.json`이 운영 데이터베이스에 게시되어 있습니다. 무료 Spark 요금제를 사용합니다. 웹과 갱신된 Windows 빌드는 입장 시 온라인 연결을 시도하고, 연결에 실패하면 로컬 플레이를 이어갑니다.

2026-12-05 실제 운영 Firebase에서 독립된 두 익명 세션의 기술 피해·자원·쿨타임, 이동, 소환수, 재접속, 듀라한 후방 머리와 호스트 승계를 확인했습니다. 호스트 교체 후 남은 노쿨타임은 약 58초로 유지됐고 JavaScript 오류 및 Firebase 경고가 없었습니다. 합성 전투는 임시 검증 맵에서 수행했으며 검사 후 해당 월드 스냅샷과 접속자를 정리했습니다.

## 운영 연결 재설정

1. Firebase 프로젝트에 웹 앱을 등록합니다.
2. Authentication의 익명 로그인을 활성화합니다.
3. Realtime Database를 생성하고 이 저장소의 **현재** `database.rules.json`을 배포합니다. 이전 규칙은 v3 직업 전투와 호환되지 않습니다.
4. 프로젝트 설정의 웹 앱 공개 설정(`apiKey`, `authDomain`, `projectId`, `appId`)과 실제 데이터베이스의 `databaseURL`을 `src/network/firebase-config.js`에 넣습니다. 서비스 계정 비밀키나 관리자 키는 클라이언트에 넣지 않습니다.
5. 웹과 Windows 패키지를 갱신한 뒤 각기 다른 두 창에서 동일한 대륙으로 입장합니다. ‘온라인 월드’와 접속 인원, 서로의 이동·공격·자원·소환수를 확인합니다.

Firebase CLI로 규칙을 배포할 때는 소유자가 승인한 실제 프로젝트 ID를 명시합니다.

```powershell
firebase deploy --only database --project continent-and-kangho
```

## 동기화 구조

- `silverkeep-v3`, `jade-valley-v3` 맵을 사용해 이전 프로토콜의 접속자와 분리합니다.
- 입장 시 익명 UID, 새 세션 ID, 이름·기본 직업·위치와 기기에 저장된 캐릭터 스냅샷을 등록합니다. 입장 스냅샷은 세션 도중 변경할 수 없습니다.
- 가장 먼저 입장한 접속자가 맵 호스트가 됩니다. 호스트는 자신을 포함한 기사·마법사의 전투 컨트롤러를 실행하며, 다른 접속자는 `skill`, `promote`, `contract`, `loot` 명령만 보냅니다. 기술의 사거리·자원·쿨타임과 전직 조건은 호스트가 재검사합니다.
- 일반 접속자는 월드 결과나 경험치 보상을 직접 쓸 수 없습니다. 입력의 UID, 타입, 슬롯, 시간과 허용 필드를 데이터베이스 규칙으로 검사합니다. 이동 위치는 맵 범위, 이동 속도, 이동 불가 상태와 장애물을 추가로 확인합니다.
- 위치는 최대 150ms, 월드 결과는 약 250ms 간격으로 전송합니다. 자신의 위치는 즉시 예측하고 귀환·부활·잘못된 이동은 호스트 위치로 보정합니다.
- `world/characters`에 자원, 체력, 전직 조건, 정령 유대, 버프·쿨타임·다단 공격·소환수·후방 머리·남은 노쿨타임을 저장합니다. 호스트 교체 시 마지막 스냅샷으로 복원합니다. 공유 몬스터의 상태이상 시간은 접속자 수에 관계없이 한 번만 흐릅니다.
- 전직 메뉴를 열어도 온라인 월드는 멈추지 않습니다. 단절되면 마지막으로 수신한 상태에서 로컬 플레이를 이어가고, 재접속 시 새 세션으로 등록합니다.
- 기사·마법사 외 기본 직업은 기존 기본 전투 프로토콜을 유지합니다. 채팅은 전체·같은 맵·같은 파티 채널로 구분됩니다.

## 신뢰 범위

이 구조는 **플레이어 호스트 기반 협동 플레이**입니다. Firebase 규칙은 일반 접속자의 쓰기 권한을 제한하지만 호스트 자체를 신뢰하며, 캐릭터 최초 상태는 로컬 저장에서 가져옵니다. 전용 서버의 부정행위 방지, 영구 계정·경제·거래·PvP 보안은 구현된 것으로 간주하지 않습니다. 갑작스러운 호스트 종료 시 마지막 전송 이후의 짧은 진행은 손실될 수 있습니다.

## 로컬 검증 재현

운영 프로젝트를 사용하지 않고 `demo-calador-sync`로 검사합니다. Java 21 이상과 Node.js가 필요합니다. `verification/`의 개발 의존성은 게임 실행에 필요하지 않습니다.

1. `verification` 폴더에서 `npm install` 후 `npx playwright install chromium`을 실행합니다.
2. 프로젝트 루트에서 다음 명령으로 로컬 인증·데이터베이스 에뮬레이터를 실행합니다.

```powershell
node verification/node_modules/firebase-tools/lib/bin/firebase.js emulators:start --project demo-calador-sync --only auth,database
```

3. 다른 터미널에서 `node desktop/serve.mjs 4173`을 실행합니다.
4. 프로젝트 루트에서 순서대로 검증합니다.

```powershell
node --test
node --test verification/firebase-rules.mjs
node verification/browser-network.cjs
```

브라우저 검사는 독립된 두 익명 세션, 기술 피해·마나·쿨타임, 이동, 소환수 표시, 듀라한 후방 머리와 호스트 승계를 확인합니다. 로컬 네트워크 권한은 검사 전용 브라우저 컨텍스트에만 부여됩니다. 규칙 검사의 예상된 `permission_denied` 로그는 잘못된 쓰기가 거부됐다는 뜻입니다. 검증은 로컬에서만 수행되며 운영 설정을 자동으로 채우지 않습니다.

참고: [Firebase 읽기·쓰기](https://firebase.google.com/docs/database/web/read-and-write), [규칙 테스트](https://firebase.google.com/docs/rules/unit-tests), [규칙 조건](https://firebase.google.com/docs/database/security/rules-conditions).
