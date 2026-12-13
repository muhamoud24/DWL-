import { readFile, readdir, writeFile } from "node:fs/promises";
import { join } from "node:path";

const outputDirectory = "dist-gas";
const outputFiles = await readdir(outputDirectory);
const javascriptFile = outputFiles.find((file) => file.endsWith(".js"));
const stylesheetFile = outputFiles.find((file) => file.endsWith(".css"));

if (!javascriptFile) {
  throw new Error("The Apps Script build did not produce a JavaScript bundle.");
}

const javascript = (await readFile(join(outputDirectory, javascriptFile), "utf8"))
  .replace(/<\/script/gi, "<\\/script");
const stylesheet = stylesheetFile
  ? (await readFile(join(outputDirectory, stylesheetFile), "utf8"))
      .replace(/<\/style/gi, "<\\/style")
  : "";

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
    <script>${javascript}</script>
  </body>
</html>
`;

await writeFile(join("gas", "Index.html"), html);
console.log("Created gas/Index.html");
