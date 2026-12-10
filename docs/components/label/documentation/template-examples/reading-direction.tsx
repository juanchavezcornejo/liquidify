import { Text } from "@liquidify/react/text";
import { Icon } from "@liquidify/react/icon";
import { Label } from "@liquidify/react/label";
import "@liquidify/react/styles.css";
import "./examples.css";

export default function BilingualCollection() {
  return (
    <div data-doc-example className="collection-example collection-stack">
      <div dir="ltr" lang="en">
        <Label
          title={<Text as="strong" variant="inherit" color="inherit" weight="bold">Reading list</Text>}
          icon={<Icon name="bookmark" size="regular" />}
        />
      </div>
      <div dir="rtl" lang="ar">
        <Label
          title={<Text as="strong" variant="inherit" color="inherit" weight="bold">قائمة القراءة</Text>}
          icon={<Icon name="bookmark" size="regular" />}
        />
      </div>
    </div>
  );
}
