import Clip from "./Clip";
import type { ClipKey } from "./media";

const steps: [ClipKey, string][] = [
  ["laser", "레이저 절단"],
  ["letters", "글자 완성"],
  ["assembly", "부품 조립"],
  ["plates", "금색 면 부품"],
];

export default function Process() {
  return (
    <section id="process" className="acr-section has-rule" data-rise>
      <div className="acr-wrap">
        <h2 className="t-h2" data-spec="process.title">제작 과정</h2>
        <ul className="acr-process">
          {steps.map(([clip, name], i) => (
            <li key={clip}>
              <Clip name={clip} spec={`process.${i + 1}.video`} />
              <p className="t-label" data-spec={`process.${i + 1}.name`}>{name}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
