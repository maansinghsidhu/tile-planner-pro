# 타일 플래너 Pro

> **언어:** [English](../../README.md) | [Español](README.es.md) | [Português (Brasil)](README.pt-BR.md) | [Français](README.fr.md) | [Deutsch](README.de.md) | [Italiano](README.it.md) | [日本語](README.ja.md) | **한국어** | [简体中文](README.zh-CN.md) | [हिन्दी](README.hi.md) | [Bahasa Indonesia](README.id.md) | [Türkçe](README.tr.md) | [العربية](README.ar.md)

단순히 면적을 나누는 대신 실제 공간에 타일을 한 장씩 배치해 계산하는 타일 플래너입니다.

- 웹 앱: https://tile-planner.web.app
- Android: 패키지 `app.tileplanner.pro`

## 주요 기능

- **실제 타일 배치 기반 계산.** 엔진이 모든 타일을 배치해 벽면 절단, 재사용 가능한 자투리, 줄눈 폭까지 정확히 산출합니다.
- **6가지 시공 패턴.** 일자 격자, 반절(1/2), 1/3, 1/4, 헤링본, 사선(45°) 시공.
- **전체 자재 계산.** 흙손 규격에 따른 접착제, 줄눈재, 시멘트 보드, 수평 몰탈, 방수 멤브레인, 마감재 산출.
- **13가지 절차적 타일 텍스처** (대리석, 라임스톤, 슬레이트, 우드, 서브웨이, 브릭, 모자이크, 육각, 테라조, 콘크리트, 체커, 단색) 및 사용자 타일 사진 지원.
- **2D 평면도, 3D 문 입구 뷰, PDF 배치 도면 및 CSV 구매 목록** 출력.
- **기기 내 오프라인 카메라 줄눈 카운터** (100% 무료·오프라인) 및 Play 에디션의 선택형 클라우드 동기화와 AI 스튜디오/어드바이저.
- **출처와 날짜가 표기된 단가 가이드** 및 사용자 맞춤 단가 수정 지원.

## 빌드 및 테스트

```bash
npm install
npm test            # 단위 테스트 (vitest)
npm run typecheck   # tsc
npm run lint        # ESLint
npm run build       # dist/ 웹 빌드
```
