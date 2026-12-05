import { Text } from "@liquidify/react/text"
import { Button, AppBar } from "@liquidify/react"
import "@liquidify/tokens/variables.css"
import "@liquidify/glass/glass.css"
import "@liquidify/react/styles.css"
import "./layout.css"

export default function LocalizedTrigger() {
  return (
    <div data-doc-example className="expandable-example" lang="es">
      <Text as="p" id="localized-help">Las acciones permanecen abiertas hasta que decidas cerrarlas.</Text>
      <div className="disclosure-stage">
        <AppBar.ExpandableRegion
          label="Mi Área"
          actionLabels={{ expand: "Abrir Mi Área", close: "Cerrar Mi Área" }}
          trigger={(props) => <Button ref={props.ref}
            aria-label={props["aria-label"]} aria-expanded={props["aria-expanded"]} aria-controls={props["aria-controls"]}
            onClick={props.onClick} leadingIcon={props.leadingIcon} children={props.children} variant="plain" aria-describedby="localized-help" />}
          items={[
            {
              id: "finish",
              content: ({ close }) => (
                <Button aria-label="Terminar" onClick={close}>
                  Terminar
                </Button>
              ),
            },
          ]}
        />
      </div>
    </div>
  )
}
