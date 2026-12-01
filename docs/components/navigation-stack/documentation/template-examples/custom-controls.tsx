import { NavigationStack } from "@liquidify/react/navigation-stack"
import { Button } from "@liquidify/react/button"
import { Text } from "@liquidify/react/text"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function LocalizedNavigation() {
  return (
    <div data-doc-example="navigation-stack" className="navigation-example-frame" dir="rtl" lang="ar">
      <NavigationStack<string>
        getDestinationKey={String}
        header={(navigation) => <Text as="p">{navigation.depth ? "الفصل الحالي" : "المكتبة"}</Text>}
        backButton={(navigation) => (
          <Button aria-label="العودة إلى المكتبة" onClick={navigation.back}>
            العودة إلى المكتبة
          </Button>
        )}
        renderDestination={(value, navigation) => (
          <div className="navigation-example-body">
            <Text as="h2" variant="title2" tabIndex={-1}>
              {value}
            </Text>
            <Text as="p">يمكن للتطبيق تخصيص عنوان الشاشة وأزرار التنقل.</Text>
            <Button aria-label="العودة إلى البداية" onClick={navigation.popToRoot}>
              العودة إلى البداية
            </Button>
          </div>
        )}
      >
        {(navigation) => (
          <div className="navigation-example-body">
            <Text as="h2" variant="title2" tabIndex={-1}>
              المكتبة
            </Text>
            <Button aria-label="افتح الفصل الأول" onClick={() => navigation.push("الفصل الأول")}>
              افتح الفصل الأول
            </Button>
          </div>
        )}
      </NavigationStack>
    </div>
  )
}
