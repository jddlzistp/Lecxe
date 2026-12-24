import * as base from './stockage/base.js';
import { accueil } from './accueil/accueil.js';
import { ecrireXlsx } from './fichiers/xlsx.js';
import { telecharger } from './fichiers/telecharger.js';

const $ = s => document.querySelector(s);
const dire = t => { $('#rapport').textContent = t; };
navigator.storage?.persist?.();

async function editeur(id) {
  const rec = await base.lire('classeurs', id);
  if (!rec) { location.hash = ''; return; }
  $('#editeur').hidden = false;
  $('#titre').textContent = document.title = rec.nom;
  await base.ecrire('classeurs', { ...rec, ouvert: Date.now() });
  const { demarrerGrille } = await import('./grille/univer.js');
  const api = demarrerGrille(rec.data, dire);
  const instantane = () => api.getActiveWorkbook().save();
  let dernier = JSON.stringify(instantane()), verrou = false, file = Promise.resolve();

  // Un seul onglet enregistre un même classeur.
  navigator.locks.request('classeur-' + id, { ifAvailable: true }, l => {
    if (!l) { $('#etat').textContent = 'LECTURE SEULE : déjà ouvert dans un autre onglet'; return; }
    verrou = true;
    return new Promise(() => {});
  });

  const enregistrer = () => (file = file.then(async () => {
    const data = instantane(), texte = JSON.stringify(data);
    if (!verrou || texte === dernier) return;
    try {
      const actuel = await base.lire('classeurs', id) ?? rec;
      await base.ecrire('classeurs', { ...actuel, data, modifie: Date.now() });
      dernier = texte;
      $('#etat').textContent = 'Enregistré à ' + new Date().toLocaleTimeString('fr-FR');
      await base.archiver(id, data);
    } catch (err) { $('#etat').textContent = 'NON ENREGISTRÉ, exportez une copie : ' + err?.message; }
  }));

  setInterval(enregistrer, 2000);
  document.addEventListener('visibilitychange', enregistrer);
  addEventListener('beforeunload', e => { if (JSON.stringify(instantane()) !== dernier) e.preventDefault(); });
  addEventListener('hashchange', async () => { await enregistrer(); location.reload(); });

  $('#retour').onclick = () => { location.hash = ''; };
  $('#enregistrer').onclick = enregistrer;
  $('#export').onclick = () => ecrireXlsx(api.getActiveWorkbook())
    .then(x => telecharger(x, rec.nom + '.xlsx')).catch(err => dire('Échec : ' + err.message));
  $('#original').onclick = async () => {
    const o = await base.lire('originaux', id);
    if (o) telecharger(o, rec.nom + ' (origine).xlsx'); else dire('Ce classeur ne vient pas d’un import.');
  };
  $('#historique').onclick = async () => {
    const l = (await base.versions(id)).reverse();
    if (!l.length) return dire('Aucune version pour l’instant.');
    const n = prompt('Numéro de la version à restaurer en copie :\n' + l.map((v, i) => `${i + 1}. ${new Date(v.date).toLocaleString('fr-FR')}`).join('\n'));
    if (l[n - 1]) { await enregistrer(); location.hash = await base.creer(rec.nom + ' (version)', l[n - 1].data); }
  };
}

const id = location.hash.slice(1);
if (!id) addEventListener('hashchange', () => location.reload());
(id ? editeur(id) : accueil()).catch(err => { document.body.prepend('Erreur de stockage ou de démarrage : ' + err.message); });
