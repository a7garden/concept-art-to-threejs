---
name: concept-art-to-threejs
description: Turns a 2D background/environment concept art image into a set of procedural 3D assets written in three.js (one JS module per asset, a viewer that overlays the scene on the concept art, automatic checks, screenshots, and GLB export). Use when the user gives a concept art, key art, environment painting or background illustration and wants the props, buildings, trees, rocks or other elements in it modeled in 3D with three.js, or wants GLB files of them. Korean triggers - 컨셉 아트, 배경 원화, 배경 일러스트를 3D 에셋으로, three.js 에셋, 원화에 있는 소품/건물/나무 모델링, GLB로 뽑기. Not for character modeling, image-to-mesh AI services, or editing existing GLB files.
---

# Concept art → three.js 3D 에셋

배경 컨셉 아트 한 장을 받아서, 그 안에 있는 요소들을 **코드로 만든(procedural) three.js 에셋**으로 바꾼다.
결과물은 에셋마다 `build()`를 내보내는 JS 모듈, 단독·조립 뷰어, 검사·스크린샷·GLB 내보내기 도구다. **원화와 닮은 정도보다 독립된 에셋의 안정적인 형태, 일관성, 접지를 먼저 판단한다.**

Claude Code와 Codex에서 똑같이 쓴다. 모든 단계는 셸 명령과 파일 편집만으로 진행되고, 도구 전용 기능에 의존하지 않는다.
경로는 이 SKILL.md가 있는 폴더 기준이다 (`<skill>` = 이 폴더).

## 준비물

- Node.js 20 이상 (`node --version`). 새 설치에는 지원 중인 LTS 버전을 권장.
- 스크린샷용으로 Chrome 또는 Edge 설치 (없으면 스크린샷 단계만 건너뛰고 사용자에게 뷰어를 열어 보라고 안내)
- 컨셉 아트: PNG 또는 JPEG (WebP 등은 먼저 변환)

## 작업 순서

먼저 자체 절차를 따른다. 새 형태·재질·배치·출력 기능을 구현하거나 수정할 때만 [Three.js 참고표](references/threejs-reference-map.md)의 해당 절을 연다. 공개 문서 5개는 이 스킬 내부의 참고자료이며 별도 설치나 실행이 필요 없다.

**형태 스타일과 색감은 별개다.** 스타일은 사용자가 선택한다. 코지풍·동화풍 등 스타일 예시는 비례·윤곽·모서리·형태 밀도에만 적용하고 특정 작품의 디자인을 복제하지 않는다. 색 변경 요청이 없다면 지정한 원화나 승인판의 색상·채도·명도 관계와 소재 대비를 유지한다. 시작할 때는 [요청 예시와 승인 흐름](references/prompt-examples.md)을 필요한 경우에만 참고한다.

진행 상황을 짧게 사용자에게 알리면서 아래 순서대로 한다. 각 단계의 산출물은 파일로 남긴다.

### 1. 이미지 보기와 분석 → `analysis.md`

이미지를 직접 열어서 본다 (Claude: Read 도구로 이미지 파일 읽기 / Codex: 이미지 보기 기능 또는 사용자가 첨부한 이미지).
`references/analysis-guide.md`를 읽고 그 형식대로 `analysis.md`를 쓴다:

- 스타일 한 줄 요약 (예: "채도 높은 스타일라이즈드 로우폴리, 두꺼운 실루엣, 텍스처 없이 색면")
- 카메라: 시점 높이, 대략의 화각, 소실점, 지평선 위치
- 조명: 해의 방향, 색온도, 그림자 세기, 안개/대기 원근
- **에셋 목록**: 반복해서 나오는 것은 하나의 에셋 + variants로 묶는다. 각 에셋의 실제 크기(m)는 문, 사람, 계단 같은 기준물로 추정한다.
- 만들지 않을 것: 하늘, 먼 산, 구름처럼 배경판으로 처리할 것

에셋이 10개를 넘으면 우선순위(화면 비중, 반복 횟수)를 매기고, 1순위부터 만든다. 범위가 애매하면 이 단계에서 사용자에게 목록을 보여 주고 확인받는다.

### 2. 에셋 식별과 구조 정의 → `analysis.md`

