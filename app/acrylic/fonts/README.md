# 아크릴 페이지 글꼴

네 글꼴 모두 SIL Open Font License 1.1 입니다. 전문은 옆의 `OFL-*.txt`, Pretendard 는 https://github.com/orioncactus/pretendard/blob/main/LICENSE 입니다.

| 파일 | 원본 | 저작권 |
|---|---|---|
| `title-dark` | 도현 Regular (Google Fonts `ofl/dohyeon`) | `OFL-DoHyeon.txt` |
| `title-light` | 함렛 700 (Google Fonts `ofl/hahmlet`) | `OFL-Hahmlet.txt` |
| `body-dark-*` | Pretendard 400, 600, 700 | Copyright (c) 2021, Kil Hyung-jin. 예약 이름 Pretendard, Source, Inter, M PLUS 1 |
| `body-light-*` | IBM Plex Sans KR 400, 600, 700 (Google Fonts `ofl/ibmplexsanskr`) | `OFL-IBMPlexSansKR.txt`. 예약 이름 Plex |

- `core` 는 이 페이지에 쓰인 글자와 영문, 숫자. `rest` 는 KS X 1001 한글 가운데 나머지로, 손님이 기입한 글자에 필요할 때만 내려받습니다.
- 글자를 추린 파일은 고친 판이라, 예약 이름이 있는 둘은 파일 안쪽 이름을 `Susanna Acrylic Dark`, `Susanna Acrylic Light` 로 바꿨습니다. 글자 모양은 그대로입니다.
- 제목 파일에는 지금 제목에 쓰인 글자만 있습니다. **제목 문구를 바꾸면 다시 추려야 합니다.** 방법: `pyftsubset <원본> --text-file=<글자> --flavor=woff2 --layout-features=*`.
