// Alpenglow uses the same mountain artwork as the website.
import type { ReactElement } from "react"
import { labBackgroundStyle } from "./style"

export const PhotoBackground = (): ReactElement => {
  return (
    <div
      data-lab-background="photo"
      style={{
        ...labBackgroundStyle,
        backgroundColor: "#1a1a2e",
        // A document-relative URL works at `/iframe.html` in development and
        // `/playground/iframe.html` in the public build without runtime config.
        backgroundImage: "url(alpenglow.webp)",
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundRepeat: "no-repeat",
      }}
    >
      <div
        style={{
          position: "absolute",
          inset: 0,
          background:
            "linear-gradient(light-dark(#ffffffc7, #000000a8), light-dark(#ffffffa6, #00000091) 220px, transparent 65vh)",
        }}
      />
    </div>
  )
}
