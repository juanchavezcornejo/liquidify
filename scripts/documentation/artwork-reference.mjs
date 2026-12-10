/** Provisional artwork carries an asset digest and replacement ticket, independent of capture receipts. */
export function validateArtworkReference(figure, provenance, assets, slug) {
  if (
    provenance?.format !== "liquidify-artwork-reference-v1" ||
    !/^LQ-[A-Za-z0-9-]+$/.test(provenance.ticket ?? "") ||
    !provenance.method
  )
    throw new Error(`Invalid provisional artwork provenance for ${slug}/${figure.id}`)
  for (const size of [figure.assets, figure.mobile].filter(Boolean)) {
    for (const { source } of Object.values(size)) {
      const asset = assets[`/component-documentation/templates/${slug}/${source}`]
      const original = provenance.assets?.[source]
      if (
        !asset ||
        !original?.origin ||
        !/^[0-9a-f]{64}$/.test(original.sourceSha256) ||
        original.sha256 !== asset.sha256
      ) {
        throw new Error(`Provisional artwork digest mismatch for ${slug}/${figure.id}`)
      }
    }
  }
}
