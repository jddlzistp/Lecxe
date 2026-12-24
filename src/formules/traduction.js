const PAIRES = `SOMME SUM PRODUIT PRODUCT ARRONDI ROUND ABS ABS RACINE SQRT PUISSANCE POWER MOD MOD ALEA RAND
MOYENNE AVERAGE MEDIANE MEDIAN MIN MIN MAX MAX NB COUNT NBVAL COUNTA ECARTYPE STDEV SI IF SI.CONDITIONS IFS
ET AND OU OR NON NOT SIERREUR IFERROR SOMME.SI SUMIF SOMME.SI.ENS SUMIFS NB.SI COUNTIF NB.SI.ENS COUNTIFS
MOYENNE.SI AVERAGEIF RECHERCHEV VLOOKUP RECHERCHEH HLOOKUP RECHERCHEX XLOOKUP INDEX INDEX EQUIV MATCH
CONCAT CONCAT CONCATENER CONCATENATE GAUCHE LEFT DROITE RIGHT STXT MID NBCAR LEN SUPPRESPACE TRIM
MAJUSCULE UPPER MINUSCULE LOWER AUJOURDHUI TODAY MAINTENANT NOW JOUR DAY MOIS MONTH ANNEE YEAR DATE DATE
JOURSEM WEEKDAY SOUS.TOTAL SUBTOTAL INDIRECT INDIRECT DECALER OFFSET`.split(/\s+/);
export const NOMS = {};
for (let i = 0; i < PAIRES.length; i += 2) NOMS[PAIRES[i]] = PAIRES[i + 1];

// Les textes et noms de feuilles entre guillemets restent intacts.
const MOTIF = /("(?:[^"]|"")*"|'(?:[^']|'')*')|([A-Z_][A-Z0-9._]*)(?=\()|\b(VRAI|FAUX)\b(?!!)|(\d),(?=\d)|(;)|([{}])/gi;
export function frVersEn(formule) {
  return formule.replace(MOTIF, (m, texte, nom, bool, chiffre, sep, accolade) => {
    if (texte) return texte;
    if (accolade) throw new Error('Constantes matricielles { } pas encore gérées');
    if (nom) return NOMS[nom.toUpperCase()] ?? nom;
    if (bool) return bool.toUpperCase() === 'VRAI' ? 'TRUE' : 'FALSE';
    if (chiffre) return chiffre + '.';
    return ',';
  });
}
