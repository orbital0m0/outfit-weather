# 그날의 옷 (가칭)

그날 외출 구간별 날씨와 옷차림, 체감(더움·추움)을 기록해 두고,
비슷한 날씨가 오면 그때 무엇을 입었고 어땠는지 다시 보여주는 앱입니다.
하루 루틴 체크, 주간 할 일, 지출 기록도 함께 관리합니다.

- 1차 목표: 개인용으로 안드로이드(Chrome PWA)에서 테스트
- 기능 명세: claude.ai의 "날씨 옷차림 기록 앱 — 기능 명세서 (MVP)" 문서 참고

## 기술 스택

| 영역 | 선택 |
| --- | --- |
| 프론트 | React + TypeScript + Vite, PWA (vite-plugin-pwa) |
| 기기 저장 | IndexedDB (Dexie.js) — 막히면 메모리 저장으로 대체 |
| 날씨 | Open-Meteo (앱에서 직접 호출, API 키 없음) — 실패 시 샘플 날씨 |
| 알림 (예정) | Vercel 크론(하루 1회) + 서버리스 함수 + web-push, Upstash Redis |

## 실행

```bash
npm install
npm run dev            # 개발 서버
npm run build          # 배포용 PWA 빌드 → dist/
npm run build:preview  # 단일 HTML 미리보기 빌드 → dist-preview/
```

## 일터 (요일·시간별 하루 구간)
설정 > 일터에 일하는 곳을 여러 개 넣을 수 있다 (투잡·알바·재택). `src/lib/record.ts`의 `workplacesOn` / `workSegments`.

- 그날 요일에 맞는 일터를 시간순으로 줄 세워 **출근길 → 일터(실내) → 점심 → 이동 → 다음 일터 → 퇴근길**을 만든다.
- 점심은 점심 시간을 통째로 끼고 일하는 곳에서 하루 한 번. 재택이면 오가는 길이 없다.
- 일터가 없는 날은 쉬는 날. 공휴일엔 "공휴일에도 일해요"인 곳만.
- 예전 설정(평일 시간·출퇴근 경로)은 일터 하나(사무실, 월~금)로 자동으로 바꿔 쓴다.
- 비슷한 날 비교는 같은 종류 구간 중 **시작 시간이 가장 가까운 것**끼리 짝짓는다.

## 토스 버전 (옷차림만, 플래너 스킨)
같은 코드에서 빌드 모드로 나눈다. `src/lib/flavor.ts`의 `TOSS`가 기준.

- 화면: 오늘·기록·돌아보기·설정 4탭. 루틴·할 일·지출은 빠진다.
- 디자인: `src/diary.css` (모눈 종이, 세리프 날짜, 시간 눈금 형광펜 막대, 하트 체크, 미니 달력, 월 인덱스 탭 `Planner.tsx`, 날씨·체감 색 점 `Sticker.tsx`). 다이어리 색 4가지. 라이트 고정.
- 글꼴: Cormorant Garamond(날짜·숫자) + 고운돋움(본문) — 모두 OFL, `@fontsource`로 앱에 묶음.
- 저장소: IndexedDB `outfit-weather-toss` (개인용과 따로).

```bash
npm run dev:toss            # 토스 버전 개발 서버
npm run build:toss-preview  # 토스 버전 단일 HTML 미리보기
npm run build               # 개인용(dist/) + 토스 버전(dist/toss/) 함께 빌드
```

배포 주소: 개인용 `/`, 토스 버전 `/toss/`

### 앱인토스 번들
```bash
npm run build:ait   # dist-ait/ 빌드 → <appName>.ait 생성 → 콘솔 '앱 출시'에 업로드
```
- 설정: `apps-in-toss.config.ts` (appName은 콘솔 앱 이름과 같아야 함, 카메라·사진 권한, 당겨서 새로고침 끔)
- SDK: `@apps-in-toss/web-framework` 3.x. 토스 기능은 `src/lib/tossBridge.ts`에만 있고 이 빌드에서만 불러온다.
- 뒤로가기: 지나온 탭으로 돌아가고, 오늘 화면에서 누르면 미니앱을 닫는다.
- 확인할 것: 앱을 껐다 켜거나 새 번들을 올린 뒤에도 기록(IndexedDB)이 남는지. SDK에 Origin이 바뀔 때 쓰는 `Migration.getOriginStorage()`가 있다.

