import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFile} from 'node:fs/promises'
import {readDocumentationBundle,digest,verifyDependency} from './button-documentation.mjs'
test('legacy v1 snapshots and v2 documentation remain readable',async()=>{
 const old={schemaVersion:1,authored:{locales:{en:{content:'Archived Button documentation'}}}}
 const snapshot={...old,fingerprint:digest(JSON.stringify(old))}
 assert.equal(readDocumentationBundle(snapshot),snapshot)
 const historical={format:'liquidify-component-template',schemaVersion:1,page:{slug:'button'}};const templateSnapshot={...historical,fingerprint:digest(JSON.stringify(historical))};assert.equal(readDocumentationBundle(templateSnapshot),templateSnapshot)
 const current=JSON.parse(await readFile('packages/@liquidify/react/dist/documentation/templates/button.json','utf8'))
 assert.equal(readDocumentationBundle(current).format,'liquidify-component-template')
 const previous=JSON.parse(await readFile('scripts/documentation/fixtures/dialog-documentation-v2.json','utf8'));assert.equal(readDocumentationBundle(previous).schemaVersion,2)
 assert.throws(()=>readDocumentationBundle({...snapshot,fingerprint:'invalid'}),/Invalid/)
})
test('dependency metadata must match the shipped version and fingerprint',()=>{
 const payload={package:{name:'@liquidify/tokens',version:'0.0.0'},artifacts:{}}
 const metadata={...payload,fingerprint:digest(JSON.stringify(payload))}
 verifyDependency(metadata,{version:'0.0.0',fingerprint:metadata.fingerprint},{version:'0.0.0'})
 assert.throws(()=>verifyDependency(metadata,{version:'0.0.1',fingerprint:metadata.fingerprint},{version:'0.0.0'}),/Stale dependency/)
})
