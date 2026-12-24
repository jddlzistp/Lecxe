export function telecharger(contenu, nom) {
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(new Blob([contenu]));
  lien.download = nom.replace(/[\\/:*?"<>|]/g, '_');
  lien.click();
  setTimeout(() => URL.revokeObjectURL(lien.href), 60000);
}
