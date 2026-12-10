import { Text } from "@liquidify/react/text"
import { Icon, Link } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"
export default function Example() {
  const icon = <Icon name="arrow-up-right-square" />
  return (
    <div data-doc-example="link" className="link-example link-example-row">
      <Link href="#icon-destination" variant="bordered" aria-label="Open guide" leadingIcon={icon}>
        Open guide
      </Link>
      <Link href="#icon-destination" variant="bordered" size="large" aria-label="Open guide" leadingIcon={icon}>
        {false}
      </Link>
      <Text variant="inherit" color="inherit" lang="ar" dir="rtl">
        <Link href="#icon-destination" variant="bordered" aria-label="فتح الدليل" leadingIcon={icon}>
          فتح الدليل
        </Link>
      </Text>
      <Text as="p" id="icon-destination">An icon-only link still needs an explicit destination name.</Text>
    </div>
  )
}
