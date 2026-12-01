import { Figure } from "@liquidify/react/figure";
import "@liquidify/tokens/variables.css";
import { LayoutDiagram } from "./layout-diagram";
import "./examples.css";

export default function Example() {
  return (
    <div data-doc-example className="figure-example">
      <Figure caption="Document layout captured in navigation_reference_before_the_reading_pane_was_resized.svg">
        <LayoutDiagram label="A navigation column and a document pane" />
      </Figure>
      <Figure lang="ar" dir="rtl" caption="تظل قائمة الأقسام ظاهرة أثناء القراءة — report_2026_final">
        <LayoutDiagram label="عمود للتنقل على اليسار بجانب مستند على اليمين" />
      </Figure>
    </div>
  );
}
