import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const outputDirectory = "dist-gas";
const maxInlineHtmlBytes = 480 * 1024;
const outputFiles = await readdir(outputDirectory);
const javascriptFile = outputFiles.find((file) => file.endsWith(".js"));
const stylesheetFile = outputFiles.find((file) => file.endsWith(".css"));

if (!javascriptFile) {
  throw new Error("The Apps Script build did not produce a JavaScript bundle.");
}

const javascript = await readFile(join(outputDirectory, javascriptFile), "utf8");
const serializedJavascript = JSON.stringify(javascript)
  .replace(/\u2028/g, "\\u2028")
  .replace(/\u2029/g, "\\u2029");
const stylesheet = stylesheetFile
  ? (await readFile(join(outputDirectory, stylesheetFile), "utf8"))
      .replace(/<\/style/gi, "<\\/style")
  : "";

await writeFile(
  join("gas", "AppBundle.gs"),
  `var DWL_APP_BUNDLE = ${serializedJavascript};\n`,
);

const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="theme-color" content="#15526d">
    <title>DIAMOND Worldwide Logistics | Operations System</title>
    <base target="_top">
    <style>${stylesheet}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>
      (function () {
        var root = document.getElementById("root");
        if (!window.google || !google.script || !google.script.run) {
          root.textContent = "Could not connect to the Apps Script runtime.";
          return;
        }
        google.script.run
          .withSuccessHandler(function (source) {
            if (typeof source !== "string" || !source) {
              root.textContent = "Apps Script returned an empty application bundle.";
              return;
            }
            var script = document.createElement("script");
            script.text = source;
            document.body.appendChild(script);
          })
          .withFailureHandler(function (error) {
            root.textContent = error && error.message
              ? error.message
              : "Could not load the application bundle.";
          })
          .getAppBundle();
      })();
    </script>
  </body>
</html>
`;

const htmlBytes = Buffer.byteLength(html, "utf8");
if (htmlBytes > maxInlineHtmlBytes) {
  throw new Error(
    `The Apps Script HTML shell is ${htmlBytes} bytes; it must stay below ${maxInlineHtmlBytes} bytes.`,
  );
}

await writeFile(join("gas", "Index.html"), html);
console.log("Created gas/Index.html and gas/AppBundle.gs");
