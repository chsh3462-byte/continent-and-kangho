# 칼라도르 0.4.0

모험가로 시작해 8개 권역의 사냥터 36곳과 전직 거점 13곳을 여행하는 2.5D 픽셀 턴제 RPG입니다. 기사 계열 18개 직업은 직업 기술과 궁극기를 사용하고, 마법사 계열은 9개 학파의 마법 450종을 습득하고 편성합니다.

[브라우저에서 바로 플레이](https://chsh3462-byte.github.io/continent-and-kangho/calador/) · [Windows x64 다운로드](https://chsh3462-byte.github.io/continent-and-kangho/calador/downloads/Calador-0.4.0-Windows-x64.zip)

## 첫 전직

마법사가 되려면 마법 학원에서 **거점 의뢰 → 기초 마법 입문 의뢰 수락**을 선택하세요. **사냥터 → 1-1 아르카디아 외곽 초원 → 일반 사냥**에서 연습 마력탄을 세 번 적중하고 학원에 보고하세요. Lv.4부터 1-3 지하 서고에 입장할 수 있습니다. 필드 보스인 시험관 그리모어(Lv.12)를 쓰러뜨린 뒤 학원에서 전직하세요.

기사는 **대륙 지도 → 기사 사관학교**에서 토벌 의뢰를 받아 몬스터 3마리를 처치하세요. Lv.4부터 1-2 사관학교 훈련장의 수석 교관 가렌(Lv.10)에 도전할 수 있습니다. **전직 수첩**에서 현재 조건과 다음 전직 거점을 확인할 수 있습니다.

## 사냥과 성장

사냥터 화면에서 권장 레벨, 출현 종족과 몬스터, 보스 패턴, 드랍 마도서 티어를 확인하고 일반·정예·보스 전투를 선택합니다. 적이 여럿이면 전열·후열에서 대상을 선택하고 공격·방어·기술·마법·궁극기 중 하나를 사용하세요. 승리 후 거점으로 돌아오면 경험치와 스탯 경험치, 적이 떨어뜨린 전리품이 기기에 저장됩니다.

2-5 게헨나 관문에는 마족만 출현합니다. 3-3 이그니라크와의 전투에서는 토벌과 계약을 선택할 수 있습니다. 7-2 리치의 회랑에서는 몬스터 등급에 따라 리치 전직 조건이 다르게 누적됩니다. 히든 전직과 Lv.150을 달성하면 아비소스에 입장해 스탯 Lv.200까지 성장할 수 있습니다.

마법 학원과 **전리품** 메뉴에서 마도서를 습득하세요. 전투 전 편성은 직업 단계에 따라 2→3→4→5칸으로 확장됩니다. 정령술사는 2차에 머물며 일반 3칸과 계약 정령 전용 2칸을 사용합니다.

## 실행과 저장

Windows x64에서 ZIP 전체를 풀고 **Calador.exe**를 실행하세요. Microsoft Edge WebView2 Runtime과 .NET Framework 4.6.2 이상이 설치된 PC에서는 인터넷 연결 없이 실행할 수 있습니다. 웹판은 브라우저, Windows판은 사용자 로컬 앱 데이터에 진행을 저장합니다. 턴제 캠페인은 싱글플레이입니다. [기존 온라인 월드](https://chsh3462-byte.github.io/continent-and-kangho/)

## 개발과 데이터

웹 진입점은 `index.html`입니다. 정적 서버로 게임 폴더를 제공하거나 브라우저로 파일을 열 수 있습니다. Windows에서는 PowerShell로 `desktop/build.ps1`을 실행하면 WebView2 SDK를 받아 실행 폴더와 다운로드 ZIP을 만듭니다. 로컬 SDK는 `-SdkPath`로 지정합니다.

월드 데이터는 [world.json](game/world/world.json), 자료형은 [world.d.ts](game/world/world.d.ts)에 있습니다. `node game/world/generate.cjs --check`로 정적 데이터와 게임용 번들이 일치하는지 검사합니다. 기획서에서 이름이 비어 있던 세 구역에는 4-5 정령왕의 황혼 숲, 5-4 별빛 도서회랑, 7-4 성국 원정대의 봉인 예배당을 추가했습니다.

```sh
node --test tests/campaign.test.cjs tests/spells.test.cjs tests/combat.cjs tests/world-ai.cjs tests/world-art.test.cjs tests/world-runtime.test.cjs
```
