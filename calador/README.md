# 칼라도르 0.3.0

모험가로 시작해 칼라도르의 13개 거점을 여행하는 2.5D 픽셀 턴제 RPG입니다. 기사 계열 18개 직업은 고정 기술과 궁극기를 사용합니다. 마법사 계열은 영구 습득한 9계열 마법 450종 중 현재 전직 단계에 맞는 주문을 편성합니다.

[웹에서 플레이](https://chsh3462-byte.github.io/continent-and-kangho/calador/) · [Windows x64 다운로드](https://chsh3462-byte.github.io/continent-and-kangho/calador/downloads/Calador-0.3.0-Windows-x64.zip)

## 모험 시작

마법 학원에서 **거점 의뢰 → 기초 마법 입문 의뢰 수락**을 선택하세요. 전투에서 기초 마력탄을 3회 적중하고 Lv.4에 학원에 보고하면 마법사로 전직할 수 있습니다. 기사가 되려면 대륙 지도에서 기사 사관학교로 이동해 토벌 의뢰를 받으세요.

학원에서 마도서를 열면 요구 레벨과 전직 조건을 만족하는 마법을 배울 수 있습니다. 보스 토벌과 정령 계약으로도 마법을 얻습니다. 전투 전 편성은 2→3→4→5칸으로 확장됩니다. 정령술사는 2차에 머물며 일반 3칸과 계약 정령 전용 2칸을 사용합니다.

전투는 행동을 선택할 때 진행됩니다. 적이 여럿이면 먼저 대상을 고르세요. 방어, 직업 기술, 일반 공격, 마법 또는 충전된 궁극기를 선택합니다. 거점으로 돌아오면 승리 보상과 의뢰 진행도가 기기에 저장됩니다.

## Windows 실행

Windows x64에서 ZIP 전체를 풀고 Calador.exe를 실행하세요. Microsoft Edge WebView2 Runtime과 .NET Framework 4.6.2 이상을 사용합니다. 게임 파일을 함께 배포하므로 런타임이 설치된 PC에서는 인터넷 연결 없이 플레이할 수 있습니다.

웹판은 해당 브라우저의 사이트 저장소, Windows판은 사용자 로컬 앱 데이터에 저장합니다. 이번 턴제 캠페인은 싱글플레이이며 브라우저·PC 사이의 세이브는 독립적입니다. 기존 온라인 월드는 [대륙과 강호](https://chsh3462-byte.github.io/continent-and-kangho/)에서 열 수 있습니다.

## 개발

index.html이 웹 진입점이며 게임 코드는 game 폴더에 있습니다. 정적 서버로 이 디렉터리를 제공하거나 index.html을 브라우저에서 열어 로컬 플레이할 수 있습니다. Windows에서는 PowerShell 7로 desktop/build.ps1을 실행하면 고정 버전 WebView2 SDK를 가져와 실행 폴더와 다운로드 ZIP을 생성합니다. 이미 받은 SDK는 -SdkPath로 지정할 수 있습니다.

Node.js에서 `node --test tests/campaign.test.cjs tests/combat.cjs tests/spells.test.cjs`로 전직·전투·마도서 시뮬레이션을 실행합니다.
