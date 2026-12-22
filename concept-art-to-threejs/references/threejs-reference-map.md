# 단계별 Three.js 구현 참고표 (r188)

아래 문서는 필요한 절만 읽는다. [모델링 레시피](modeling-recipes.md)와 [검수 기준](review-checklist.md)이 우선이다. 외부 문서는 도구 사용법이며 품질 승인 기준이 아니다.

| SKILL.md 단계 | 언제 어떤 절을 읽나 |
|---|---|
| 1~5. 분석·식별·초기화·색·계획 | 새 카메라 유형을 판단해야 할 때만 [Fundamentals → Cameras](vendor/cloudai-x/threejs-skills/threejs-fundamentals.md#cameras). 에셋의 종류·구조는 자체 분석 가이드로 정하며 외부 Three.js 문서는 필요 없다. |
| 6. 형태 | 단면 회전·외곽선 돌출·곡선 단면은 [Geometry → Path-Based Shapes](vendor/cloudai-x/threejs-skills/threejs-geometry.md#path-based-shapes). 연속된 지형·접합 표면을 직접 작성하면 [Custom BufferGeometry](vendor/cloudai-x/threejs-skills/threejs-geometry.md#custom-buffergeometry). 기본 도형 각각을 한 번에 그리거나 정점을 병합하는 것만으로 내부면이나 어색한 접합이 사라지지는 않는다. |
| 6. 재질 | 새 색면·거칠기·금속성·발광을 구현할 때 [Materials → MeshStandardMaterial](vendor/cloudai-x/threejs-skills/threejs-materials.md#meshstandardmaterial-pbr). 면마다 다른 재질이 필요할 때만 [Multiple Materials per Mesh](vendor/cloudai-x/threejs-skills/threejs-materials.md#multiple-materials-per-mesh). 기본 템플릿에서는 외부 예제의 텍스처·canvas·DOM 코드를 사용하지 않는다. 실제 빛 번짐과 발광색은 별개다. |
| 7. 단독 검수 | **필수 외부 문서 없음.** `check.mjs`와 `shots.mjs --inspect`로 확인하고, 접합과 불필요한 매몰은 자체 체크리스트로 판정한다. |
| 8. 조립·조명 | 부모·자식 배치와 월드 좌표가 필요할 때 [Fundamentals → Objects](vendor/cloudai-x/threejs-skills/threejs-fundamentals.md#objects). 카메라 파라미터를 바꾸면 [Cameras](vendor/cloudai-x/threejs-skills/threejs-fundamentals.md#cameras). 프리뷰 조명을 구현·변경할 때만 [Lighting → Ambient and Hemisphere](vendor/cloudai-x/threejs-skills/threejs-lighting.md#ambient-and-hemisphere)와 [Shadows](vendor/cloudai-x/threejs-skills/threejs-lighting.md#shadows). 그림자로 접지 문제를 숨기거나 AABB 겹침만으로 매몰을 단정하지 않는다. |
| 9. 출력 | GLB 내보내기 옵션이나 원본과 출력물의 재질 차이는 [Exporters → glTF Options](vendor/cloudai-x/threejs-skills/threejs-exporters.md#gltf-options). 직접 캡처 코드를 수정하거나 검은 캡처를 진단할 때만 [Images](vendor/cloudai-x/threejs-skills/threejs-exporters.md#images). |

문서는 템플릿과 같은 Three.js r188 계열이다. 독립적으로 설치되는 스킬이 아닌, 이 작업 내부의 기술 문서다. 원본 라이선스와 버전은 [벤더 고지](vendor/cloudai-x/threejs-skills/NOTICE.md)를 참고한다.
