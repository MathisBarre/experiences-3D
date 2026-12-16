import { readFileSync, writeFileSync } from "node:fs"

// Embed the Vite bundle and local fonts so the game also runs from file://.
const read = (path) => readFileSync(path, "utf8")
const html = read("dist/index.html")
const bundled = html
  .replace(/<link rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/, (_, path) => {
    const css = read("dist" + path).replace(
      /url\(["']?(\/assets\/[^)"']+\.woff2?)["']?\)/g,
      (_, font) => {
        const data = readFileSync("dist" + font).toString("base64")
        return (
          "url(data:font/" + font.split(".").pop() + ";base64," + data + ")"
        )
      },
    )
    return "<style>" + css + "</style>"
  })
  .replace(
    /<script type="module"[^>]*src="([^"]+)"[^>]*><\/script>/,
    (_, path) =>
      '<script type="module">' +
      read("dist" + path).replace(/<\/script/gi, "<\\/script") +
      "</script>",
  )
const credits = [
  "three",
  "cannon-es",
  "@fontsource/archivo-black",
  "@fontsource-variable/nunito",
]
  .map((pkg) => read("node_modules/" + pkg + "/LICENSE"))
  .join("\n")
writeFileSync("dist/Tout-Schuss.html", bundled + "\n<!--\n" + credits + "\n-->")