모델링 전에 [에셋 식별과 구조 정의](references/analysis-guide.md#에셋-식별과-구조-정의)를 읽고, **만들 에셋마다** 종류·세부 유형·역할과 여러 각도에서 남아야 하는 실루엣·구조 단서를 먼저 적는다. **원화에서 확인한 것과 안 보이는 면의 추론·가정은 분리**한다.

원화는 의도한 디자인·비례·색·화풍의 기준이지 한 시점 외곽선의 정답이 아니다. 자연물과 생활 소품은 보이지 않는 면을 보편적인 구조로 보완하되, 의도된 과장과 환상물의 설정은 내부 구조가 일관되게 유지한다. 종류·기능이 바뀔 수 있는 애매함만 근거와 대안 또는 확인 질문으로 남긴다. 이 단계의 필수 구조 단서가 정리되기 전에는 해당 에셋 모델링을 시작하지 않는다.

### 3. 프로젝트 만들기

```bash
node <skill>/scripts/init_project.mjs <프로젝트-폴더> --image <컨셉아트 경로>
cd <프로젝트-폴더>
npm ci --ignore-scripts
```

템플릿 구조:

```
assets.json          에셋 목록, 스타일, 팔레트, 조명 (단일 진실 공급원)
scene.json           컨셉 아트 구도를 재현하는 배치 + 카메라
src/lib/kit.js       모델링 도우미 (rng, mat, box, cyl, lathe, extrude, blob, terrain, gradient, finalize …)
src/assets/<id>.js   에셋 모듈 (하나에 하나)
src/assets/_example_lantern.js   작성 패턴 예시 ("_"로 시작하는 파일은 도구가 무시)
tools/               serve, check, palette, shots, export_glb
reference/           컨셉 아트 사본
```

### 4. 색 뽑기 → `assets.json`의 `palette`, `colors`

```bash
node tools/palette.mjs                                  # 전체 팔레트
node tools/palette.mjs --grid 4                         # 화면 구역별 대표색 (구도 파악용)
node tools/palette.mjs --region 0.62,0.35,0.80,0.70     # 특정 에셋이 있는 영역 (x0,y0,x1,y1, 0~1, 좌상단 기준)
```

[형태 스타일과 색감 보존](references/analysis-guide.md#형태-스타일과-색감-보존)을 따른다. 에셋·재질별 중간톤을 영역과 숫자로 기록한다. 원화와 기존판 중 어떤 쪽이 색 기준인지 명시하고, 보정이 필요하면 재질색과 조명 영향을 분리해 판단한다.

### 5. `assets.json` 작성

스키마는 `references/manifest-schema.md`. 에셋마다 `id`(lower_snake_case), `dims` [w,h,d] m, `triBudget`, `variants`, `colors`, `parts`, `notes`를 채운다. 새 작업에서는 2단계에서 정의한 유형·역할·구조 단서를 `identity`에 요약한다. 피벗이 접지 대신 벽·힌지·수면 등이라면 `notes`에 기능상 기준을 남긴다.
`style.flatShading`, `lighting`(해 방향·색, 하늘색, 배경색, 안개)도 분석 결과대로 채운다.

### 6. 에셋 모델링 → `src/assets/<id>.js`

새 형상·재질의 구체적인 구현에만 [6단계 Three.js 문서](references/threejs-reference-map.md)를 확인한다.

`references/modeling-recipes.md`를 읽고, `_example_lantern.js`의 패턴을 따른다. 모듈 계약:

```js
export function build({ seed, variant, palette, style, asset }) -> THREE.Object3D
```

- 단위 m, Y-up, 정면은 +Z. 접지형은 `finalize(root)`로 피벗을 바닥 중심에 둔다. 벽·힌지·수면처럼 기능상 피벗을 써야 하면 해당 접점에 두고, 해석한 바닥 오프셋을 `pivotMinY`(m)에 지정한다. 실제로 떠 있는 본체를 합격시키려는 용도로 쓰지 않는다.
- 무작위는 `rng(seed)`만 쓴다 (`Math.random` 금지). 같은 seed면 같은 결과.
- 재질은 `materials(style)` / `mat()`만 쓴다 (MeshStandardMaterial). 텍스처·canvas·DOM 금지 → Node 검사와 GLB 내보내기가 깨진다. 색 변화는 재질을 나누거나 `gradient()` 버텍스 컬러로.
- import는 `three`, `three/addons/...`, `../lib/kit.js`, 필요한 프로젝트 내부의 브라우저/Node 공용 모델링 모듈로 제한한다.
- 한 몸인 부분은 큰 덩어리 → 접합부 → 디테일 순으로 만든다. 기본 도형을 그냥 겹치거나 그룹으로만 묶지 않는다. 필요하면 이어지는 겉면을 새로 만들고, 분리 이유가 있는 부품과 자연스러운 구형·빈 공간은 유지한다. [검토 체크리스트](references/review-checklist.md)의 접합부·예외 기준을 따른다.
- 파트 이름을 붙이고, 따로 움직이거나 교체할 파트는 `userData.keep = true`.

새 화풍을 처음 적용하는 배치 작업은 **대표 단품 한 종**을 플레이 시야의 사용 크기와 확대, 네 방향으로 먼저 보여 주고 사용자 승인 후 확장한다. 승인된 샘플이 이미 있거나 사용자가 일괄 진행을 분명히 지시했으면 같은 승인을 다시 묻지 않는다. “샘플만” 요청받았다면 확장하지 않는다. 승인 에셋이 독립 형태와 정체를 이미 잘 충족하거나 사용자가 유지·원복을 지시했다면 그 범위를 변경 대상으로 넓히지 않는다. 에셋마다 바로 7단계를 적용한다.

### 7. 단독 형태 검수 (에셋마다 반복)

```bash
node tools/check.mjs --id <id>             # 계약·크기·피벗·예산·결정성 (기본형과 모든 변형)
node tools/shots.mjs --inspect --id <id>   # 중립 조명, 사선·측면·아래·뒤, 기본형과 변형별 2×2 시트
```

`shots/inspect/<id>_v<N>_sheet.png`를 실제로 열어 2단계의 식별 단서와 추론한 뒷면·아래가 읽히는지, 독립 실루엣, 연결·파묻힘, 본체의 접지, 변형 일관성을 확인한다. 수정 작업은 [동일 조건 비교](references/review-checklist.md#형태-수정의-전후-판정)로 실제 비례·실루엣 변화와 사물 정체를 함께 확인한다. 바닥·원화·다른 에셋으로 결함을 가리지 않는다. 기본형/변형의 크기와 카메라를 고정하고, 본체 접지에 의문이 있으면 바닥 기준선과 실제 지지면을 따로 확인한다. 근거와 수정 내역은 짧게 `review.md`에 남긴다. 단독 검수를 통과한 에셋만 다음 단계에 쓴다.

### 8. 장면 구성 → `scene.json`

변환·카메라·조명 구현을 바꿀 때만 [8단계 Three.js 문서](references/threejs-reference-map.md)를 확인한다.

단독 검수된 에셋을 배치한다 (`references/manifest-schema.md`의 scene.json). **겹쳐 보기 전에** 실제 지지 표면의 접촉과 층에 파묻히는 부분을 검수한다. 경계 상자 겹침은 후보일 뿐이다. 후보는 다른 각도에서 상대 요소를 숨겨 보거나, 실제 변환된 표면을 광선/정점으로 측정한다. 필요 없는 매몰 파트는 옮기거나 빼고, 사용자 브리프의 통로·중앙 플레이 영역 폭과 여백을 최종 좌표에서 확인한다. 구조상 필요한 겹침과 확인하지 못한 부분은 기록한다.

```bash
node tools/shots.mjs --scene          # shots/scene.png, shots/scene_overlay.png (컨셉 아트 50% 겹침)
```

`scene_overlay.png`를 보고 지평선, 주요 물체의 위치·의도한 비례, 색과 화풍을 비교하며 카메라(`pos`, `target`, `fov`)와 배치를 조정한다. 겹침을 맞추려고 검수된 구조나 안 보이는 면을 납작하게 누르지 않는다. 색감 변경이 범위가 아니라면 대표 재질과 화면의 채도·명도를 비교하고, 과도한 조명·톤 매핑으로 물이 빠지거나 전체가 틀어졌다면 되돌린다. 사용자가 직접 보고 싶어 하면 `node tools/serve.mjs`로 뷰어를 띄워 주소를 알려 준다 (Scene 화면의 슬라이더로 겹침 비율 조절).

### 9. 마무리

GLB 옵션이나 스크린샷 구현을 바꿀 때만 [9단계 Three.js 문서](references/threejs-reference-map.md)를 확인한다.

```bash
node tools/check.mjs                  # 전체 검사, Result: OK 확인
node tools/export_glb.mjs --scene --variants
node tools/shots.mjs                  # 최종 스크린샷 전체
```

사용자에게 보고할 것:
- 만든 에셋 표 (id, 크기, 삼각형 수, variants)
- 대표 `shots/inspect/` 시트, `shots/scene_overlay.png`, `shots/gallery.png`
- 중요한 유형·구조 가정, 의도된 결합·매몰 예외와 시각/표면 검사의 결과 및 한계
- `exports/*.glb` 위치
- 컨셉 아트와 다르게 남은 부분, 수정본의 전후 판정과 유지·예외 이유, 만들지 않은 것과 그 이유

## 문제 해결

- `check.mjs`의 피벗 FAIL → `finalize(root)`와 실제 지지부를 확인. 테두리 장식 하나만 지면에 닿는다고 본체가 접지한 것은 아니다. 부유/벽부착 모델의 기준이 다르면 이유와 접점을 명시한다.
- `size … (40%)` FAIL → `dims`가 틀렸거나 모델 크기가 틀렸다. 기준물(사람 1.7 m, 문 2.1 m)로 다시 추정.
- `not deterministic` → `Math.random()` 또는 시간 값을 쓴 곳을 `rng(seed)`로 교체.
- 스크린샷이 검거나 비어 있음 → 브라우저가 WebGL을 못 쓰는 환경. `BROWSER_PATH`로 다른 Chrome/Edge를 지정하거나, 스크린샷 없이 진행하고 사용자에게 뷰어 확인을 부탁.
- 뷰어에서 모듈을 고친 뒤에는 **Rebuild** 버튼 (새로고침 없이 다시 import).
