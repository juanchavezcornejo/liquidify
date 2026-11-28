import { Link } from "@liquidify/react"
import "@liquidify/react/styles.css"
import "./layout.css"
export default function Example() {
 return <div data-doc-example="link" className="link-example link-example-row"><Link href="https://developer.apple.com" target="_blank" aria-label="Apple Developer" newTabLabel="(opens in new tab)">Apple Developer</Link><span lang="es"><Link href="https://developer.apple.com" target="_blank" variant="bordered" aria-label="Documentación de Apple" newTabLabel="(se abre en otra pestaña)">Documentación de Apple</Link></span><span lang="fr"><Link href="https://developer.apple.com" target="_blank" aria-label="Documentation Apple" newTabLabel="(s’ouvre dans un nouvel onglet)">Documentation Apple</Link></span></div>
}
