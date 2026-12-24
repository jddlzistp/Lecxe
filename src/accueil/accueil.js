import * as base from '../stockage/base.js';
import { lireXlsx } from '../fichiers/xlsx.js';
import { telecharger } from '../fichiers/telecharger.js';

const $ = s => document.querySelector(s);
const ouvrir = id => { location.hash = id; };
const signaler = err => alert('Échec : ' + err.message);

async function afficher() {
  const liste = (await base.tous()).sort((a, b) => b.ouvert - a.ouvert);
  $('#liste').replaceChildren(...liste.map(c => {
    const li = document.createElement('li'), nom = document.createElement('span');
    nom.textContent = `${c.nom} (modifié le ${new Date(c.modifie).toLocaleString('fr-FR')})`;
    const bouton = (texte, action) => {
      const b = document.createElement('button');
      b.textContent = texte;
      b.onclick = () => Promise.resolve(action()).catch(signaler);
      return b;
    };
    li.append(nom, bouton('Ouvrir', () => ouvrir(c.id)),
      bouton('Renommer', async () => {
        const n = prompt('Nouveau nom', c.nom)?.trim();
        if (n) { await base.ecrire('classeurs', { ...c, nom: n }); await afficher(); }
      }),
      bouton('Dupliquer', async () => { await base.creer(c.nom + ' (copie)', c.data); await afficher(); }),
      bouton('Supprimer', async () => {
        if (confirm(`Supprimer définitivement « ${c.nom} » et son historique ?`)) { await base.supprimer(c.id); await afficher(); }
      }));
    return li;
  }));
}

export async function accueil() {
  $('#accueil').hidden = false;
  $('#nouveau').onclick = () => base.creer('Classeur sans titre', base.vide()).then(ouvrir).catch(signaler);
  $('#import').onchange = async e => {
    const f = e.target.files[0];
    if (!f) return;
    try {
      const tampon = await f.arrayBuffer();
      const id = await base.creer(f.name.replace(/\.xlsx$/i, ''), await lireXlsx(tampon));
      await base.ecrire('originaux', tampon, id);
      alert('Importé : valeurs, formules, feuilles, largeurs, fusions.\nNon repris : styles, formats, hauteurs, graphiques, macros.\nLe fichier d’origine est conservé.');
      ouvrir(id);
    } catch (err) { signaler(err); }
  };
  $('#sauvegarder').onclick = async () => {
    try {
      const classeurs = (await base.tous()).map(({ nom, data }) => ({ nom, data }));
      telecharger(JSON.stringify({ format: 'excel-perso', classeurs }), `sauvegarde-${new Date().toISOString().slice(0, 10)}.json`);
    } catch (err) { signaler(err); }
  };
  // La restauration ajoute des copies : elle n'écrase jamais rien.
  $('#restaurer').onchange = async e => {
    try {
      const s = JSON.parse(await e.target.files[0].text());
      if (s.format !== 'excel-perso' || !s.classeurs.every(c => c.nom && c.data?.sheets)) throw new Error('fichier de sauvegarde non reconnu');
      for (const c of s.classeurs) await base.creer(c.nom + ' (restauré)', c.data);
      e.target.value = '';
      await afficher();
    } catch (err) { signaler(err); }
  };
  await afficher();
}
