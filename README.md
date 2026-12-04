# 대륙과 강호

[기사 전직 시험장](https://chsh3462-byte.github.io/continent-and-kangho/?trial=knight)은 별도 싱글 플레이 캐릭터로 진행합니다. 모의 훈련에서 퀘스트와 보스전을 단축하고, 전직 후 필드로 나가 전투할 수 있습니다. 원표의 본문 기준으로 정규 16종과 히든 2종을 수록했습니다. 수치가 지정되지 않은 마기 흡수와 흡혈의 시험 기준은 각각 3회와 5회입니다.

[브라우저에서 플레이](https://chsh3462-byte.github.io/continent-and-kangho/) · [웹 배포 저장소](https://github.com/chsh3462-byte/continent-and-kangho)

서양의 은빛 성채와 동방의 청죽골을 무대로 하는 2.5D MMORPG 프로토타입입니다. HTML5 Canvas와 JavaScript ES 모듈로 동작합니다. 타일, 식생, 건물, 캐릭터, 몬스터, 초상화, 아이콘과 전투 이펙트를 코드로 그립니다.

## 칼라도르 기사 전투 시험

**전투 시뮬레이터**에서 기사 계열 18종 중 하나와 훈련 대상을 고릅니다. **교전 시작**은 대상의 반격을 켭니다. 스킬 버튼 또는 숫자키로 공격하고, 전투 기록과 양쪽 체력 게이지에서 결과를 확인하세요. 모션 목록의 **재생**으로는 자원을 쓰지 않고 동작만 볼 수 있습니다. **필드에서 전투**를 누르면 같은 기사로 직접 이동하고 사냥할 수 있습니다.

- 성기사는 **기도**로 신성력을 얻습니다. 드래곤 나이트는 토벌과 계약을 바꾸어 두 궁극기를 시험할 수 있습니다.
- 데스나이트는 영혼 강탈로 얻은 임시 스탯이 중첩량에 따라 더 빨리 줄어듭니다. 듀라한은 두 번째 부활 직후 60초간 스킬을 연속으로 쓰며, 이 단계에서는 **피격 부위 → 후방 머리**로 피해를 시험합니다.
- 일반 전직 레벨은 최대 150, 시험용 스탯 레벨은 최대 200으로 설정했습니다. 히든 전직은 달성 당시 레벨을 고정합니다. 정규·히든 전직 탭에서는 선행 조건을 한 단계씩 진행할 수 있습니다.

| 모듈 | 담당 기능 |
| --- | --- |
| `knightJobsData.js`, `JobConditionChecker.js` | 직업별 자원, 계수, 전직 조건과 누적 기록 |
| `CombatStatEngine.js` | 성장치와 버프를 합산한 후 방어 관통, 방어력, 치명타, 피해 경감, 보호막 순으로 타격 계산 |
| `SkillAndPhaseController.js`, `KnightField.js` | 자원 소모, 스킬·궁극기, 부활 단계, 필드 및 시험 대상의 상태 갱신 |
| `knightVisualSpecs.js`, `KnightSprite.js`, `CharacterAnimator.js` | 18종 외형, 방향별 도트 장비, 스킬 준비·타격·회복 동작과 효과 |
| `KnightCombatPreview.js`, `KnightPreviewStage.js` | 직업·분기·단계 선택, 모션 재생, 실시간 능력치와 전투 기록 |

개발 검증은 프로젝트 루트에서 `node --test`로 실행합니다.

## Windows에서 플레이

[Windows x64 다운로드](https://github.com/chsh3462-byte/continent-and-kangho/releases/tag/v0.2.0-calador)에서 ZIP을 받아 전체를 압축 해제하세요.

`build/TwoRealms-win-x64/TwoRealms.exe`를 실행합니다. 다른 PC로 옮길 때는 `TwoRealms-win-x64` 폴더를 통째로 복사하세요. Electron과 필요한 런타임이 폴더에 포함되어 있습니다.

## 웹에서 플레이

Node.js가 설치되어 있으면 프로젝트 폴더에서 아래 명령을 실행하고 출력된 주소를 엽니다. 기본 포트는 4173이며 명령 끝에 다른 포트 번호를 붙일 수 있습니다.

```powershell
node desktop/serve.mjs
```

웹 버전은 HTTP 또는 HTTPS로 엽니다. GitHub Pages에는 `build/TwoRealms-pages.zip`을 풀어 `index.html`, `style.css`, `src/`가 배포 루트에 오도록 올립니다. 모든 게임 모듈은 상대 경로를 사용합니다.

## 캐릭터와 조작

첫 실행은 아르카디아의 기사 ‘여행자’로 시작합니다. 상단 **캐릭터 생성**에서 대륙, 직업, 이름을 고르면 해당 거점에서 시작합니다. 기존 이름과 직업을 다시 선택하면 이 기기에 저장한 레벨, 경험치, 자원, 금화, 물약을 이어받습니다. 채팅창의 전체 탭에서 모든 수신 채널을 봅니다. 파티 채팅에 참여하려면 같은 맵에서 동일한 파티 코드로 입장하세요.

| 조작 | 기능 |
| --- | --- |
| 방향키, WASD, 지면 클릭 | 이동. 클릭한 위치까지 장애물을 돌아갑니다. |
| 몬스터 클릭, 스페이스 | 대상 추적과 기본 공격 |
| 필드에서 Tab | 대상 전환 |
| 1 ~ 6 | 기본 공격과 직업 기술 |
| 7, 8 | 기력 집중, 거점 귀환 |
| 9, 0 | 체력 및 마나·내공 물약 |
| R | 자동 사냥 전환. 몬스터 처치 후 근처 드롭을 회수합니다. |
| Enter | 채팅 입력 및 전송 |
| H | 조작 안내 |

체력이 0이 되면 거점에서 부활합니다. 퀵슬롯에 마우스를 올려 스킬 이름과 자원 소모, 재사용 시간을 확인할 수 있습니다.

## 멀티플레이

기본값은 오프라인 싱글 플레이입니다. [Firebase 연결 안내](FIREBASE.md)에 따라 익명 인증과 데이터베이스 규칙을 설정하고 `src/network/firebase-config.js`에 웹 앱 구성값을 입력하면 다음 입장부터 온라인 모드를 사용합니다. 설정 변경을 데스크톱 배포본에도 적용하려면 다시 빌드하세요.

## 주요 소스

| 파일 | 담당 기능 |
| --- | --- |
| `index.html`, `style.css` | 전체 화면 HUD, 채팅, 생성 모달과 반응형 배치 |
| `src/graphics/PixelGenerator.js` | 두 대륙의 오프스크린 캔버스 타일, 직업·몬스터 8방향 스프라이트 캐시 |
| `src/graphics/WorldMap.js` | 시드 기반 맵, 마을·사냥터, 수면, 장애물과 미니맵 |
| `src/core/GameEngine.js` | 60Hz 고정 시뮬레이션, 전투, AI, 드롭·획득과 레벨업 |
| `src/core/FieldRenderer.js`, `Navigation.js`, `Classes.js` | Y 정렬 및 말풍선, 경로 탐색, 직업·스킬 수치 |
| `src/network/FirebaseSync.js` | 맵 구독, 이동 스로틀, 호스트 선출·승계, 채팅과 오프라인 폴백 |
| `src/main.js` | 캐릭터 선택, 단축키, HUD, 채팅, 기기별 진행 저장 |

## Windows 재빌드

PowerShell에서 아래 명령을 실행합니다. 스크립트가 Electron 공식 Windows x64 바이너리를 내려받고 SHA-256을 검사한 뒤 게임 파일을 패키징합니다. 출력 경로에는 새 폴더 이름을 사용하세요.

```powershell
powershell -ExecutionPolicy Bypass -File desktop/build-win.ps1 -OutputDirectory build/TwoRealms-new
```

[Electron 패키징 문서](https://www.electronjs.org/docs/latest/tutorial/application-distribution)
