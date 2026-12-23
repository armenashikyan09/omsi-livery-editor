/* Download-Link.
   Liegt die Seite bei GitHub (deinname.github.io), findet sie die neueste App-ZIP aus deinen Releases von allein.
   Die Datei im Release muss dafür OMSI-Livery-Editor.zip heißen.
   Bei einer eigenen Domain trägst du den Link hier zwischen den Anführungszeichen ein: */
const EIGENER_LINK = "";

const DOWNLOAD_LINK = EIGENER_LINK || githubLink(location) || "download/OMSI-Livery-Editor.zip";
function githubLink({ hostname, pathname }) {
  if (!hostname.endsWith(".github.io")) return "";
  const user = hostname.split(".")[0], repo = pathname.split("/")[1];
  return `https://github.com/${user}/${repo && !repo.includes(".html") ? repo : hostname}/releases/latest/download/OMSI-Livery-Editor.zip`;
}
