# 아크릴 재단 견적

저장소 루트에서 Node 24로 실행합니다. Windows PowerShell에서 스크립트 실행이 제한되면 `npx.cmd`와 `npm.cmd`를 사용합니다.

```powershell
node --test lib/acrylic/test/*.test.ts
npx tsc --noEmit --incremental false
npx eslint lib/acrylic
npm run lint
```

`--incremental false`는 루트에 TypeScript 캐시 파일이 생기지 않게 합니다. 패키지의 모듈 형식을 바꾸지 않아 Node가 일부 테스트에서 `MODULE_TYPELESS_PACKAGE_JSON` 안내를 출력할 수 있습니다.

## 사용

브라우저의 파일 선택 처리기에서 호출합니다. 파일 내용은 로컬에서 처리합니다. SVG는 DOMParser, 압축 PDF는 DecompressionStream, 그림 파일은 createImageBitmap과 Canvas가 필요합니다. 테스트는 XML 판독기와 그림 픽셀만 주입합니다.

```ts
import { quoteFromFile } from "./lib/acrylic/index.ts";

async function estimate(file: File) {
  const result = await quoteFromFile(file, {
    widthMm: 100, thickness: "3T", qty: 100, ignoreBackground: false,
  });
  if (!result.ok) return result.message;
  if (!result.quotable) return result.reason;
  return result;
}
```

- 실제 치수가 있는 파일은 크기 입력을 생략할 수 있습니다. 그림과 단위 없는 도안은 가로 또는 세로 하나를 지정합니다. 두 값이 있으면 원본 비율과 맞는지 검사합니다.
- `geometry.d`와 `geometry.viewBox`는 측정에 쓴 좌표입니다. 미리보기에서는 선으로 표시합니다. 배경판은 기본으로 포함하며 제외 시 남은 도안 기준으로 다시 맞춥니다.
- `measure.cutLengthMm`은 열린 선까지 합산한 한 벌의 길이입니다. `openLengthMm`은 이 중 열린 부분입니다. `cutTimeSec`는 한 벌의 순수 절단 시간입니다. 전체 수량 기준 시간은 수량을 곱합니다.
- `price`는 전체 수량 기준입니다. 절단비와 판재비를 항목별로 원 단위 반올림하고 공급가에 최소 주문 차액을 반영한 다음 부가세를 반올림합니다. `minApplied`는 차액이 붙은 경우에만 참입니다.
- `letterQuote`와 `signQuote`에서 별도 견적은 `manual-quote`입니다. 표지판 행 번호는 0부터 시작합니다.
- `quoteFromFile`은 읽기와 측정 오류를 한국어 메시지와 코드로 돌려줍니다. 하위 함수인 `vectorFromFile`, `measure`, `scaleTo`를 개별 호출하면 호출부에서 예외를 처리합니다.

## 판정 범위

곡선은 적응 분할한 선분으로 미리보기와 측정에 함께 사용합니다. 단순 폐곡선의 포함 깊이로 구멍과 조각을 구분합니다. 가장 작은 구멍은 각 구멍의 축 정렬 경계 상자에서 짧은 변을 비교합니다. 좁은 살과 틈은 양방향 주사선으로 근사합니다. 교차선이나 겹친 면의 합집합, 절단 폭 보정, 판 배치 최적화, 이동과 관통 시간은 계산하지 않습니다. 최대 판 크기는 회전 가능하다고 보고 완성 치수로 검사합니다.

PDF와 PDF 호환 AI는 쪽별 그리기 명령과 Flate 압축을 지원합니다. 클리핑 경로 밖의 선은 제외하고 경계에 걸친 선은 전체 길이를 유지하며 clipped 경고를 냅니다. CropBox가 없으면 MediaBox를 쓰며 실제 치수로 각 변에 0.1mm의 여유를 둡니다. SVG는 기본 선택자와 내부 참조만 사용합니다. DXF는 평면 ASCII 도면을 지원하며 맞춤점만 있는 스플라인은 접선으로 보간합니다. 그림은 긴 변을 최대 1600픽셀로 줄이고 배경과 구분되는 색을 한 층으로 합칩니다. 파일은 64 MiB까지 받으며 과도한 참조나 점 개수에는 복잡도 제한을 적용합니다.

## 쪽 선택

