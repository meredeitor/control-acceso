import { execFileSync } from "node:child_process";
import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";

const project = ".build/android";
const version = JSON.parse(await readFile("version.json", "utf8")).version;
if (!/^v[1-9][0-9]*$/.test(version)) throw new Error("Versión Android inválida");
const versionCode = Number(version.slice(1));
if (!Number.isSafeInteger(versionCode) || versionCode > 2100000000) throw new Error("Código Android inválido");

const rootAssets = /^(?:index\.html|diagnostico\.html|app\.css|dependency-loader\.js|firebase\.js|kiosko-[^/]+\.(?:html|js|css)|manifest\.json|version\.json|[^/]+\.png)$/;
const tracked = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" }).split("\0");
for (const file of tracked) {
  if (!rootAssets.test(file) && !/^(?:assets|vendor)\//.test(file)) continue;
  const destination = join(project, "www", file);
  await mkdir(dirname(destination), { recursive: true });
  await copyFile(file, destination);
}

await writeFile(join(project, "capacitor.config.json"), JSON.stringify({
  appId: "com.caborca.accesscontrol",
  appName: "Caborca Access Control",
  webDir: "www",
  server: { androidScheme: "https" }
}, null, 2));
await writeFile(join(project, "package.json"), JSON.stringify({ name: "caborca-android", private: true }));

const run = (command, args) => execFileSync(command, args, { cwd: project, stdio: "inherit" });
run("npm", ["install", "--no-audit", "--no-fund", "@capacitor/cli@7.4.3", "@capacitor/core@7.4.3", "@capacitor/android@7.4.3"]);
run("npx", ["--no-install", "cap", "add", "android"]);

const gradle = join(project, "android/app/build.gradle");
const gradleSource = await readFile(gradle, "utf8");
if (!/versionCode\s+1\b/.test(gradleSource) || !/versionName\s+"1\.0"/.test(gradleSource)) {
  throw new Error("No se encontró la versión predeterminada de Capacitor");
}
await writeFile(gradle, gradleSource.replace(/versionCode\s+1\b/, `versionCode ${versionCode}`)
  .replace(/versionName\s+"1\.0"/, `versionName "${version}"`));

const manifest = join(project, "android/app/src/main/AndroidManifest.xml");
const xml = await readFile(manifest, "utf8");
await writeFile(manifest, xml.replace("</manifest>",
  '    <uses-permission android:name="android.permission.CAMERA" />\n    <uses-feature android:name="android.hardware.camera" android:required="false" />\n</manifest>'));
