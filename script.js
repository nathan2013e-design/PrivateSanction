// Utile seulement avec un nom de domaine perso : "pseudo/nom-du-depot"
const DEPOT = "";
const DISCORD = "https://discord.gg/mQwtg4gE5Z";

const message = document.getElementById("message");
let minuteur;
document.getElementById("discord").addEventListener("click", async () => {
  try {
    await navigator.clipboard.writeText(DISCORD);
    message.textContent = "Lien Discord copié";
  } catch {
    message.textContent = DISCORD;
  }
  clearTimeout(minuteur);
  minuteur = setTimeout(() => message.textContent = "", 3000);
});

function depot() {
  if (DEPOT) return DEPOT;
  if (!location.hostname.endsWith(".github.io")) return null;
  const pseudo = location.hostname.split(".")[0];
  const nom = location.pathname.split("/")[1];
  return pseudo + "/" + (nom && !nom.endsWith(".html") ? nom : location.hostname);
}

const url = chemin => chemin.split("/").map(encodeURIComponent).join("/");
const estVideo = nom => /\.(mp4|webm|ogg|mov)$/i.test(nom);
const poids = o => o < 1048576 ? Math.ceil(o / 1024) + " Ko" : (o / 1048576).toFixed(1) + " Mo";

function creer(balise, texte) {
  const el = document.createElement(balise);
  if (texte) el.textContent = texte;
  return el;
}
function lien(f, texte) {
  const a = creer("a");
  a.href = f.url;
  a.download = f.nom;
  a.append(creer("span", texte), creer("span", poids(f.taille)));
  return a;
}

async function api(chemin) {
  const r = await fetch(`https://api.github.com/repos/${depot()}/${chemin}`);
  if (!r.ok) throw new Error(r.status);
  return r.json();
}
// Fichiers des dossiers (moins de 100 Mo)
async function desDossiers() {
  const { tree } = await api("git/trees/HEAD?recursive=1");
  return tree.filter(e => e.type === "blob" && /^(videos|fichiers)\//.test(e.path))
    .map(e => ({ nom: e.path.split("/").pop(), url: url(e.path), taille: e.size }))
    .filter(f => !["LISEZMOI.txt", ".gitkeep"].includes(f.nom));
}
// Gros fichiers ajoutés dans les Releases
async function desReleases() {
  const releases = await api("releases?per_page=100");
  return releases.flatMap(r => r.assets)
    .map(a => ({ nom: a.name, url: a.browser_download_url, taille: a.size }));
}

async function charger() {
  const videos = document.getElementById("videos");
  const liste = document.getElementById("fichiers");
  const resultats = depot() ? await Promise.allSettled([desDossiers(), desReleases()]) : [];
  const tout = resultats.flatMap(r => r.value || []);
  const erreur = !depot() ? "La liste s’affiche une fois le site en ligne sur GitHub Pages."
    : resultats.some(r => r.status === "rejected") ? "Une partie de la liste n’a pas pu être chargée. Réessaie dans une heure." : "";
  document.getElementById("erreur").textContent = erreur;

  const v = tout.filter(f => estVideo(f.nom));
  videos.textContent = v.length ? "" : "Aucune vidéo à afficher.";
  for (const f of v) {
    const figure = creer("figure");
    const video = creer("video");
    video.src = f.url;
    video.controls = true;
    video.preload = "none";
    const legende = creer("figcaption");
    legende.append(lien(f, f.nom.replace(/\.[^.]+$/, "")));
    figure.append(video, legende);
    videos.append(figure);
  }

  const autres = tout.filter(f => !estVideo(f.nom));
  liste.innerHTML = autres.length ? "" : "<li>Aucun fichier à afficher.</li>";
  for (const f of autres) {
    const li = creer("li");
    li.append(lien(f, f.nom));
    liste.append(li);
  }
}
// Une seule vidéo joue à la fois
document.addEventListener("play", e => {
  document.querySelectorAll("video").forEach(v => v !== e.target && v.pause());
}, true);
charger();