## Vercel 배포

1. Vercel에서 **Add New → Project → Import Git Repository**로 이 저장소 선택
2. Framework Preset: **Vite** (자동 인식), Build Command `npm run build`, Output `dist`
3. 배포된 주소를 안드로이드 Chrome에서 열고 **홈 화면에 추가**

## 폴더 구조

```
src/
  types.ts               명세의 데이터 모델
  lib/
    constants.ts         체감 단계, 옷 태그, 구간 프리셋
    dates.ts             날짜 유틸, 주말·공휴일 판정 (2026 예시 목록)
    weather.ts           Open-Meteo 조회, 샘플 날씨, 구간 날씨 계산
    db.ts                IndexedDB 저장소
    record.ts            기록 초안 생성, 검증
    photo.ts             사진 리사이즈 (긴 변 1080px)
    dongs.ts             동 이름 검색 (src/data/dongs.json)
    match.ts             비슷한 날 찾기(거리 점수)와 조언 문구
    draft.ts             아침 체크리스트 ↔ 저녁 기록 변환
    guide.ts             기온별 일반 옷차림 가이드
    life.ts              기본 루틴 목록, 주·월 계산, 지출 분류
    feel.ts              환경별 개인 체감 (밖 보정값, 지하철·버스 경향, 사무실 경향)
  components/
    HomeScreen.tsx       오늘 (예보, 비슷한 날 카드, 루틴, 지출)
    FeelCard.tsx         내 체감 카드 (밖 / 지하철·버스 / 사무실)
    RoutineCard.tsx      오늘 루틴 체크 (횟수·일기·메모)
    ExpenseCard.tsx      오늘 지출 적기와 합계
    TodoScreen.tsx       주간 할 일
    ReviewScreen.tsx     돌아보기 (옷차림 기록, 월 지출, 루틴 7일)
    RoutineEditor.tsx    설정의 루틴 편집
    OutfitChecklist.tsx  옷차림 체크리스트 (입음·바꿈·추가)
    RecordScreen.tsx     기록하기 화면
    OutfitSection.tsx    사진 / 메모 / 옷 태그
    SegmentCard.tsx      구간 카드 (체감, 외투 벗음, 이동수단, 보정)
    ComfortPicker.tsx    체감 5단계
    LogList.tsx          기록 목록
    Onboarding.tsx       처음 설정 (집·회사 동네, 출퇴근 경로, 구간 시간)
    SettingsScreen.tsx   설정
    DongSearch.tsx       동 이름 자동완성
    Icon.tsx             선 아이콘 (탭 바, 목록, 체크)
```

## 다음 작업

- [x] 온보딩: 집·회사 동네 등록 (행정동 중심 좌표 내장, 동 이름 자동완성)
- [x] 설정 화면 (동네, 출퇴근 경로, 구간 시간, 기록 방식)
- [x] 홈: 오늘 구간별 예보 + 비슷한 날 카드 + 옷차림 체크리스트 (기록이 없으면 일반 가이드)
- [x] 지하철·버스·사무실 냉난방 기록과 조언 반영
- [x] 하루 루틴 체크, 주간 할 일, 지출 기록
- [x] 환경별 개인 체감 (나에게 체감 몇 °, 꽉 찬 지하철 더움 경향)
- [ ] 캘린더
- [ ] 공휴일: 공공데이터포털 특일 정보 API
- [ ] 저녁 알림 (웹 푸시)

## 데이터 출처

- 날씨: [Open-Meteo](https://open-meteo.com) (비상업적 무료 이용)
- 동 위치(`src/data/dongs.json`): 행정동 경계의 중심점을 계산한 값입니다.
  본 데이터는 통계청 통계지리정보서비스(SGIS, https://sgis.kostat.go.kr)에서
  공공누리 제1유형으로 개방한 행정동 경계를 가공한 것이며(가공: vuski/admdongkor,
  https://github.com/vuski/admdongkor), CC BY 4.0으로 배포됩니다. (2026-10-01 기준 3,559개 동)
