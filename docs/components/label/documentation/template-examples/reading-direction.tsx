import { Icon } from "@liquidify/react/icon";
import { Label } from "@liquidify/react/label";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function BilingualCollection() {
  return (
    <div data-doc-example className="collection-example collection-stack">
      <div dir="ltr" lang="en">
        <Label
          title={<strong>Reading list</strong>}
          icon={<Icon name="bookmark" size="regular" />}
        />
      </div>
      <div dir="rtl" lang="ar">
        <Label
          title={<strong>قائمة القراءة</strong>}
          icon={<Icon name="bookmark" size="regular" />}
        />
      </div>
    </div>
  );
}
