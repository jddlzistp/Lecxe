const pret = new Promise((ok, ko) => {
  const r = indexedDB.open('excel-perso', 1);
  r.onupgradeneeded = () => {
    r.result.createObjectStore('classeurs', { keyPath: 'id' });
    r.result.createObjectStore('originaux');
    r.result.createObjectStore('versions', { keyPath: 'cle', autoIncrement: true }).createIndex('id', 'id');
  };
  r.onsuccess = () => ok(r.result);
  r.onerror = () => ko(r.error);
});

// Résout seulement quand la transaction est réellement terminée.
async function op(magasin, mode, action) {
  const base = await pret;
  return new Promise((ok, ko) => {
    const t = base.transaction(magasin, mode), req = action(t.objectStore(magasin));
    t.oncomplete = () => ok(req?.result);
    t.onabort = () => ko(t.error);
  });
}
export const lire = (m, cle) => op(m, 'readonly', s => s.get(cle));
export const tous = () => op('classeurs', 'readonly', s => s.getAll());
export const ecrire = (m, valeur, cle) => op(m, 'readwrite', s => s.put(valeur, cle));
export const versions = id => op('versions', 'readonly', s => s.index('id').getAll(id));

export const vide = () => ({ sheetOrder: ['f0'], sheets: { f0: { id: 'f0', name: 'Feuil1', cellData: {}, rowCount: 1000, columnCount: 26 } } });

export async function creer(nom, data) {
  const id = crypto.randomUUID();
  await ecrire('classeurs', { id, nom, data: { ...data, id }, modifie: Date.now(), ouvert: Date.now() });
  return id;
}

// Une version toutes les 5 minutes au plus, 20 conservées par classeur.
export async function archiver(id, data) {
  const liste = await versions(id);
  if (liste.length && Date.now() - liste.at(-1).date < 300000) return;
  await ecrire('versions', { id, data, date: Date.now() });
  for (const v of liste.slice(0, Math.max(0, liste.length - 19))) await op('versions', 'readwrite', s => s.delete(v.cle));
}

export async function supprimer(id) {
  for (const v of await versions(id)) await op('versions', 'readwrite', s => s.delete(v.cle));
  await op('originaux', 'readwrite', s => s.delete(id));
  await op('classeurs', 'readwrite', s => s.delete(id));
}
