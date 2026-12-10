import { Text } from "@liquidify/react/text"
import { Code } from "@liquidify/react/code"
import "@liquidify/react/styles.css"
import "./example.css"

export default function ConnectionSettings() {
  return (
    <div data-doc-example className="code-example">
      <Text as="p">
        To change the port, edit <Code translate="no">config.port</Code>.
        Save the file, then restart the server.
      </Text>
    </div>
  )
}
