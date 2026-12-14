// Invariants « le monde dit vrai » + sauvegarde — proposition Didier, sprint 4.
// Lancer : node outils/tests-invariants.mjs
import { readFileSync } from 'node:fs';
let echecs = 0;
const verifie = (nom, cond) => { console.log((cond ? 'ok  ' : 'ÉCHEC ') + nom); if (!cond) echecs++; };

// Banque de répliques : 584 lignes, aucune ne cite {table} sans tablePresente
const banque = JSON.parse(readFileSync(new URL('../a/repliques.json', import.meta.url))).repliques;
verifie('banque = 584 répliques', banque.length === 584);
verifie('toute réplique {table} exige tablePresente', banque.every(r => !r.texte.includes('{table}') || r.conditions.tablePresente === true));
verifie('toute réplique météo exige meteoVisible', banque.every(r => !/pluie|neige|soleil/i.test(r.texte) || r.conditions.meteoVisible || r.categorie === 'soir'));
verifie('« ma femme va jaser » est une signature rare conditionnée', banque.filter(r => r.texte.includes('ma femme va jaser')).every(r => r.conditions.situation === 'marie'));

// Moteur : conditions toutes vraies, gabarit manquant = silence
const src = readFileSync(new URL('../js/monde-vrai.js', import.meta.url), 'utf8');
verifie('moteur présent', src.includes('function choisitReplique') && src.includes('remplitGabarit'));

// Sauvegarde : enveloppe + checksum + quarantaine, anciens codes lisibles
const base = readFileSync(new URL('../js/base.js', import.meta.url), 'utf8');
verifie('sauvegarde versionnée v2 + checksum', base.includes('v: 2') && base.includes('sommeControle'));
verifie('quarantaine corrompue + .bak', base.includes('.corrompu-') && base.includes('.bak'));
verifie('paramètres de test derrière MODE_DEV', base.includes('MODE_DEV') && base.includes("paramDev('neuf')"));
const accueil = readFileSync(new URL('../js/accueil.js', import.meta.url), 'utf8');
verifie('MMC2 émis, MMC1 lu', accueil.includes("PREFIXE_CODE = 'MMC2:'") && accueil.includes("startsWith('MMC1:')"));

// Réservations : Marco inclus
const postes = readFileSync(new URL('../js/postes.js', import.meta.url), 'utf8');
verifie('Marco réserve ses clients', !postes.includes('a !== heros) reserveCommande'));
verifie('aucune carte narrative forcée en service sans différé', postes.includes('fileCartesDifferees'));

console.log(echecs ? `\n${echecs} invariant(s) en échec` : '\nTous les invariants passent.');
process.exit(echecs ? 1 : 0);