PDF와 PDF 호환 AI는 앞 20쪽까지 각각 읽습니다. 도면 전체의 생성 한도는 모든 쪽이 공유합니다. `pages`에는 읽은 쪽만 들어가며, 각 항목은 1부터 시작하는 `index`, 기본 레이어 선택 후 유효한 윤곽이 있는지 나타내는 `hasContours`, 원본 대지의 `widthMm`, `heightMm`입니다. 대지 정보가 없으면 윤곽이 차지한 범위를 사용합니다. 크기를 모르면 0입니다.

기본 `page`는 `hasContours`가 참인 첫 쪽입니다. 해당 쪽이 없으면 1쪽을 선택하고 `no-contours`와 함께 쪽 목록을 유지합니다. 빈 쪽을 직접 지정해도 다른 쪽으로 이동하지 않습니다. `pages`에 없는 번호는 `invalid-input`입니다.

```ts
const drawing = await vectorFromFile(file);
const options = { thickness: "5T", qty: 1 } as const;
const initial = requote(drawing, options);
const onPageChange = (page: number) => requote(drawing, { ...options, page });
```

파일은 한 번만 읽고 원본 `drawing`을 일꾼에 보관합니다. 쪽을 바꿀 때 이전 `includeLayers`, 배경 제외 설정, 입력 치수를 초기화합니다. 반환된 `layers`, `geometry`, `measure`, `price`는 고른 쪽 기준입니다. 이후 재견적에도 고른 `page`를 전달합니다. 생략하면 처음 자동 선택한 쪽을 사용합니다.

## 레이어 재견적

파일 선택 시 `const drawing = await vectorFromFile(file)`로 읽습니다. `drawing.layers`에서 이름과 기본 선택을 표시합니다. `requote(drawing, { thickness: "3T", qty: 1, includeLayers: ids })`는 파일을 다시 읽지 않습니다. ID는 파일 안에서만 유효합니다. 생략하면 재단 관련 이름을 우선하고 해당 이름이 없으면 안내용 레이어를 제외합니다. 빈 배열은 선택 해제입니다.

`geometry.contours`에는 선택한 레이어의 중복 제거 후 선만 있습니다. 각 선의 kind는 outer, hole, open 중 하나입니다. 같은 선이 여러 레이어에 있으면 먼저 그린 레이어에 한 번만 배정합니다. 단위 없는 파일은 크기 지정 전까지 목록 길이가 원본 좌표 단위입니다.


## 화면 연동

- `ok`는 계산 성공 여부입니다. 금액 표시는 `ok && quotable`일 때만 허용하고, 최대 판 규격 검사도 유지합니다. `quotable`이 거짓인 성공 결과에는 미리보기 호환성을 위해 임시 금액도 남습니다.
- 경계에 걸친 도안은 `reason === "clipped-partial"`과 `clipped` 경고를 반환합니다. 완전히 밖에 있는 윤곽은 제외합니다. 단위가 없고 한 축 길이가 0이면 반대 축으로 미리보기를 만듭니다. 치수가 없으면 100mm로 표시합니다. 길이가 있는 축으로 치수를 입력하기 전까지 `reason === "size-required"`입니다.
- `other-pages`는 여러 쪽 중 한 쪽만 계산했다는 경고입니다. `전체 N쪽 중 M쪽 계산`의 N은 `pageCount`, M은 `page`입니다. `pagesTruncated`가 참이면 `앞 20쪽만 읽음`도 표시합니다. 일꾼은 성공과 실패 모두에서 `page`, `pages`, `pageCount`, `pagesTruncated`를 화면에 전달합니다.
- `letterQuote({text, thickness, heightMm})`는 한글, 영문, 숫자, 흔한 문장부호를 셉니다. 문장부호는 영문 단가입니다. 지원하지 않는 문자는 `unsupported`에 중복 없이 담으며 확정 금액은 표시하지 않습니다. 기존에 글자 수를 직접 넣는 호출도 유지합니다.
- 도면 한 건의 생성 한도는 점 100만 개, 경로 5천 개, 그리기 연산 10만 회입니다. 분할과 교차 판정 등 내부 작업에도 별도 한도를 적용합니다. 한도를 넘으면 `too-complex`입니다.

## 실제 명패 회귀 시험

`test/pages.test.ts`는 운영체제의 임시 폴더 아래 `acr_real`에서 명패 AI를 읽기 전용으로 확인합니다. 파일이 없으면 해당 시험만 건너뜁니다. 실제 파일은 저장소에 포함하지 않습니다.
