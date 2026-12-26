#!/usr/bin/env node
'use strict';

/**
 * Essais navigateur ciblés du panneau de présentation et de ses interactions.
 *
 * Dépendances temporaires, hors dépôt : Puppeteer Core et Chromium Sparticuz.
 * Ce script ne vérifie pas toutes les pages, tous les navigateurs ni un lecteur
 * d'écran ; il complète les contrôles structurels et ne vaut pas essai humain.
 */
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');
const Module = require('node:module');

if (process.env.MRSC_BROWSER_NODE_MODULES) {
  process.env.NODE_PATH = [process.env.MRSC_BROWSER_NODE_MODULES, process.env.NODE_PATH]
    .filter(Boolean)
    .join(path.delimiter);
  Module._initPaths();
}

let puppeteer;
let chromium;
let chromiumPackage;
try {
  puppeteer = require('puppeteer-core');
  chromiumPackage = require('@sparticuz/chromium');
  chromium = chromiumPackage.default;
} catch (error) {
  console.error(
    'Dépendances navigateur absentes. Installer hors du dépôt :\n'
    + '  npm install --prefix /tmp/mrsc-browser puppeteer-core@25.13.0 @sparticuz/chromium@153.0.0\n'
    + '  MRSC_BROWSER_NODE_MODULES=/tmp/mrsc-browser/node_modules node outils/test-experience.cjs'
  );
  process.exit(2);
}

const ROOT = path.resolve(__dirname, '..');
const port = Number(process.env.MRSC_TEST_PORT || 4173);
const baseURL = (process.env.MRSC_TEST_URL || `http://127.0.0.1:${port}/`).replace(/\/?$/, '/');
const origin = new URL(baseURL).origin;
const resultats = [];
let serveurLocal = null;

function adresse(route) {
  return new URL(String(route).replace(/^\//, ''), baseURL).href;
}

async function httpRepond(url) {
  try {
    const reponse = await fetch(url, { signal: AbortSignal.timeout(1500) });
    return reponse.status < 500;
  } catch (_error) {
    return false;
  }
}

async function attendreServeur(url, processus = null) {
  const fin = Date.now() + 30000;
  while (Date.now() < fin) {
    if (await httpRepond(url)) return;
    if (processus && processus.exitCode !== null) {
      throw new Error(`Le serveur local s’est arrêté prématurément (code ${processus.exitCode}).`);
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`Le serveur de test ne répond pas : ${url}`);
}

async function preparerServeur() {
  if (process.env.MRSC_TEST_URL) {
    await attendreServeur(adresse('index.html'));
    return;
  }
  if (await httpRepond(adresse('index.html'))) return;
  serveurLocal = spawn(
    process.env.PYTHON || 'python3',
    ['outils/serveur-local.py', '--bind', '127.0.0.1', '--port', String(port)],
    { cwd: ROOT, stdio: ['ignore', 'pipe', 'pipe'] }
  );
  const journaux = [];
  serveurLocal.stdout.on('data', (bloc) => journaux.push(String(bloc)));
  serveurLocal.stderr.on('data', (bloc) => journaux.push(String(bloc)));
  try {
    await attendreServeur(adresse('index.html'), serveurLocal);
  } catch (error) {
    throw new Error(`${error.message}\n${journaux.join('').slice(-5000)}`);
  }
}

async function creerPage(viewport = { width: 1280, height: 900 }, options = {}) {
  // Sparticuz démarre en --single-process : les BrowserContext incognito ne
  // peuvent pas créer d’onglet dans ce mode. Un onglet neuf isole chaque essai;
  // window.name évite de vider le stockage lors des navigations de l’essai.
  const page = await puppeteerBrowser.newPage();
  await page.setViewport({ ...viewport, deviceScaleFactor: 1 });
  await page.evaluateOnNewDocument((stockageBloque) => {
    if (window.name !== '__mrsc_test_experience__') {
      try { localStorage.clear(); sessionStorage.clear(); } catch (_error) { /* stockage refusé */ }
      window.name = '__mrsc_test_experience__';
    }
    if (stockageBloque) {
      Object.defineProperty(window, 'localStorage', {
        configurable: false,
        get() { throw new DOMException('Stockage bloqué pour le test', 'SecurityError'); },
      });
    }
  }, Boolean(options.stockageBloque));
  if (options.forcerSimulateurLocal) {
    await page.setRequestInterception(true);
    page.on('request', (requete) => {
      const url = new URL(requete.url());
      if (url.origin !== origin) {
        void requete.abort();
      } else if (url.pathname === '/api/verifier-source') {
        void requete.respond({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({ disponible: false }),
        });
      } else {
        void requete.continue();
      }
    });
  } else if (options.bloquerExterne) {
    await page.setRequestInterception(true);
    page.on('request', (requete) => {
      if (new URL(requete.url()).origin === origin) void requete.continue();
      else void requete.abort();
    });
  }
  return page;
}

async function ouvrirPageSite(page, route) {
  await page.goto(adresse(route), { waitUntil: 'domcontentloaded', timeout: 60000 });
  await attendre(page, () => {
    const reglage = document.querySelector('[data-site-layout-settings]');
    return Boolean(reglage && !reglage.hidden && reglage.querySelector('summary'));
  }, { timeout: 30000 });
}

async function ouvrirSimulateur(page) {
  await page.goto(adresse('simulateur/'), { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForSelector('#overlay.visible', { timeout: 90000 });
  const titre = await page.$eval('#modale-titre', (element) => element.textContent || '');
  assert.match(titre, /Comment lire ce simulateur/);
  // Le guide de première visite fait partie du parcours : le test le ferme avec
  // sa commande visible, au lieu de le contourner en préremplissant le stockage.
  await page.click('#modale .guide-actions button.primaire');
  await attendre(page, () => !document.getElementById('overlay')?.classList.contains('visible'));
  await attendre(page, () => {
    const reglage = document.querySelector('[data-site-layout-settings]');
    return Boolean(reglage && !reglage.hidden);
  }, { timeout: 15000 });
}

async function ouvrirPersonnalisation(page) {
  const etat = await page.evaluate(() => {
    const panneau = document.querySelector('[data-customize-settings]');
    return { present: Boolean(panneau), ouvert: panneau?.open === true };
  });
  // Certaines pages (simulateur) n'ont pas d'en-tête compact : leurs réglages
  // sont directement accessibles, sans panneau intermédiaire.
  if (!etat.present || etat.ouvert) return;
  await page.click('.customize-settings > summary');
  await attendre(page, () => document.querySelector('[data-customize-settings]')?.open === true);
}

async function ouvrirPanneau(page) {
  // Les réglages sont désormais des lignes du panneau « Personnalisation » :
  // il faut l'ouvrir avant de pouvoir atteindre « Présentation ».
  await ouvrirPersonnalisation(page);
  const details = '[data-site-layout-settings]';
  const resume = '[data-site-layout-settings] > summary';
  const estOuvert = () => document.querySelector('[data-site-layout-settings]')?.open === true;
  if (await page.$eval(details, (element) => element.open)) return;
  await page.click(resume);
  try {
    await attendre(page, estOuvert, { timeout: 2000 });
    return;
  } catch (_erreur) {
    // Sur le simulateur, la barre de retour est collante : au clic suivant, un
    // élément peut recouvrir le résumé et avaler le clic. L'activation au
    // clavier vise le contrôle, pas ses coordonnées.
  }
  await page.focus(resume);
  await page.keyboard.press('Enter');
  try {
    await attendre(page, estOuvert, { timeout: 2000 });
    return;
  } catch (_erreur) {
    // Le 6 novembre 2026, la CI a perdu le premier essai sur `apprendre.html` :
    // ni le clic ni Entrée n'avaient ouvert le <details>, et l'attente de 30 s
    // masquait la cause (12/13 en CI, 13/13 en local sur deux serveurs neufs).
    // Ce helper ne mesure pas l'ouverture : il sert à atteindre les réglages
    // qu'un autre essai mesure. Un dernier clic DOM, sans coordonnées, évite
    // qu'un élément superposé fasse échouer une mesure qui n'est pas la sienne.
    // Il ne s'applique que si le panneau est encore fermé, pour ne pas le
    // refermer après une ouverture tardive du clavier.
  }
  await page.evaluate(() => {
    const bloc = document.querySelector('[data-site-layout-settings]');
    if (bloc && !bloc.open) bloc.querySelector('summary').click();
  });
  await attendre(page, estOuvert);
}

// Mesure commune aux deux panneaux flottants du site. Depuis le 5 novembre 2026,
// le panneau du menu et celui de « Personnalisation » sont placés par la même
// fonction : la mesure qui les éprouve doit donc être la même aussi, sinon un
// essai plus indulgent que l'autre laisserait passer exactement la différence
// qu'on veut interdire.
async function mesurerPanneauFlottant(page, selecteurPanneau) {
  return page.evaluate((selecteur) => {
    const panneau = document.querySelector(selecteur);
    if (!panneau) return null;
    const cadre = panneau.getBoundingClientRect();
    const fenetreVisuelle = window.visualViewport;
    const largeurVue = Math.round(fenetreVisuelle ? fenetreVisuelle.width : document.documentElement.clientWidth);
    const hauteurVue = Math.round(fenetreVisuelle ? fenetreVisuelle.height : window.innerHeight);
    const lignes = Array.from(panneau.children)
      .filter((element) => element.getBoundingClientRect().height > 0)
      .map((element) => {
        const boite = element.getBoundingClientRect();
        return {
          nom: (typeof element.className === 'string' ? element.className : element.tagName) || element.tagName,
          gauche: Math.round(boite.left),
          droite: Math.round(boite.right),
        };
      });
    return {
      styleEnLigne: panneau.getAttribute('style'),
      placement: panneau.dataset.placement || null,
      // Le défilement interne est une des trois protections du 23 octobre 2026 :
      // il se lit dans le style calculé, pas dans la déclaration de la feuille.
      defilant: getComputedStyle(panneau).overflowY,
      largeurVue,
      hauteurVue,
      gauche: Math.round(cadre.left),
      droite: Math.round(cadre.right),
      haut: Math.round(cadre.top),
      bas: Math.round(cadre.bottom),
      largeur: Math.round(cadre.width),
      hauteur: Math.round(cadre.height),
      lignes,
    };
  }, selecteurPanneau);
}

async function verifierPanneauDansViewport(page, selecteur) {
  const mesure = await page.$eval(selecteur, (element) => {
    const rectangle = element.getBoundingClientRect();
    // Un réglage ouvert vit désormais dans le panneau « Personnalisation », qui
    // défile : sa hauteur totale peut dépasser l'écran, et c'est le défilement qui
    // le rend atteignable. Ce qui doit tenir, c'est sa largeur et son entrée en
    // haut, plus un conteneur qui défile vraiment.
    let defilant = null;
    for (let parent = element.parentElement; parent; parent = parent.parentElement) {
      const style = getComputedStyle(parent);
      if (
        /(auto|scroll)/.test(style.overflowY)
        && parent.scrollHeight > parent.clientHeight + 1
      ) {
        const cadre = parent.getBoundingClientRect();
        defilant = {
          left: cadre.left,
          right: cadre.right,
          top: cadre.top,
          bottom: cadre.bottom,
        };
        break;
      }
    }
    return {
      left: rectangle.left,
      right: rectangle.right,
      top: rectangle.top,
      bottom: rectangle.bottom,
      width: rectangle.width,
      height: rectangle.height,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
      defilant,
    };
  });
  assert.ok(mesure.width > 0 && mesure.height > 0, `${selecteur} doit être visible`);
  assert.ok(mesure.left >= -1, `${selecteur} sort à gauche : ${JSON.stringify(mesure)}`);
  assert.ok(mesure.right <= mesure.viewportWidth + 1, `${selecteur} sort à droite : ${JSON.stringify(mesure)}`);
  assert.ok(mesure.top >= -1, `${selecteur} sort en haut : ${JSON.stringify(mesure)}`);
  if (mesure.defilant) {
    assert.ok(mesure.bottom > mesure.top, `${selecteur} : hauteur nulle`);
    assert.ok(
      mesure.defilant.top >= -1 && mesure.defilant.bottom <= mesure.viewportHeight + 1,
      `${selecteur} : son panneau défilable sort de l'écran ${JSON.stringify(mesure.defilant)}`
    );
    assert.ok(
      mesure.top <= mesure.defilant.bottom + 1,
      `${selecteur} commence sous le panneau qui doit le faire défiler : ${JSON.stringify(mesure)}`
    );
  } else {
    assert.ok(mesure.bottom <= mesure.viewportHeight + 1, `${selecteur} sort en bas : ${JSON.stringify(mesure)}`);
  }
  const auPremierPlan = await page.$eval(selecteur, (element) => {
    const rectangle = element.getBoundingClientRect();
    const x = Math.min(Math.max(rectangle.left + rectangle.width / 2, 0), window.innerWidth - 1);
    const y = Math.min(Math.max(rectangle.top + 4, 0), window.innerHeight - 1);
    const cible = document.elementFromPoint(x, y);
    return Boolean(
      cible && (cible === element || element.contains(cible) || cible.contains(element))
    );
  });
  assert.equal(auPremierPlan, true, `${selecteur} doit rester au premier plan, sans être masqué par un ancêtre ou un autre panneau`);
}

async function verifierPanneauReplie(page, selecteur) {
  const etat = await page.$eval(selecteur, (element) => ({
    display: getComputedStyle(element).display,
    rectangles: element.getClientRects().length,
  }));
  assert.deepEqual(etat, { display: 'none', rectangles: 0 }, `${selecteur} doit être réellement masqué quand son panneau est fermé`);
}

async function executer(nom, action) {
  try {
    await action();
    resultats.push({ nom, reussi: true });
    console.log(`OK — ${nom}`);
  } catch (error) {
    resultats.push({ nom, reussi: false, erreur: error });
    console.error(`ÉCHEC — ${nom}\n${error.stack || error}`);
  }
}

// L'attente nommée vit dans son propre module : elle est éprouvée sans navigateur
// par `outils/test_attente_navigateur.cjs`, ce qu'un helper enfoui ici ne
// permettrait pas.
const { attendre } = require('./attente-navigateur.cjs');

let puppeteerBrowser;

async function main() {
  const cheminPaquetChromium = path.resolve(path.dirname(require.resolve('@sparticuz/chromium')), '..');
  const cheminLibrairies = await chromiumPackage.inflate(
    path.join(cheminPaquetChromium, 'bin', 'al2023.tar.br')
  );
  chromiumPackage.setupLambdaEnvironment(path.join(cheminLibrairies, 'lib'));
  await preparerServeur();
  puppeteerBrowser = await puppeteer.launch({
    args: chromium.args,
    defaultViewport: chromium.defaultViewport,
    executablePath: await chromium.executablePath(),
    headless: true,
  });

  await executer('Choix immédiat, contenu préservé, réglages existants et persistance entre pages', async () => {
    const page = await creerPage({ width: 1280, height: 900 });
    try {
      await ouvrirPageSite(page, 'index.html');
      const contenuAvant = await page.$eval('main', (element) => element.innerText);
      const navigationsAvant = await page.evaluate(() => performance.getEntriesByType('navigation').length);

      await ouvrirPersonnalisation(page);
      await page.click('[data-display-settings] > summary');
      await page.click('[data-text-increase]');
      await page.click('[data-contrast-toggle]');
      await page.click('[data-spacing-toggle]');
      await ouvrirPanneau(page);
      await page.click('[data-site-layout-settings] input[name="mrsc-site-layout"][value="panorama"]');
      await attendre(page, () => document.documentElement.dataset.layout === 'panorama');

      const etat = await page.evaluate(() => ({
        texte: document.documentElement.classList.contains('texte-agrandi'),
        contraste: document.documentElement.classList.contains('contraste-renforce'),
        espacement: document.documentElement.classList.contains('espacement-renforce'),
        choix: localStorage.getItem('mrsc-mise-en-page'),
        annonces: document.querySelector('[data-site-layout-settings] [role="status"]')?.textContent,
        navigations: performance.getEntriesByType('navigation').length,
      }));
      assert.equal(etat.texte, true);
      assert.equal(etat.contraste, true);
      assert.equal(etat.espacement, true);
      assert.equal(etat.choix, 'panorama');
      assert.match(etat.annonces, /Panorama composite/);
      assert.equal(etat.navigations, navigationsAvant, 'le choix ne doit pas recharger la page');
      assert.equal(await page.$eval('main', (element) => element.innerText), contenuAvant);

      await page.goto(adresse('apprendre.html'), { waitUntil: 'domcontentloaded' });
      await attendre(page, () => document.documentElement.dataset.layout === 'panorama');
      await ouvrirPageSite(page, 'apprendre.html');
      await ouvrirPanneau(page);

      // Les trois présentations ajoutées le 18 octobre 2026 s’appliquent
      // sans rechargement, sans perdre le texte et sans débordement général.
      const contenuCatalogue = await page.$eval('main', (element) => element.innerText);
      const libellesNeufs = { vitrine: 'Vitrine', mosaique: 'Mosaïque', compacte: 'Compacte' };
      for (const [valeur, libelle] of Object.entries(libellesNeufs)) {
        await page.click(`[data-site-layout-settings] input[name="mrsc-site-layout"][value="${valeur}"]`);
        await attendre(page, (attendue) => document.documentElement.dataset.layout === attendue, {}, valeur);
        const etatMode = await page.evaluate(() => ({
          choix: localStorage.getItem('mrsc-mise-en-page'),
          annonces: document.querySelector('[data-site-layout-settings] [role="status"]')?.textContent,
          debordement: document.documentElement.scrollWidth - window.innerWidth,
          apercu: Boolean(document.querySelector(`.layout-choice-preview[data-preview="${document.documentElement.dataset.layout}"]`)),
          navigations: performance.getEntriesByType('navigation').length,
        }));
        assert.equal(etatMode.choix, valeur);
        assert.match(etatMode.annonces, new RegExp(libelle));
        assert.ok(etatMode.debordement <= 1, `débordement horizontal en « ${libelle} » : ${etatMode.debordement}px`);
        assert.equal(etatMode.apercu, true, `mini-aperçu absent pour « ${libelle} »`);
        assert.equal(await page.$eval('main', (element) => element.innerText), contenuCatalogue);
      }

      await page.click('.layout-settings-reset');
      await attendre(page, () => document.documentElement.dataset.layout === 'equilibree');
      assert.equal(await page.evaluate(() => localStorage.getItem('mrsc-mise-en-page')), 'equilibree');
    } finally {
      await page.close();
    }
  });

  await executer('Clavier, chevron et fermeture avec retour du focus', async () => {
    const page = await creerPage({ width: 1280, height: 900 });
    try {
      await ouvrirPageSite(page, 'index.html');
      await ouvrirPersonnalisation(page);
      const summary = '[data-site-layout-settings] > summary';
      await page.focus(summary);
      await page.keyboard.press('Enter');
      await attendre(page, () => document.querySelector('[data-site-layout-settings]')?.open === true);
      const transformOuvert = await page.$eval('.layout-settings-chevron', (element) => getComputedStyle(element).transform);
      assert.notEqual(transformOuvert, 'none', 'le chevron doit pivoter à l’ouverture');

      await page.focus('[data-site-layout-settings] input[name="mrsc-site-layout"][value="equilibree"]');
      await page.keyboard.press('ArrowDown');
      await attendre(page, () => document.documentElement.dataset.layout === 'lecture');
      await page.keyboard.press('Escape');
      await attendre(page, () => document.querySelector('[data-site-layout-settings]')?.open === false);
      await attendre(page, () => getComputedStyle(document.querySelector('.layout-settings-chevron')).transform === 'none');
      const retour = await page.evaluate(() => ({
        actif: document.activeElement?.matches('[data-site-layout-settings] > summary'),
        transform: getComputedStyle(document.querySelector('.layout-settings-chevron')).transform,
      }));
      assert.equal(retour.actif, true);
      assert.equal(retour.transform, 'none', 'le chevron de Présentation doit reprendre son sens fermé');

      const summaryAffichage = '[data-display-settings] > summary';
      await page.focus(summaryAffichage);
      await page.keyboard.press('Enter');
      await attendre(page, () => document.querySelector('[data-display-settings]')?.open === true);
      const transformAffichageOuvert = await page.$eval('.display-settings-chevron', (element) => getComputedStyle(element).transform);
      assert.notEqual(transformAffichageOuvert, 'none', 'le chevron Affichage doit pivoter à l’ouverture');
      await page.keyboard.press('Escape');
      await attendre(page, () => document.querySelector('[data-display-settings]')?.open === false);
      await attendre(page, () => getComputedStyle(document.querySelector('.display-settings-chevron')).transform === 'none');
      assert.equal(await page.evaluate(() => document.activeElement?.matches('[data-display-settings] > summary')), true);
    } finally {
      await page.close();
    }
  });

  await executer('En-tête compact : deux commandes, réglages groupés et bascule réversible', async () => {
    const page = await creerPage({ width: 720, height: 800 });
    try {
      await ouvrirPageSite(page, 'index.html');
      const bascule = '[data-header-compact-toggle]';
      const etatEntete = () => page.evaluate(() => {
        const rect = (element) => element.getBoundingClientRect();
        const outils = document.querySelector('.header-compact-tools');
        return {
          compact: document.querySelector('.site-header').classList.contains('is-compact'),
          commandes: Array.from(outils.children)
            .filter((element) => rect(element).height > 0)
            .map((element) => ({
              texte: (element.textContent || '').trim().replace(/\s+/g, ' '),
              largeur: Math.round(rect(element).width),
              hauteur: Math.round(rect(element).height),
              panneau: element.matches('[data-customize-settings]'),
            })),
        };
      });

      assert.equal((await etatEntete()).compact, true, 'à 720 px l’en-tête démarre compact');
      const entete = await etatEntete();
      // Une seule commande de réglage : « Personnalisation ». « Réduire », « Parcours »,
      // « Affichage » et « Présentation » en sont devenus les lignes.
      assert.equal(
        entete.commandes.length,
        2,
        `l’en-tête doit garder deux commandes : ${JSON.stringify(entete.commandes)}`
      );
      assert.match(entete.commandes[0].texte, /^Menu$/);
      assert.match(entete.commandes[1].texte, /^Personnalisation/);
      assert.equal(entete.commandes[1].panneau, true, 'la seconde commande est le panneau Personnalisation');
      assert.ok(
        entete.commandes.every((commande) => commande.hauteur >= 32),
        JSON.stringify(entete.commandes)
      );

      // Clavier : Entrée ouvre le panneau ; les quatre réglages y sont des lignes
      // pleine largeur, contenues dans le cadre, plus la commande « Écouter la
      // page » ajoutée le 23 octobre 2026 (cinq blocs, dont quatre réglages).
      await page.focus('.customize-settings > summary');
      await page.keyboard.press('Enter');
      await attendre(page, () => document.querySelector('[data-customize-settings]')?.open === true);
      const lignes = await page.evaluate(() => {
        const panneau = document.querySelector('.customize-settings-panel');
        const cadre = panneau.getBoundingClientRect();
        const style = getComputedStyle(panneau);
        const interieur = cadre.width - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
        return Array.from(panneau.children)
          .filter((element) => element.getBoundingClientRect().height > 0)
          .map((element) => {
            const boite = element.getBoundingClientRect();
            return {
              nom: (typeof element.className === 'string' ? element.className : element.tagName) || element.tagName,
              hauteur: Math.round(boite.height),
              largeur: Math.round(boite.width),
              dansPanneau: boite.left >= cadre.left - 1 && boite.right <= cadre.right + 1,
            };
          })
          .concat([{ interieur: Math.round(interieur) }]);
      });
      const mesureLignes = lignes.slice(0, -1);
      const largeurInterieure = lignes[lignes.length - 1].interieur;
      assert.equal(
        mesureLignes.length,
        7,
        `les six réglages et la lecture à voix haute doivent être dans le panneau : ${JSON.stringify(mesureLignes)}`
      );
      assert.equal(
        mesureLignes.filter((ligne) => ligne.nom.includes('read-aloud')).length,
        1,
        'la commande « Écouter la page » doit être présente une seule fois'
      );
      assert.ok(mesureLignes.every((ligne) => ligne.hauteur >= 32), JSON.stringify(mesureLignes));
      // Chaque réglage porte un repère visuel dessiné : une icône en masque, pas
      // un glyphe de police dont le rendu dépend de la machine.
      const icones = await page.evaluate(() => {
        const panneau = document.querySelector('.customize-settings-panel');
        return Array.from(panneau.querySelectorAll(':scope > details > summary, :scope > button'))
          .filter((element) => element.getBoundingClientRect().height > 0)
          .map((element) => ({
            libelle: (element.textContent || '').trim().slice(0, 18),
            masque: getComputedStyle(element, '::before').maskImage || getComputedStyle(element, '::before').webkitMaskImage,
          }));
      });
      assert.equal(icones.length, 6, JSON.stringify(icones));
      assert.ok(
        icones.every((icone) => icone.masque && icone.masque !== 'none'),
        `chaque réglage doit porter une icône : ${JSON.stringify(icones)}`
      );
      assert.ok(mesureLignes.every((ligne) => ligne.dansPanneau), JSON.stringify(mesureLignes));
      assert.ok(
        mesureLignes.every((ligne) => ligne.largeur >= largeurInterieure - 2),
        `${JSON.stringify(mesureLignes)} pour ${largeurInterieure}px utiles : un réglage n'occupe plus la ligne entière`
      );

      // « Agrandir » bascule l'en-tête sans refermer le panneau : sinon « Réduire »
      // deviendrait inatteignable, le bouton vivant dans ce panneau.
      const largeurAvant = await page.$eval(bascule, (element) => Math.round(element.getBoundingClientRect().width));
      await page.click(bascule);
      await attendre(page, () => !document.querySelector('.site-header').classList.contains('is-compact'));
      assert.equal(
        await page.evaluate(() => document.querySelector('[data-customize-settings]')?.open),
        true,
        'le panneau ne doit pas se refermer sur son propre bouton'
      );
      assert.equal(await page.$eval(bascule, (element) => element.textContent.trim()), 'Réduire');
      assert.equal(
        await page.$eval(bascule, (element) => Math.round(element.getBoundingClientRect().width)),
        largeurAvant,
        'le cadre de la commande ne change pas quand le libellé bascule'
      );
      await page.click(bascule);
      await attendre(page, () => document.querySelector('.site-header').classList.contains('is-compact'));
      assert.equal(await page.$eval(bascule, (element) => element.textContent.trim()), 'Agrandir');

      // Échap referme d'abord le réglage ouvert, puis le panneau.
      await page.click('[data-site-layout-settings] > summary');
      await attendre(page, () => document.querySelector('[data-site-layout-settings]')?.open === true);
      await page.keyboard.press('Escape');
      await attendre(page, () => document.querySelector('[data-site-layout-settings]')?.open === false);
      assert.equal(
        await page.evaluate(() => document.querySelector('[data-customize-settings]')?.open),
        true,
        'le premier Échap ne referme que le réglage ouvert'
      );
      await page.keyboard.press('Escape');
      await attendre(page, () => document.querySelector('[data-customize-settings]')?.open === false);
      assert.equal(
        await page.evaluate(() => document.activeElement?.matches('.customize-settings > summary')),
        true,
        'le focus revient sur la commande « Personnalisation »'
      );

      // Sous 520 px, les deux commandes partagent la grille à parts égales : 32 px
      // de haut, même largeur, quel que soit le libellé.
      await page.setViewport({ width: 500, height: 800, deviceScaleFactor: 1 });
      await attendre(page, () => document.querySelector('.site-header')?.classList.contains('is-compact'), { timeout: 2500 });
      await attendre(page, 
        () => document.querySelector('[data-header-compact-toggle]')?.textContent.trim() === 'Agrandir'
      );
      const rangee = await page.evaluate(() => {
        const rect = (selecteur) => document.querySelector(selecteur).getBoundingClientRect();
        return ['.nav-toggle', '.customize-settings > summary'].map((selecteur) => ({
          largeur: Math.round(rect(selecteur).width),
          hauteur: Math.round(rect(selecteur).height),
        }));
      });
      assert.equal(rangee[0].largeur, rangee[1].largeur, JSON.stringify(rangee));
      assert.equal(rangee[0].hauteur, 32, JSON.stringify(rangee));
      assert.equal(rangee[1].hauteur, 32, JSON.stringify(rangee));

      // À 320 px, les deux libellés tiennent entiers dans leur bouton : aucune
      // commande n'est rognée, et les deux gardent la même largeur.
      await page.setViewport({ width: 320, height: 800, deviceScaleFactor: 1 });
      await attendre(page, () => document.querySelector('.site-header')?.classList.contains('is-compact'), { timeout: 2500 });
      const commandes320 = await page.evaluate(() => {
        const mesurer = (selecteur) => {
          const element = document.querySelector(selecteur);
          const cadre = element.getBoundingClientRect();
          return {
            largeur: Math.round(cadre.width),
            hauteur: Math.round(cadre.height),
            scrollWidth: element.scrollWidth,
            clientWidth: element.clientWidth,
          };
        };
        return ['.nav-toggle', '.customize-settings > summary'].map(mesurer);
      });
      assert.ok(
        commandes320.every((commande) => commande.scrollWidth <= commande.clientWidth + 1),
        `les deux commandes gardent leur libellé entier à 320 px : ${JSON.stringify(commandes320)}`
      );
      assert.ok(commandes320.every((commande) => commande.hauteur === 32), JSON.stringify(commandes320));
      assert.equal(commandes320[0].largeur, commandes320[1].largeur, JSON.stringify(commandes320));

      // Jusqu'à 240 px, le panneau reste dans l'écran et ses lignes restent dans
      // le panneau, sans débordement horizontal de la page.
      for (const largeur of [240]) {
        await page.setViewport({ width: largeur, height: 800, deviceScaleFactor: 1 });
        await ouvrirPersonnalisation(page);
        const etat = await page.evaluate(() => {
          const panneau = document.querySelector('.customize-settings-panel');
          const cadre = panneau.getBoundingClientRect();
          const debordement = document.documentElement.scrollWidth - document.documentElement.clientWidth;
          const lignes = Array.from(panneau.children)
            .filter((element) => element.getBoundingClientRect().height > 0)
            .map((element) => {
              const boite = element.getBoundingClientRect();
              return {
                nom: typeof element.className === 'string' ? element.className : element.tagName,
                left: Math.round(boite.left),
                right: Math.round(boite.right),
                hauteur: Math.round(boite.height),
              };
            });
          return {
            viewport: window.innerWidth,
            gauche: Math.round(cadre.left),
            droite: Math.round(cadre.right),
            debordement,
            lignes,
          };
        });
        assert.ok(etat.gauche >= -1 && etat.droite <= etat.viewport + 1, `${largeur}px : ${JSON.stringify(etat)}`);
        // Six réglages — dont « Apparence » (7 novembre 2026) et
        // « Accessibilité » (12 novembre 2026) — et la lecture à voix haute
        // du 23 octobre 2026.
        assert.ok(etat.lignes.length === 7, `${largeur}px : ${JSON.stringify(etat.lignes)}`);
        assert.ok(
          etat.lignes.every((ligne) => ligne.left >= etat.gauche - 1 && ligne.right <= etat.droite + 1),
          `${largeur}px : une ligne sort du panneau ${JSON.stringify(etat.lignes)}`
        );
        assert.ok(
          etat.lignes.every((ligne) => ligne.hauteur >= 32),
          `${largeur}px : une ligne descend sous 32 px ${JSON.stringify(etat.lignes)}`
        );
        assert.ok(etat.debordement <= 1, `${largeur}px : débordement de ${etat.debordement}px`);
      }
    } finally {
      await page.close();
    }
  });

  // Retour d'usage du 5 novembre 2026 : « le mode réduit saute au moment où l'on
  // clic sur un élément du menu » en vue ordinateur. Chaque entrée du menu
  // charge une autre page ; l'en-tête y repartait du seul format de fenêtre, et
  // passait de 49 px à 198 px à 1 440 px. L'essai rejoue le geste, mesure la
  // hauteur au chargement de la page d'arrivée, et vérifie les deux sens de la
  // bascule : « Réduire » mémorisé, puis « Agrandir » mémorisé.
  await executer('Mode réduit : une entrée du menu ne fait pas sauter l’en-tête sur ordinateur', async () => {
    const page = await creerPage({ width: 1440, height: 900 });
    const etatEntete = () => page.evaluate(() => {
      const entete = document.querySelector('.site-header');
      const bascule = document.querySelector('[data-header-compact-toggle]');
      const navigation = document.querySelector('[data-primary-navigation]');
      let preference = null;
      try { preference = localStorage.getItem('mrsc-entete-compacte'); } catch (_erreur) { /* stockage refusé */ }
      return {
        compact: entete?.classList.contains('is-compact'),
        racine: document.documentElement.classList.contains('entete-compacte'),
        hauteur: Math.round(entete?.getBoundingClientRect().height || 0),
        libelle: bascule?.textContent.trim(),
        aria: bascule?.getAttribute('aria-expanded'),
        menuOuvert: navigation?.classList.contains('is-open'),
        preference,
      };
    });
    const naviguerParLeMenu = async (lien) => {
      await page.click('[data-menu-toggle]');
      await attendre(page, () => document.querySelector('[data-primary-navigation]')?.classList.contains('is-open'));
      await Promise.all([
        page.waitForNavigation({ waitUntil: 'domcontentloaded', timeout: 60000 }),
        page.click(`[data-primary-navigation] a[href="${lien}"]`),
      ]);
    };
    try {
      await ouvrirPageSite(page, 'index.html');
      const initial = await etatEntete();
      assert.equal(initial.compact, false, 'sans choix explicite, l’en-tête démarre agrandi sur ordinateur');
      assert.equal(initial.preference, null, 'aucune préférence ne doit être écrite au premier chargement');

      await ouvrirPersonnalisation(page);
      await page.click('[data-header-compact-toggle]');
      await attendre(page, () => document.querySelector('.site-header')?.classList.contains('is-compact'));
      const reduit = await etatEntete();
      assert.equal(reduit.compact, true, '« Réduire » doit compacter l’en-tête');
      assert.equal(reduit.racine, true, 'la racine doit porter « entete-compacte »');
      assert.equal(reduit.libelle, 'Agrandir');
      assert.equal(reduit.aria, 'false');
      assert.equal(reduit.preference, 'oui', 'le choix doit être écrit pour la page suivante');
      assert.ok(reduit.hauteur < 100, `l’en-tête réduit mesure ${reduit.hauteur} px`);

      // Le geste signalé : ouvrir le menu, cliquer une entrée, lire la page
      // d'arrivée dès DOMContentLoaded — pas après un délai qui masquerait un
      // éclair d'en-tête agrandi.
      await naviguerParLeMenu('documents.html');
      const apres = await etatEntete();
      assert.equal(apres.compact, true,
        `le mode réduit a sauté au clic sur une entrée du menu : ${JSON.stringify(apres)}`);
      assert.equal(apres.racine, true, 'la classe de racine a sauté aussi');
      assert.equal(apres.hauteur, reduit.hauteur,
        `l’en-tête est passé de ${reduit.hauteur} px à ${apres.hauteur} px au clic`);
      assert.equal(apres.libelle, 'Agrandir', 'la bascule annonce encore « Réduire » sur la page d’arrivée');
      assert.equal(apres.aria, 'false');
      assert.equal(apres.menuOuvert, false, 'le menu doit arriver fermé sur la nouvelle page');
      assert.equal(apres.preference, 'oui');

      // Le format du signalement d'octobre : un téléphone en « aperçu
      // ordinateur » annonce une fenêtre large et basse (980 × 440).
      await page.setViewport({ width: 980, height: 440, deviceScaleFactor: 1 });
      await naviguerParLeMenu('apprendre.html');
      const apercu = await etatEntete();
      assert.equal(apercu.compact, true,
        `le mode réduit a sauté à 980 × 440 : ${JSON.stringify(apercu)}`);
      assert.equal(apercu.hauteur, reduit.hauteur,
        `l’en-tête a sauté de ${reduit.hauteur} px à ${apercu.hauteur} px en aperçu ordinateur`);

      // Le choix inverse ne doit pas ressusciter l'en-tête réduit : « Agrandir »
      // vaut décision, pas simple état de la page en cours.
      await ouvrirPersonnalisation(page);
      await page.click('[data-header-compact-toggle]');
      await attendre(page, () => !document.querySelector('.site-header')?.classList.contains('is-compact'));
      const agrandi = await etatEntete();
      assert.equal(agrandi.preference, 'non', '« Agrandir » doit être mémorisé aussi');
      assert.ok(agrandi.hauteur > reduit.hauteur + 50, `l’en-tête agrandi mesure ${agrandi.hauteur} px`);
      await naviguerParLeMenu('index.html');
      const retour = await etatEntete();
      assert.equal(retour.compact, false,
        `l’en-tête réduit est revenu sans que la personne le redemande : ${JSON.stringify(retour)}`);
      assert.equal(retour.libelle, 'Réduire');
      assert.equal(retour.preference, 'non');
    } finally {
      await page.close();
    }
  });

  // Retour d'usage du 5 novembre 2026 : « le comportement du bouton menu
  // n'était pas Fidel en terme de rendu ni visuels » face à « Personnalisation ».
  // Les deux panneaux avaient été unifiés, pas les deux commandes : relevé en
  // Chromium, 14 px contre 12,8 px de police, 10,4 px contre 10 px de
  // gouttière, `nowrap` d'un seul côté, deux transitions de durées différentes.
  // L'essai compare les styles **calculés**, pas les déclarations, et comme un
  // seul panneau peut être ouvert à la fois, il compare fermé à fermé puis
  // ouvert à ouvert — jamais un bouton ouvert à un bouton fermé.
  await executer('Boutons « Menu » et « Personnalisation » : même habillage mesuré', async () => {
    const proprietes = [
      'background-color', 'color', 'border-top-width', 'border-right-width',
      'border-bottom-width', 'border-left-width', 'border-top-color',
      'border-radius', 'box-shadow', 'padding-top', 'padding-right',
      'padding-bottom', 'padding-left', 'min-width', 'min-height',
      'font-family', 'font-size', 'font-weight', 'line-height',
      'letter-spacing', 'text-align', 'white-space', 'cursor',
      'transition-property', 'transition-duration', 'outline-width',
      'outline-color', 'outline-offset',
    ];
    const lire = (page) => page.evaluate((props) => {
      const relever = (selecteur) => {
        const style = getComputedStyle(document.querySelector(selecteur));
        const valeurs = {};
        for (const p of props) valeurs[p] = style.getPropertyValue(p).trim();
        return valeurs;
      };
      return {
        menu: relever('.nav-toggle'),
        personnalisation: relever('.customize-settings > summary'),
      };
    }, proprietes);
    const basculer = (page, cible) => page.evaluate((nom) => {
      const navigation = document.querySelector('.nav-links');
      const bouton = document.querySelector('.nav-toggle');
      const details = document.querySelector('.customize-settings');
      if (details.open) details.querySelector('summary').click();
      if (navigation.classList.contains('is-open')) bouton.click();
      if (nom === 'menu') bouton.click();
      else details.querySelector('summary').click();
    }, cible);
    // Le fond des commandes transite en 0,15 s : lire pendant la transition
    // donne une valeur intermédiaire, qui dépend de la charge du runner
    // (vu en CI le 25 décembre 2026 : 0,055 mesuré contre 0,13 attendu après
    // 320 ms d’attente fixe ; revu le 26 décembre 2026 malgré une première
    // stabilité à deux lectures — la charge peut figer la valeur interpolée
    // entre deux lectures espacées de 60 ms). On exige donc trois lectures
    // identiques espacées de 100 ms, et au moins 500 ms écoulées depuis le
    // basculement, avant de tenir la valeur pour finale.
    const lireStable = async (page, cle) => {
      const depart = Date.now();
      let precedent = null;
      let identiques = 0;
      for (let essai = 0; essai < 80; essai++) {
        const valeur = (await lire(page))[cle]['background-color'];
        if (valeur === precedent) identiques += 1;
        else { precedent = valeur; identiques = 0; }
        if (identiques >= 2 && Date.now() - depart >= 500) return (await lire(page))[cle];
        await new Promise((resoudre) => setTimeout(resoudre, 100));
      }
      return (await lire(page))[cle];
    };
    const formats = [
      { width: 390, height: 844, texte: null },
      { width: 980, height: 440, texte: null },
      { width: 1440, height: 900, texte: '130' },
    ];
    for (const format of formats) {
      const page = await creerPage({ width: format.width, height: format.height });
      try {
        if (format.texte) {
          await page.evaluateOnNewDocument((niveau) => {
            try { localStorage.setItem('mrsc-texte-cran', niveau); } catch (_e) { /* stockage refusé */ }
          }, format.texte);
        }
        await ouvrirPageSite(page, 'index.html');
        await attendre(page, () => getComputedStyle(document.querySelector('.nav-toggle')).display !== 'none');
        const fermes = await lire(page);
        for (const p of proprietes) {
          assert.equal(
            fermes.menu[p], fermes.personnalisation[p],
            `commandes fermées à ${format.width} px : ${p} diverge (${fermes.menu[p]} / ${fermes.personnalisation[p]})`
          );
        }
        await basculer(page, 'menu');
        await attendre(page, () => document.querySelector('.nav-links')?.classList.contains('is-open'));
        const menuOuvert = await lireStable(page, 'menu');
        await basculer(page, 'perso');
        await attendre(page, () => document.querySelector('.customize-settings')?.open === true);
        const personnalisationOuverte = await lireStable(page, 'personnalisation');
        for (const p of proprietes) {
          assert.equal(
            menuOuvert[p], personnalisationOuverte[p],
            `commandes ouvertes à ${format.width} px : ${p} diverge (${menuOuvert[p]} / ${personnalisationOuverte[p]})`
          );
        }
      } finally {
        await page.close();
      }
    }
  });

  await executer('Panneaux Affichage et Présentation visibles aux largeurs 320 et 1440 px', async () => {
    const page = await creerPage({ width: 320, height: 800 });
    try {
      const pages = [
        'index.html',
        'apprendre.html',
        'apprendre/fiches/maths-budget.html',
        'ia-societe.html',
        'transparence.html',
        '404.html',
      ];
      for (const route of pages) {
        for (const width of [320, 1440]) {
          await page.setViewport({ width, height: 850, deviceScaleFactor: 1 });
          await ouvrirPageSite(page, route);
          await verifierPanneauReplie(page, '.display-settings-panel');
          await verifierPanneauReplie(page, '.layout-settings-panel');
          await verifierPanneauReplie(page, '.site-journey-panel');
          const debordement = await page.evaluate(() => ({
            viewport: window.innerWidth,
            document: document.documentElement.scrollWidth,
          }));
          assert.ok(
            debordement.document <= debordement.viewport + 1,
            `${route} déborde à ${width}px : ${JSON.stringify(debordement)}`
          );
          if (width !== 320) continue;

          await ouvrirPersonnalisation(page);
          await page.click('[data-display-settings] > summary');
          await attendre(page, () => document.querySelector('[data-display-settings]')?.open === true);
          await verifierPanneauDansViewport(page, '.display-settings-panel');
          await ouvrirPanneau(page);
          await verifierPanneauDansViewport(page, '.layout-settings-panel');
        }
      }
      await page.setViewport({ width: 667, height: 375, deviceScaleFactor: 1 });
      await ouvrirPageSite(page, 'index.html');
      const paysage = await page.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
      assert.ok(paysage.document <= paysage.viewport + 1, `débordement en paysage court : ${JSON.stringify(paysage)}`);
      await ouvrirPersonnalisation(page);
      await page.click('[data-display-settings] > summary');
      await attendre(page, () => document.querySelector('[data-display-settings]')?.open === true);
      await verifierPanneauDansViewport(page, '.display-settings-panel');
      await ouvrirPanneau(page);
      await verifierPanneauDansViewport(page, '.layout-settings-panel');
    } finally {
      await page.close();
    }
  });

  // Le 30 octobre 2026, un téléphone en « aperçu ordinateur » a montré le panneau
  // « Personnalisation » sorti par la gauche de la fenêtre, libellés rognés
  // (« grandir », « arcours », « ffichage »). Deux règles de format successives
  // l'avaient laissé passer ; la réponse n'est pas une troisième règle mais un
  // placement mesuré (voir `placerPanneauPersonnalisation` dans site.js).
  //
  // Cet essai éprouve donc deux choses, et la seconde est la vraie promesse :
  //   1. à l'ouverture, dans huit formats dont plusieurs « larges et bas » ;
  //   2. **pendant que le panneau est ouvert**, quand la fenêtre change de
  //      taille — redimensionner, tourner, changer de zoom : le panneau doit
  //      se replacer sans être refermé puis rouvert.
  await executer('Panneau « Personnalisation » placé à la mesure, y compris quand la fenêtre change', async () => {
    const page = await creerPage({ width: 980, height: 440 });
    // Une exception dans le calcul de placement serait sinon muette : le
    // panneau garderait simplement la géométrie de la feuille de style, et
    // l'échec parlerait de positions au lieu de parler de la cause.
    const erreursPage = [];
    page.on('pageerror', (erreur) => erreursPage.push(String(erreur && erreur.message ? erreur.message : erreur)));
    const mesurerPanneau = async () => ({
      // L'état ouvert est propre au `<details>` de « Personnalisation » : il dit
      // si l'essai a ouverture ou restauration, et l'échec le nomme.
      ouvert: await page.evaluate(() => document.querySelector('[data-customize-settings]')?.open === true),
      ...(await mesurerPanneauFlottant(page, '.customize-settings-panel')),
    });
    const verifierPlacement = (mesure, contexte) => {
      assert.equal(mesure.ouvert, true, `le panneau doit rester ouvert — ${contexte}`);
      // Le marqueur est posé par `placerPanneauPersonnalisation` elle-même : s'il
      // manque, la géométrie mesurée est celle de la feuille de style, et le
      // reste des assertions parlerait d'autre chose que du placement.
      assert.equal(mesure.placement, 'mesure',
        `le placement mesuré ne s'est pas exécuté — ${contexte} : style « ${mesure.styleEnLigne} »`
        + (erreursPage.length ? ` · exceptions de page : ${erreursPage.join(' | ')}` : ' · aucune exception de page'));
      assert.ok(mesure.gauche >= -1, `le panneau sort par la gauche — ${contexte} : ${JSON.stringify(mesure)}`);
      assert.ok(mesure.droite <= mesure.largeurVue + 1, `le panneau sort par la droite — ${contexte} : ${JSON.stringify(mesure)}`);
      assert.ok(mesure.haut >= -1, `le panneau sort par le haut — ${contexte} : ${JSON.stringify(mesure)}`);
      assert.ok(mesure.bas <= mesure.hauteurVue + 1, `le panneau sort par le bas — ${contexte} : ${JSON.stringify(mesure)}`);
      // 160 px minimum : c'est la borne écrite dans le placement, sous laquelle
      // le panneau cesserait d'être utilisable même en défilant.
      assert.ok(mesure.hauteur >= 160, `le panneau est écrasé — ${contexte} : ${JSON.stringify(mesure)}`);
      const plancher = Math.min(260, mesure.largeurVue - 16);
      assert.ok(mesure.largeur >= plancher, `le panneau est trop étroit — ${contexte} : ${JSON.stringify(mesure)}`);
      assert.deepEqual(
        mesure.lignes.filter((ligne) => ligne.gauche < -1 || ligne.droite > mesure.largeurVue + 1),
        [],
        `des libellés sortent de la fenêtre — ${contexte}`
      );
    };
    try {
      const formats = [
        [980, 440, 'aperçu ordinateur, large et bas'],
        [1024, 500, 'fenêtre large et basse'],
        [1440, 1000, 'bureau ordinaire, en-tête compact'],
        [1366, 768, 'portable courant'],
        [800, 500, 'paysage court'],
        [667, 375, 'téléphone en paysage'],
        [390, 844, 'téléphone en portrait'],
        [240, 800, 'fenêtre étroite'],
      ];
      for (const [largeur, hauteur, nom] of formats) {
        await page.setViewport({ width: largeur, height: hauteur, deviceScaleFactor: 1 });
        await ouvrirPageSite(page, 'index.html');
        // Un `<details open>` restauré par le navigateur n'émet aucun `toggle` :
        // l'essai note donc si le panneau était déjà ouvert, pour que l'échec
        // dise « restauré » plutôt que « placement absent ».
        const ouvertAuChargement = await page.evaluate(
          () => document.querySelector('[data-customize-settings]')?.open === true
        );
        // Ce mode n'est pas reconnu comme compact par la requête du site : c'est
        // l'utilisateur qui réduit l'en-tête. L'essai le fait comme lui.
        const compact = await page.evaluate(
          () => document.querySelector('.site-header').classList.contains('is-compact')
        );
        if (!compact) {
          await ouvrirPersonnalisation(page);
          await page.click('[data-header-compact-toggle]');
          await attendre(page, 
            () => document.querySelector('.site-header').classList.contains('is-compact')
          );
        }
        await ouvrirPersonnalisation(page);
        verifierPlacement(
          await mesurerPanneau(),
          `${nom} (${largeur} × ${hauteur})${ouvertAuChargement ? ', panneau restauré ouvert au chargement' : ''}`
        );
      }

      // Le panneau reste ouvert : c'est la fenêtre qui change. Rien ne dit au
      // script de le replacer sinon les écouteurs branchés à sa création.
      for (const [largeur, hauteur, nom] of [
        [1440, 1000, 'élargi'],
        [980, 440, 'écrasé en hauteur'],
        [420, 900, 'rétréci en largeur'],
        [1920, 1080, 'plein écran'],
      ]) {
        await page.setViewport({ width: largeur, height: hauteur, deviceScaleFactor: 1 });
        // Une image d'animation laisse au navigateur le temps d'appliquer la
        // nouvelle taille avant la mesure — et au ResizeObserver, le cas échéant.
        await page.evaluate(() => new Promise((suite) => requestAnimationFrame(() => requestAnimationFrame(suite))));
        verifierPlacement(await mesurerPanneau(), `redimensionné vers ${nom} (${largeur} × ${hauteur})`);
      }
    } finally {
      await page.close();
    }
  });

  // Le 5 novembre 2026, le panneau du menu s'ouvrait encore par paliers : pleine
  // largeur sous 1260 px, gouttières négatives sous 760 et 520, plafond de
  // hauteur dans une troisième règle. Il ne se déployait donc pas comme le
  // panneau posé à côté de lui dans le même en-tête. Cet essai vérifie la
  // promesse qui remplace ces règles : **même déploiement**, mesuré, borné,
  // défilable, ancré au bouton — et une seule conséquence voulue, la couleur.
  await executer('Panneau du menu placé à la mesure, comme « Personnalisation »', async () => {
    const page = await creerPage({ width: 980, height: 440 });
    const erreursPage = [];
    page.on('pageerror', (erreur) => erreursPage.push(String(erreur && erreur.message ? erreur.message : erreur)));
    const nav = '[data-primary-navigation]';
    const ouvrirMenu = async () => {
      await page.click('[data-menu-toggle]');
      await attendre(page, () => document.querySelector('[data-primary-navigation]')?.classList.contains('is-open'));
    };
    const verifierMenu = (mesure, contexte) => {
      assert.ok(mesure, `le panneau du menu est introuvable — ${contexte}`);
      assert.equal(mesure.placement, 'mesure',
        `le placement mesuré ne s'est pas exécuté — ${contexte} : style « ${mesure.styleEnLigne} »`
        + (erreursPage.length ? ` · exceptions de page : ${erreursPage.join(' | ')}` : ' · aucune exception de page'));
      // Les mêmes bornes que pour « Personnalisation », à la marge près : si ce
      // panneau avait gardé une géométrie propre, c'est ici qu'elle se verrait.
      assert.ok(mesure.gauche >= -1, `le menu sort par la gauche — ${contexte} : ${JSON.stringify(mesure)}`);
      assert.ok(mesure.droite <= mesure.largeurVue + 1, `le menu sort par la droite — ${contexte} : ${JSON.stringify(mesure)}`);
      assert.ok(mesure.haut >= -1, `le menu sort par le haut — ${contexte} : ${JSON.stringify(mesure)}`);
      assert.ok(mesure.bas <= mesure.hauteurVue + 1, `le menu sort par le bas — ${contexte} : ${JSON.stringify(mesure)}`);
      assert.ok(mesure.hauteur >= 160, `le menu est écrasé — ${contexte} : ${JSON.stringify(mesure)}`);
      // La largeur voulue par la feuille est `clamp(300px, 22rem, 380px)`, bornée
      // à la fenêtre moins deux marges de 8 px : c'est le plancher à tenir.
      const plancher = Math.min(300, mesure.largeurVue - 16);
      assert.ok(mesure.largeur >= plancher, `le menu est trop étroit — ${contexte} : ${JSON.stringify(mesure)}`);
      assert.deepEqual(
        mesure.lignes.filter((ligne) => ligne.gauche < -1 || ligne.droite > mesure.largeurVue + 1),
        [],
        `des entrées de menu sortent de la fenêtre — ${contexte}`
      );
      assert.ok(['auto', 'scroll'].includes(mesure.defilant),
        `le menu n'est pas défilable (overflow-y: ${mesure.defilant}) : sur un écran court, `
        + `ses dernières entrées seraient inatteignables — ${contexte}`);
    };
    try {
      // Des formats où la navigation est réellement repliée : tous sous 1260 px.
      for (const [largeur, hauteur, nom] of [
        [1260, 800, 'juste au seuil de repli'],
        [980, 440, 'fenêtre large et basse'],
        [844, 390, 'téléphone en paysage, le format du défaut du 23 octobre'],
        [667, 375, 'téléphone en paysage court'],
        [390, 844, 'téléphone en portrait'],
        [240, 800, 'fenêtre étroite'],
      ]) {
        await page.setViewport({ width: largeur, height: hauteur, deviceScaleFactor: 1 });
        await ouvrirPageSite(page, 'index.html');
        const flottant = await page.evaluate(() => document.documentElement.classList.contains('menu-flottant'));
        assert.equal(flottant, true,
          `la classe « menu-flottant » manque alors que le bouton « Menu » est affiché — ${nom} (${largeur} × ${hauteur})`);
        await ouvrirMenu();
        verifierMenu(await mesurerPanneauFlottant(page, nav), `${nom} (${largeur} × ${hauteur})`);
      }

      // Le panneau reste ouvert : c'est la fenêtre qui change. Le replacer est
      // le travail des écoutes partagées avec « Personnalisation ». Tous ces
      // formats restent **dans le même mode d'en-tête** que le dernier de la
      // boucle précédente (240 × 800) : franchir ce seuil referme le menu, et
      // c'est un autre cas, éprouvé juste après.
      for (const [largeur, hauteur, nom] of [
        [420, 900, 'élargi de 180 px'],
        [600, 800, 'portable étroit'],
        [760, 500, 'juste au seuil du mode compact'],
      ]) {
        await page.setViewport({ width: largeur, height: hauteur, deviceScaleFactor: 1 });
        await page.evaluate(() => new Promise((suite) => requestAnimationFrame(() => requestAnimationFrame(suite))));
        verifierMenu(await mesurerPanneauFlottant(page, nav), `redimensionné vers ${nom} (${largeur} × ${hauteur})`);
      }

      // Franchir le seuil du mode compact n'est pas un redimensionnement
      // ordinaire : le site referme alors le menu lui-même (comportement
      // délibéré, celui du 23 octobre 2026 sur l'en-tête). L'essai le dit au
      // lieu de l'appeler un écrasement — et vérifie que la fermeture **rend les
      // coordonnées**, sinon la réouverture montrerait une image du panneau à la
      // taille du format précédent.
      await page.setViewport({ width: 900, height: 700, deviceScaleFactor: 1 });
      await page.evaluate(() => new Promise((suite) => requestAnimationFrame(() => requestAnimationFrame(suite))));
      const franchissement = await page.evaluate(() => ({
        ouvert: document.querySelector('[data-primary-navigation]')?.classList.contains('is-open'),
        style: (document.querySelector('[data-primary-navigation]')?.getAttribute('style') || '').trim(),
        placement: document.querySelector('[data-primary-navigation]')?.dataset.placement || null,
      }));
      assert.equal(franchissement.ouvert, false,
        `le menu reste ouvert après un changement de mode d'en-tête : ${JSON.stringify(franchissement)}`);
      assert.equal(franchissement.style, '',
        `le panneau fermé garde des coordonnées mesurées : ${JSON.stringify(franchissement)}`);
      assert.equal(franchissement.placement, null,
        `le panneau fermé annonce encore un placement mesuré : ${JSON.stringify(franchissement)}`);
      await ouvrirMenu();
      verifierMenu(await mesurerPanneauFlottant(page, nav), 'rouvert à 900 × 700 après franchissement du seuil compact');

      // Au-delà du seuil de repli, la navigation reprend sa place en ligne : le
      // panneau doit se refermer et rendre les coordonnées qu'il tenait du
      // calcul, sans quoi elles s'appliqueraient à une barre en ligne.
      await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 1 });
      await page.evaluate(() => new Promise((suite) => requestAnimationFrame(() => requestAnimationFrame(suite))));
      const apres = await page.evaluate(() => ({
        flottant: document.documentElement.classList.contains('menu-flottant'),
        ouvert: document.querySelector('[data-primary-navigation]')?.classList.contains('is-open'),
        style: document.querySelector('[data-primary-navigation]')?.getAttribute('style') || '',
        expanded: document.querySelector('[data-menu-toggle]')?.getAttribute('aria-expanded'),
        placement: document.querySelector('[data-primary-navigation]')?.dataset.placement || null,
      }));
      assert.equal(apres.flottant, false, `la classe « menu-flottant » survit à 1440 px : ${JSON.stringify(apres)}`);
      assert.equal(apres.ouvert, false, `le menu reste ouvert alors que la navigation est en ligne : ${JSON.stringify(apres)}`);
      assert.equal(apres.expanded, 'false', `« Menu » annonce encore un panneau ouvert : ${JSON.stringify(apres)}`);
      assert.equal(apres.style.trim(), '', `des coordonnées mesurées restent sur la navigation en ligne : ${JSON.stringify(apres)}`);
      assert.equal(apres.placement, null, `le panneau refermé annonce encore un placement mesuré : ${JSON.stringify(apres)}`);

      // Le second régime de repli : à 130 % de taille de texte, les dix entrées
      // ne tiennent plus sur une ligne, même à 1440 px. La classe doit suivre.
      // La taille du texte se règle dans le sous-panneau « Affichage » : sans
      // l'ouvrir, les boutons ne sont pas atteignables, et le clic échouerait
      // sur un nœud caché au lieu de parler du sujet de l'essai.
      await ouvrirPersonnalisation(page);
      await page.click('[data-display-settings] > summary');
      await attendre(page, () => document.querySelector('[data-display-settings]')?.open === true);
      await page.click('[data-text-increase]');
      await page.click('[data-text-increase]');
      await attendre(page, () => document.documentElement.classList.contains('menu-flottant'));
      await ouvrirMenu();
      verifierMenu(
        await mesurerPanneauFlottant(page, nav),
        '1440 px à 130 % de taille de texte, navigation repliée par le texte'
      );
    } finally {
      await page.close();
    }
  });

  await executer('320 px à 130 % avec contraste et espacement renforcés sur le site et le simulateur', async () => {
    const pageSite = await creerPage({ width: 320, height: 800 });
    try {
      await ouvrirPageSite(pageSite, 'index.html');
      await ouvrirPersonnalisation(pageSite);
      await pageSite.click('[data-display-settings] > summary');
      await pageSite.click('[data-text-increase]');
      await pageSite.click('[data-text-increase]');
      await pageSite.click('[data-contrast-toggle]');
      await pageSite.click('[data-spacing-toggle]');
      const niveauSite = await pageSite.$eval('[data-text-size-level]', (element) => element.textContent.trim());
      assert.match(niveauSite, /130/);
      await verifierPanneauDansViewport(pageSite, '.display-settings-panel');
      await ouvrirPanneau(pageSite);
      await verifierPanneauDansViewport(pageSite, '.layout-settings-panel');
      await pageSite.click('[data-site-layout-settings] input[name="mrsc-site-layout"][value="panorama"]');
      await attendre(pageSite, () => document.documentElement.dataset.layout === 'panorama');
      const etatSite = await pageSite.evaluate(() => ({
        largeurDocument: document.documentElement.scrollWidth,
        largeurFenetre: innerWidth,
        contraste: document.documentElement.classList.contains('contraste-renforce'),
        espacement: document.documentElement.classList.contains('espacement-renforce'),
      }));
      assert.equal(etatSite.contraste, true);
      assert.equal(etatSite.espacement, true);
      assert.ok(etatSite.largeurDocument <= etatSite.largeurFenetre + 1, JSON.stringify(etatSite));
    } finally {
      await pageSite.close();
    }

    const pageSimulateur = await creerPage({ width: 320, height: 800 }, { bloquerExterne: true });
    try {
      await ouvrirSimulateur(pageSimulateur);
      await pageSimulateur.click('[data-sim-text-increase]');
      await pageSimulateur.click('[data-sim-text-increase]');
      await pageSimulateur.click('[data-sim-contrast]');
      await pageSimulateur.click('[data-sim-spacing]');
      const niveauSimulateur = await pageSimulateur.$eval('[data-sim-text-level]', (element) => element.textContent.trim());
      assert.match(niveauSimulateur, /130/);
      await ouvrirPanneau(pageSimulateur);
      await verifierPanneauDansViewport(pageSimulateur, '.site-layout-panel');
      await pageSimulateur.click('[data-site-layout-settings] input[name="mrsc-site-layout"][value="panorama"]');
      await attendre(pageSimulateur, () => document.documentElement.dataset.layout === 'panorama');
      const etatSimulateur = await pageSimulateur.evaluate(() => ({
        largeurDocument: document.documentElement.scrollWidth,
        largeurFenetre: innerWidth,
        contraste: document.documentElement.classList.contains('contraste-renforce'),
        espacement: document.documentElement.classList.contains('espacement-renforce'),
        parcours: (() => {
          const d = document.querySelector('[data-site-journey]');
          const b = document.querySelector('.site-return-bar');
          const rect = (element) => { const r = element?.getBoundingClientRect(); return r && { left: Math.round(r.left), right: Math.round(r.right), top: Math.round(r.top), bottom: Math.round(r.bottom), width: Math.round(r.width) }; };
          return { tag: d?.tagName, open: d?.open, display: d && getComputedStyle(d).display, bar: rect(b), details: rect(d), panel: rect(d?.querySelector('.site-journey-panel')) };
        })(),
        scrollsInternes: Array.from(document.querySelectorAll('body *'))
          .filter((element) => !element.closest('table') && element.scrollWidth > element.clientWidth + 1)
          .slice(0, 12)
          .map((element) => ({ tag: element.tagName, id: element.id, classes: typeof element.className === 'string' ? element.className : '', client: element.clientWidth, scroll: element.scrollWidth, text: (element.textContent || '').trim().slice(0, 120) })),
        debordements: Array.from(document.querySelectorAll('body *'))
          .map((element) => ({ element, rectangle: element.getBoundingClientRect() }))
          .filter(({ element, rectangle }) => !element.closest('table') && (rectangle.right > innerWidth + 1 || rectangle.left < -1))
          .sort((a, b) => b.rectangle.right - a.rectangle.right)
          .slice(0, 12)
          .map(({ element, rectangle }) => ({
            tag: element.tagName,
            id: element.id,
            classes: typeof element.className === 'string' ? element.className : '',
            left: Math.round(rectangle.left),
            right: Math.round(rectangle.right),
            width: Math.round(rectangle.width),
            scrollWidth: element.scrollWidth,
          })),
      }));
      assert.equal(etatSimulateur.contraste, true);
      assert.equal(etatSimulateur.espacement, true);
      assert.ok(etatSimulateur.largeurDocument <= etatSimulateur.largeurFenetre + 1, JSON.stringify(etatSimulateur));
      await pageSimulateur.keyboard.press('Escape');
      await attendre(pageSimulateur, () => document.querySelector('[data-site-layout-settings]')?.open === false);
      await verifierPanneauReplie(pageSimulateur, '.site-layout-panel');
      await pageSimulateur.click('[data-site-journey] > summary');
      await attendre(pageSimulateur, () => document.querySelector('[data-site-journey]')?.open === true);
      await verifierPanneauDansViewport(pageSimulateur, '.site-journey-panel');
      await pageSimulateur.keyboard.press('Escape');
      await attendre(pageSimulateur, () => document.querySelector('[data-site-journey]')?.open === false);
      await verifierPanneauReplie(pageSimulateur, '.site-journey-panel');
      await ouvrirPanneau(pageSimulateur);
      await pageSimulateur.setViewport({ width: 320, height: 375, deviceScaleFactor: 1 });
      await verifierPanneauDansViewport(pageSimulateur, '.site-layout-panel');
      const paysageSimulateur = await pageSimulateur.evaluate(() => ({ viewport: innerWidth, document: document.documentElement.scrollWidth }));
      assert.ok(paysageSimulateur.document <= paysageSimulateur.viewport + 1, JSON.stringify(paysageSimulateur));
    } finally {
      await pageSimulateur.close();
    }
  });

  await executer('Choix utilisable pendant la visite quand localStorage est bloqué', async () => {
    const page = await creerPage({ width: 320, height: 800 }, { stockageBloque: true });
    const erreursPage = [];
    page.on('pageerror', (error) => erreursPage.push(error.message));
    try {
      await ouvrirPageSite(page, 'index.html');
      await ouvrirPanneau(page);
      await page.click('[data-site-layout-settings] input[name="mrsc-site-layout"][value="lecture"]');
      await attendre(page, () => document.documentElement.dataset.layout === 'lecture');
      const acces = await page.evaluate(() => {
        try { localStorage.getItem('mrsc-mise-en-page'); return false; }
        catch (_error) { return true; }
      });
      assert.equal(acces, true, 'le navigateur doit bien simuler un stockage refusé');
      // Le 5 novembre 2026 : la préférence du mode réduit rejoint les réglages
      // locaux. Sans stockage, le format décide seul au chargement (à 320 px,
      // « Agrandir »), mais la bascule doit rester utilisable pendant la visite
      // et l'échec d'écriture ne doit lever aucune exception de page.
      assert.equal(
        await page.$eval('[data-header-compact-toggle]', (element) => element.textContent.trim()),
        'Agrandir',
        'sans préférence écrite, le format de fenêtre décide du mode réduit'
      );
      await page.click('[data-header-compact-toggle]');
      await attendre(page, () => !document.querySelector('.site-header')?.classList.contains('is-compact'));
      assert.equal(
        await page.$eval('[data-header-compact-toggle]', (element) => element.textContent.trim()),
        'Réduire',
        'sans stockage, la bascule du mode réduit reste utilisable pendant la visite'
      );
      assert.deepEqual(erreursPage, [], 'le blocage ne doit pas casser le script de la page');
    } finally {
      await page.close();
    }

    const pageSimulateur = await creerPage(
      { width: 320, height: 800 },
      { stockageBloque: true, bloquerExterne: true }
    );
    const erreursSimulateur = [];
    pageSimulateur.on('pageerror', (error) => erreursSimulateur.push(error.message));
    try {
      await ouvrirSimulateur(pageSimulateur);
      await ouvrirPanneau(pageSimulateur);
      await pageSimulateur.click('[data-site-layout-settings] input[name="mrsc-site-layout"][value="lecture"]');
      await attendre(pageSimulateur, () => document.documentElement.dataset.layout === 'lecture');
      const stockageRefuse = await pageSimulateur.evaluate(() => {
        try { localStorage.getItem('mrsc-mise-en-page'); return false; }
        catch (_error) { return true; }
      });
      assert.equal(stockageRefuse, true);
      assert.deepEqual(erreursSimulateur, [], 'le simulateur autonome doit rester utilisable sans stockage local');
    } finally {
      await pageSimulateur.close();
    }
  });

  await executer('Guide de première visite, commande de présentation et panneau du simulateur à 320 px', async () => {
    const page = await creerPage(
      { width: 320, height: 800 },
      { bloquerExterne: true }
    );
    try {
      await ouvrirSimulateur(page);
      await verifierPanneauReplie(page, '.site-layout-panel');
      await verifierPanneauReplie(page, '.site-journey-panel');
      await ouvrirPanneau(page);
      await verifierPanneauDansViewport(page, '.site-layout-panel');
      const chevronOuvert = await page.$eval('.site-layout-chevron', (element) => getComputedStyle(element).transform);
      assert.notEqual(chevronOuvert, 'none', 'le chevron du simulateur doit pivoter à l’ouverture');
      await page.click('[data-site-layout-settings] input[name="mrsc-site-layout"][value="panorama"]');
      await attendre(page, () => document.documentElement.dataset.layout === 'panorama');
      assert.equal(await page.evaluate(() => localStorage.getItem('mrsc-mise-en-page')), 'panorama');
      const etat = await page.evaluate(() => ({
        guideFerme: !document.getElementById('overlay').classList.contains('visible'),
        contenu: Boolean(document.querySelector('#contenu-principal h1')),
        largeurDocument: document.documentElement.scrollWidth,
        largeurFenetre: window.innerWidth,
      }));
      assert.equal(etat.guideFerme, true);
      assert.equal(etat.contenu, true);
      assert.ok(etat.largeurDocument <= etat.largeurFenetre + 1, JSON.stringify(etat, null, 2));
      await page.keyboard.press('Escape');
      await attendre(page, () => document.querySelector('[data-site-layout-settings]')?.open === false);
      await attendre(page, () => getComputedStyle(document.querySelector('.site-layout-chevron')).transform === 'none');
      await verifierPanneauReplie(page, '.site-layout-panel');
    } finally {
      await page.close();
    }
  });

  await executer('Lecture à voix haute : commande unique, arrêt net, rien envoyé', async () => {
    const page = await creerPage({ width: 390, height: 820 });
    try {
      await ouvrirPageSite(page, 'apprendre/fiches/fr-lire-consigne.html');
      // La synthèse vocale du navigateur est remplacée par un double : l'essai
      // vérifie l'enchaînement, la langue et les libellés, pas la voix réelle,
      // qu'aucun banc sans interface ne peut écouter.
      await page.evaluate(() => {
        window.__lus = [];
        const fausse = {
          speaking: false,
          pending: false,
          speak(e) {
            window.__lus.push({ texte: e.text, langue: e.lang, debit: e.rate });
            window.__courante = e;
            setTimeout(() => e.onend && e.onend(), 0);
          },
          cancel() {
            window.__annulations = (window.__annulations || 0) + 1;
            // Chromium signale une annulation volontaire par un `onerror`
            // « interrupted » : le double fait de même, pour vérifier que ce
            // n'est pas annoncé comme une panne.
            const courante = window.__courante;
            window.__courante = null;
            if (courante) setTimeout(() => courante.onerror && courante.onerror({ error: 'interrupted' }), 0);
          },
          pause() { window.__pauses = (window.__pauses || 0) + 1; },
          resume() { window.__reprises = (window.__reprises || 0) + 1; },
        };
        Object.defineProperty(window, 'speechSynthesis', { value: fausse, configurable: true });
      });

      const avant = await page.evaluate(() => ({
        requetes: performance.getEntriesByType('resource').length,
        lus: window.__lus.length,
      }));
      assert.equal(avant.lus, 0, 'rien ne doit être lu sans un geste explicite');

      await ouvrirPersonnalisation(page);
      const commande = await page.$eval('[data-read-aloud-toggle]', (element) => element.textContent.trim());
      assert.equal(commande, 'Lire à voix haute');

      await page.click('[data-read-aloud-toggle]');
      await attendre(page, () => window.__lus.length > 5, { timeout: 15000 });
      const pendant = await page.evaluate(() => ({
        commande: document.querySelector('[data-read-aloud-toggle]').textContent.trim(),
        nomComplet: document.querySelector('[data-read-aloud-toggle]').getAttribute('aria-label'),
        largeurs: [...document.querySelectorAll('[data-read-aloud] button')]
          .filter((bouton) => !bouton.hidden)
          .map((bouton) => Math.round(bouton.getBoundingClientRect().height)),
        pause: document.querySelector('[data-read-aloud-pause]').hidden,
        marques: document.querySelectorAll('.lecture-en-cours').length,
        statut: document.querySelector('[data-read-aloud-status]').textContent,
      }));
      assert.equal(pendant.commande, 'Arrêter');
      assert.equal(pendant.nomComplet, 'Arrêter la lecture à voix haute');
      // Le texte visible doit rester contenu dans le nom accessible.
      assert.ok(pendant.nomComplet.includes(pendant.commande));
      assert.ok(
        pendant.largeurs.every((largeur) => largeur >= 32),
        `les deux commandes de lecture doivent rester cliquables : ${JSON.stringify(pendant.largeurs)}`
      );
      assert.equal(pendant.pause, false, 'la pause doit apparaître pendant la lecture');
      assert.equal(pendant.marques, 1, 'un seul bloc en cours de lecture doit être marqué');
      assert.match(pendant.statut, /Lecture à voix haute commencée/);

      await attendre(page, () => document.querySelector('[data-read-aloud-status]').textContent.includes('terminée'), { timeout: 60000 });
      const apres = await page.evaluate(() => ({
        commande: document.querySelector('[data-read-aloud-toggle]').textContent.trim(),
        pause: document.querySelector('[data-read-aloud-pause]').hidden,
        marques: document.querySelectorAll('.lecture-en-cours').length,
        total: window.__lus.length,
        langues: [...new Set(window.__lus.map((entree) => entree.langue))],
        colles: window.__lus.filter((entree) => /[a-zà-ÿ]\.[A-ZÀ-Ý]/.test(entree.texte)).length,
        requetes: performance.getEntriesByType('resource').length,
        premier: window.__lus[0].texte,
      }));
      assert.equal(apres.commande, 'Lire à voix haute');
      assert.equal(apres.pause, true, 'la commande de pause disparaît quand la lecture est finie');
      assert.equal(apres.marques, 0, 'plus aucun bloc ne reste marqué');
      assert.ok(apres.total > 10, `la fiche doit produire plusieurs segments : ${apres.total}`);
      assert.deepEqual(apres.langues, ['fr']);
      assert.equal(apres.colles, 0, 'deux phrases mises en blocs ne doivent pas s’entendre collées');
      assert.equal(apres.requetes, avant.requetes, 'la lecture ne doit émettre aucune requête réseau');
      assert.ok(apres.premier.length > 0);

      // Arrêt net : le bouton coupe la voix et remet la commande à zéro.
      await page.click('[data-read-aloud-toggle]');
      await attendre(page, () => document.querySelector('[data-read-aloud-status]').textContent.includes('commencée'), { timeout: 15000 });
      await page.click('[data-read-aloud-toggle]');
      await attendre(page, () => document.querySelector('[data-read-aloud-status]').textContent.includes('arrêtée'), { timeout: 15000 });
      const arret = await page.evaluate(() => ({
        annulations: window.__annulations,
        marques: document.querySelectorAll('.lecture-en-cours').length,
        commande: document.querySelector('[data-read-aloud-toggle]').textContent.trim(),
        statut: document.querySelector('[data-read-aloud-status]').textContent,
      }));
      assert.ok(arret.annulations >= 1, 'arrêter doit annuler la synthèse en cours');
      assert.equal(arret.marques, 0);
      assert.equal(arret.commande, 'Lire à voix haute');
      // L'annulation déclenche un `onerror` « interrupted » : ce n'est pas une
      // panne, l'état ne doit pas basculer sur le message d'échec.
      assert.equal(arret.statut, 'Lecture arrêtée.');

      // Vitesse et retour en arrière : deux gestes qui manquaient à une personne
      // qui perd le fil. Le débit change sans relire tout depuis le début, et
      // « Reculer » rejoue le passage précédent une seule fois.
      await ouvrirPageSite(page, 'index.html');
      await page.evaluate(() => {
        window.__lus = [];
        const fausse = {
          speaking: false,
          pending: false,
          speak(e) {
            window.__lus.push({ texte: e.text, debit: e.rate });
            window.__courante = e;
          },
          cancel() {
            window.__annul = (window.__annul || 0) + 1;
            // Chromium peut rappeler `onend` d'une énonciation annulée. Le jeton
            // de génération doit empêcher cette relance fantôme de dédoubler la
            // lecture ; le double le fait donc exprès.
            const fantome = window.__courante;
            window.__courante = null;
            if (fantome && fantome.onend) setTimeout(() => fantome.onend(), 0);
          },
          pause() { window.__pauses = (window.__pauses || 0) + 1; },
          resume() { window.__reprises = (window.__reprises || 0) + 1; },
        };
        Object.defineProperty(window, 'speechSynthesis', { value: fausse, configurable: true });
      });
      await ouvrirPersonnalisation(page);
      const vitesses = await page.$$eval('[data-read-aloud-speed] option', (options) => options.map((o) => o.value));
      assert.deepEqual(vitesses, ['0.75', '1', '1.25', '1.5']);
      const avantVitesse = await page.$eval('[data-read-aloud-speed]', (select) => select.value);
      assert.equal(avantVitesse, '1', 'le débit de départ doit être celui de l\u2019appareil');

      await page.click('[data-read-aloud-toggle]');
      await attendre(page, () => window.__lus.length > 0);
      assert.equal((await page.evaluate(() => window.__lus[0].debit)), 1);

      await page.select('[data-read-aloud-speed]', '1.5');
      await attendre(page, () => window.__lus.some((entree) => entree.debit === 1.5), { timeout: 5000 });
      const apresVitesse = await page.evaluate(() => ({
        stockage: localStorage.getItem('mrsc-lecture-vitesse'),
        statut: document.querySelector('[data-read-aloud-status]').textContent,
        debitCourant: window.__lus[window.__lus.length - 1].debit,
      }));
      assert.equal(apresVitesse.stockage, '1.5', 'la vitesse doit être conservée sur l\u2019appareil');
      assert.equal(apresVitesse.debitCourant, 1.5, 'le nouveau débit doit s\u2019appliquer aussitôt');
      assert.match(apresVitesse.statut, /Vitesse de lecture : très rapide/);

      // La relance ne doit pas dédoubler la file : une seule énonciation pour
      // le passage courant, pas deux. On avance d'abord de deux passages, sinon
      // « Reculer » serait au tout début de la page et n'aurait rien à relire.
      await page.evaluate(async () => {
        for (let passage = 0; passage < 2; passage += 1) {
          window.__courante.onend();
          await new Promise((suite) => setTimeout(suite, 40));
        }
      });
      const avantRecul = await page.evaluate(() => window.__lus.length);
      await page.click('[data-read-aloud-back]');
      await attendre(page, 
        (avant) => window.__lus.length > avant,
        { timeout: 5000 },
        avantRecul,
      );
      await new Promise((suite) => setTimeout(suite, 250));
      const recul = await page.evaluate(() => ({
        total: window.__lus.length,
        dernier: window.__lus[window.__lus.length - 1].texte,
        avantDernier: window.__lus[window.__lus.length - 2] ? window.__lus[window.__lus.length - 2].texte : null,
        statut: document.querySelector('[data-read-aloud-status]').textContent,
      }));
      // Un passage précédent est rejoué une fois : le total augmente d'un seul.
      assert.equal(recul.total, avantRecul + 1, `reculer doit rejouer un seul passage : ${JSON.stringify(recul)}`);
      assert.match(recul.statut, /Passage précédent/);
      assert.ok(recul.dernier && recul.dernier.length > 0);
      await page.evaluate(() => document.querySelector('[data-read-aloud-toggle]').click());

      // Les quatre commandes tiennent dans le panneau, à 390 px comme à 130 %.
      await ouvrirPersonnalisation(page);
      await page.evaluate(() => {
        document.querySelector('[data-read-aloud-toggle]').click();
      });
      await new Promise((suite) => setTimeout(suite, 150));
      const dansLePanneau = await page.evaluate(() => {
        const cadre = document.querySelector('[data-read-aloud]').getBoundingClientRect();
        return [...document.querySelectorAll('[data-read-aloud] button, [data-read-aloud] select')]
          .filter((element) => !element.hidden)
          .map((element) => {
            const boite = element.getBoundingClientRect();
            return {
              quoi: element.tagName.toLowerCase(),
              gauche: Math.round(boite.left),
              droite: Math.round(boite.right),
              dedans: boite.left >= cadre.left - 1 && boite.right <= cadre.right + 1,
              hauteur: Math.round(boite.height),
            };
          });
      });
      assert.equal(dansLePanneau.length, 4, JSON.stringify(dansLePanneau));
      assert.ok(dansLePanneau.every((commande) => commande.dedans), JSON.stringify(dansLePanneau));
      assert.ok(dansLePanneau.every((commande) => commande.hauteur >= 44), JSON.stringify(dansLePanneau));
      await page.evaluate(() => {
        const commande = document.querySelector('[data-read-aloud-toggle]');
        if (commande.textContent.trim() === 'Arrêter') commande.click();
        localStorage.removeItem('mrsc-lecture-vitesse');
      });

      // Un contenu replié n'est pas lu : sur `apprendre.html`, la liste de
      // couverture vit dans quinze `<details>` fermés. Leur contenu garde une
      // boîte dans Chromium, d'où la vérification explicite de visibilité.
      await ouvrirPageSite(page, 'apprendre.html');
      await page.evaluate(() => {
        window.__lus = [];
        const fausse = {
          speak(e) {
            window.__lus.push(e.text);
            setTimeout(() => e.onend && e.onend(), 0);
          },
          cancel() {}, pause() {}, resume() {},
        };
        Object.defineProperty(window, 'speechSynthesis', { value: fausse, configurable: true });
      });
      await ouvrirPersonnalisation(page);
      const lireTout = async (ouvrir) => {
        await page.evaluate((ouvert) => {
          document.querySelectorAll('details.learning-coverage-domain').forEach((details) => {
            details.open = ouvert;
          });
          window.__lus = [];
          document.querySelector('[data-read-aloud-status]').textContent = '';
          const commande = document.querySelector('[data-read-aloud-toggle]');
          if (commande.textContent.trim() !== 'Lire à voix haute') commande.click();
          commande.click();
        }, ouvrir);
        await attendre(page, 
          () => document.querySelector('[data-read-aloud-status]').textContent.includes('terminée'),
          { timeout: 120000 },
        );
        return page.evaluate(() => ({
          total: window.__lus.length,
          repliees: window.__lus.filter((texte) => /^Fiche\(s\)/.test(texte)).length,
        }));
      };
      const listeFermee = await lireTout(false);
      assert.equal(listeFermee.repliees, 0, `un contenu replié ne doit pas être lu : ${listeFermee.total} segments`);
      assert.ok(listeFermee.total > 100, `la page doit produire une longue lecture : ${listeFermee.total}`);
      const ouverts = await lireTout(true);
      assert.ok(
        ouverts.repliees >= 20,
        `une fois la liste ouverte, ses liens doivent être lus : ${JSON.stringify(ouverts)}`,
      );
      await page.evaluate(() => {
        const commande = document.querySelector('[data-read-aloud-toggle]');
        if (commande.textContent.trim() === 'Arrêter') commande.click();
        document.querySelectorAll('details.learning-coverage-domain').forEach((details) => {
          details.open = false;
        });
      });

      // Un morceau coupé au milieu d'une phrase ne doit pas s'entendre fini.
      // Le 24 octobre 2026, la mesure sur les 98 pages a trouvé 46 segments qui
      // finissaient sur un mot nu : le moteur les enchaînait au suivant comme un
      // mot de plus. `transparence.html` est prise ici parce qu'elle contient de
      // longs paragraphes, donc des coupes : sans elles, l'essai ne prouverait
      // rien et passerait à vide.
      await ouvrirPageSite(page, 'transparence.html');
      await page.evaluate(() => {
        window.__lus = [];
        const fausse = {
          speaking: false,
          pending: false,
          speak(e) {
            window.__lus.push(e.text);
            setTimeout(() => e.onend && e.onend(), 0);
          },
          cancel() {}, pause() {}, resume() {},
        };
        Object.defineProperty(window, 'speechSynthesis', { value: fausse, configurable: true });
      });
      await ouvrirPersonnalisation(page);
      await page.click('[data-read-aloud-toggle]');
      await attendre(page, 
        () => document.querySelector('[data-read-aloud-status]').textContent.includes('terminée'),
        { timeout: 120000 },
      );
      const coupe = await page.evaluate(() => {
        const lus = window.__lus;
        return {
          total: lus.length,
          nus: lus.filter((texte) => /[A-Za-zÀ-ÿ0-9]$/.test(texte.trim())).slice(0, 3),
          trop: lus.filter((texte) => texte.length > 220).length,
          continuations: lus.filter((texte) => /,$/.test(texte.trim())).length,
          longueurMax: Math.max(...lus.map((texte) => texte.length)),
        };
      });
      assert.equal(
        coupe.nus.length,
        0,
        `un segment ne doit pas s'arrêter sur un mot nu : ${JSON.stringify(coupe)}`,
      );
      assert.ok(
        coupe.continuations >= 5,
        `la page longue doit produire des continuations : ${JSON.stringify(coupe)}`,
      );
      assert.equal(coupe.trop, 0, `aucun segment ne doit dépasser 220 caractères : ${JSON.stringify(coupe)}`);

      // La langue des répliques anglaises des Mondes est respectée.
      await ouvrirPageSite(page, 'anglais-aventure.html');
      await page.waitForSelector('[data-mission-id="gare"]');
      await page.click('[data-mission-id="gare"]');
      await attendre(page, () => document.querySelector('#dialogue-line')?.textContent.trim().length > 0);
      await page.evaluate(() => {
        window.__lus = [];
        const fausse = {
          speak(e) {
            window.__lus.push({ texte: e.text, langue: e.lang });
            setTimeout(() => e.onend && e.onend(), 0);
          },
          cancel() {}, pause() {}, resume() {},
        };
        Object.defineProperty(window, 'speechSynthesis', { value: fausse, configurable: true });
      });
      await ouvrirPersonnalisation(page);
      await page.click('[data-read-aloud-toggle]');
      await attendre(page, () => window.__lus.some((entree) => entree.langue === 'en'), { timeout: 60000 });
      const anglais = await page.evaluate(() => window.__lus.filter((entree) => entree.langue === 'en'));
      assert.ok(anglais.length >= 1);
      assert.match(anglais[0].texte, /^[A-Za-z]/);
      await page.click('[data-read-aloud-toggle]');
    } finally {
      await page.close();
    }
  });

  await executer('Accessibilité : trois modules, effet mesuré, mémoire et clavier', async () => {
    const page = await creerPage({ width: 390, height: 820 });
    try {
      await ouvrirPageSite(page, 'index.html');
      await ouvrirPersonnalisation(page);
      assert.equal(
        await page.$eval('[data-accessibilite-settings] > summary', (element) => element.textContent.trim().replace(/⌄$/, '').trim()),
        'Accessibilité',
        'la ligne « Accessibilité » doit être dans « Personnalisation »'
      );
      await page.click('[data-accessibilite-settings] > summary');
      await attendre(page, () => document.querySelector('[data-accessibilite-settings]')?.open === true);

      const avant = await page.evaluate(() => ({
        classes: Array.from(document.documentElement.classList),
        police: getComputedStyle(document.querySelector('main p')).fontFamily,
        transition: getComputedStyle(document.querySelector('.customize-settings-chevron')).transitionDuration,
        eviter: getComputedStyle(document.querySelector('.skip-link')).transform,
        boutons: document.querySelectorAll('[data-accessibilite-toggle]').length,
      }));
      assert.equal(avant.boutons, 3, 'trois modules, pas plus : chacun couvre un besoin distinct');
      assert.ok(!avant.classes.some((classe) => ['aide-lecture', 'mouvement-attenue', 'reperes-visibles'].includes(classe)));
      assert.notEqual(avant.eviter, 'none', 'sans le module, le lien d’évitement reste hors écran');

      for (const cle of ['langue', 'mouvement', 'reperes']) {
        await page.click(`[data-accessibilite-toggle="${cle}"]`);
      }
      const apres = await page.evaluate(() => ({
        classes: Array.from(document.documentElement.classList),
        police: getComputedStyle(document.querySelector('main p')).fontFamily,
        entrelettres: parseFloat(getComputedStyle(document.querySelector('main p')).letterSpacing),
        transition: parseFloat(getComputedStyle(document.querySelector('.customize-settings-chevron')).transitionDuration),
        eviter: getComputedStyle(document.querySelector('.skip-link')).transform,
        eviterBoite: (() => { const b = document.querySelector('.skip-link').getBoundingClientRect(); return { haut: b.top, hauteur: b.height }; })(),
        annonce: document.querySelector('[data-accessibilite-settings] [role="status"]').textContent,
        appuye: Array.from(document.querySelectorAll('[data-accessibilite-toggle]')).map((bouton) => bouton.getAttribute('aria-pressed')),
        memoire: {
          langue: localStorage.getItem('mrsc-lecture-aide'),
          mouvement: localStorage.getItem('mrsc-mouvement-attenue'),
          reperes: localStorage.getItem('mrsc-reperes-visibles'),
        },
      }));
      assert.deepEqual(apres.appuye, ['true', 'true', 'true'], 'chaque bouton porte son état par aria-pressed');
      assert.match(apres.annonce, /Repères clavier visibles : activé/);
      // Lecture facilitée : la police change réellement et les lettres sont espacées.
      assert.match(apres.police, /Verdana|Trebuchet/, `la police de lecture doit changer : ${apres.police}`);
      assert.ok(apres.entrelettres >= 0.3, `les lettres doivent être espacées : ${apres.entrelettres}px`);
      // Réduire les mouvements : la durée de transition tombe sous la milliseconde.
      assert.ok(apres.transition < 1, `les transitions doivent être coupées : ${apres.transition}s`);
      // Repères visibles : le lien d'évitement est affiché, sans focus.
      assert.equal(apres.eviter, 'none', 'le lien d’évitement est ramené à l’écran');
      assert.ok(apres.eviterBoite.hauteur >= 32, 'le lien d’évitement affiché reste cliquable');
      assert.deepEqual(apres.memoire, { langue: 'oui', mouvement: 'oui', reperes: 'oui' });

      // La mémoire traverse les pages : c'est la moitié du service rendu.
      await page.goto(adresse('apprendre.html'), { waitUntil: 'domcontentloaded' });
      await attendre(page, () => document.documentElement.classList.contains('aide-lecture')
        && document.documentElement.classList.contains('mouvement-attenue')
        && document.documentElement.classList.contains('reperes-visibles'));

      // Le bouton de retour éteint les trois modules et le dit.
      await ouvrirPageSite(page, 'index.html');
      await ouvrirPersonnalisation(page);
      await page.click('[data-accessibilite-settings] > summary');
      await attendre(page, () => document.querySelector('[data-accessibilite-settings]')?.open === true);
      await page.click('.accessibilite-settings-reset');
      const apresRetour = await page.evaluate(() => ({
        classes: Array.from(document.documentElement.classList).filter((classe) => ['aide-lecture', 'mouvement-attenue', 'reperes-visibles'].includes(classe)),
        annonce: document.querySelector('[data-accessibilite-settings] [role="status"]').textContent,
        appuye: Array.from(document.querySelectorAll('[data-accessibilite-toggle]')).map((bouton) => bouton.getAttribute('aria-pressed')),
      }));
      assert.deepEqual(apresRetour.classes, []);
      assert.deepEqual(apresRetour.appuye, ['false', 'false', 'false']);
      assert.match(apresRetour.annonce, /désactivés/);

      // Clavier : Entrée ouvre la ligne, Échap la referme avant le panneau.
      // La ligne est encore ouverte après le bouton de retour : on la referme
      // d'abord, sinon l'essai mesurerait la fermeture, pas l'ouverture.
      await page.click('[data-accessibilite-settings] > summary');
      await attendre(page, () => document.querySelector('[data-accessibilite-settings]')?.open === false);
      await ouvrirPersonnalisation(page);
      await page.focus('.customize-settings > summary');
      await page.focus('[data-accessibilite-settings] > summary');
      await page.keyboard.press('Enter');
      await attendre(page, () => document.querySelector('[data-accessibilite-settings]')?.open === true);
      await page.keyboard.press('Escape');
      await attendre(page, () => document.querySelector('[data-accessibilite-settings]')?.open === false);
      assert.equal(
        await page.evaluate(() => document.querySelector('[data-customize-settings]')?.open),
        true,
        'le premier Échap ne referme que la ligne « Accessibilité »'
      );
    } finally {
      await page.close();
    }
  });

  await executer('Synchronisation du choix et des réglages vers l’iframe locale de même origine', async () => {
    const page = await creerPage(
      { width: 1440, height: 1000 },
      { forcerSimulateurLocal: true }
    );
    try {
      await page.goto(adresse('simulateur.html'), { waitUntil: 'domcontentloaded', timeout: 60000 });
      await attendre(page, () => {
        const iframe = document.querySelector('iframe.simulateur-frame');
        if (!iframe) return false;
        try {
          return iframe.contentWindow.location.origin === window.location.origin
            && Boolean(iframe.contentDocument?.querySelector('#contenu-principal'));
        } catch (_error) {
          return false;
        }
      }, { timeout: 90000 });
      await attendre(page, () => {
        const reglage = document.querySelector('[data-site-layout-settings]');
        return Boolean(reglage && !reglage.hidden);
      }, { timeout: 30000 });
      const frame = page.frames().find((element) => element.url().includes('/simulateur/'));
      assert.ok(frame, 'la copie locale doit être chargée dans une iframe de même origine');

      // Le guide est exercé avec son vrai bouton dans le test du simulateur
      // autonome ; ici l’iframe peut rester à sa place dans la page hôte.
      const controlesMasques = await frame.evaluate(() => ({
        affichage: document.getElementById('mrsc-display-controls')?.hidden,
        presentation: document.querySelector('[data-site-layout-settings]')?.hidden,
      }));
      assert.equal(controlesMasques.affichage, true);
      assert.equal(controlesMasques.presentation, true);

      await ouvrirPersonnalisation(page);
      await page.click('[data-display-settings] > summary');
      await page.click('[data-text-increase]');
      await page.click('[data-contrast-toggle]');
      await page.click('[data-spacing-toggle]');
      await ouvrirPanneau(page);
      await page.click('[data-site-layout-settings] input[name="mrsc-site-layout"][value="panorama"]');
      await attendre(frame, () => document.documentElement.dataset.layout === 'panorama');
      const synchronisation = await frame.evaluate(() => ({
        texte: document.documentElement.classList.contains('texte-agrandi'),
        contraste: document.documentElement.classList.contains('contraste-renforce'),
        espacement: document.documentElement.classList.contains('espacement-renforce'),
        layout: document.documentElement.dataset.layout,
      }));
      assert.deepEqual(synchronisation, {
        texte: true,
        contraste: true,
        espacement: true,
        layout: 'panorama',
      });
    } finally {
      await page.close();
    }
  });

  // La carte du coût de la vie n'avait aucun essai navigateur : ni la
  // recherche par ville, ni le zoom jusqu'à la commune, ni le lien partagé
  // n'étaient exercés ailleurs que dans un contrôle de texte. Le 15 novembre
  // 2026, la carte ne descendait pas plus bas que 1,5 degré — environ 165 km —
  // et sa recherche comparait les chaînes telles quelles : « saint etienne »
  // ne trouvait pas Saint-Étienne, et rien ne le disait.
  const ouvrirCarte = async (page, requete = '') => {
    await page.goto(adresse('couts-vie-chere.html' + requete), { waitUntil: 'domcontentloaded' });
    await attendre(page, () => document.querySelectorAll('.couts-departement').length > 90, { timeout: 45000 });
  };
  const saisirCommune = (page, texte) => page.$eval('#couts-recherche', (element, valeur) => {
    element.focus();
    element.value = valeur;
    element.dispatchEvent(new Event('input', { bubbles: true }));
  }, texte);
  const largeurVue = (page) => page.$eval('[data-couts-svg]', (element) => (
    Number(String(element.getAttribute('viewBox')).split(/\s+/)[2])
  ));

  await executer('Carte des coûts : mensualité convertie en capacité avant calcul de surface', async () => {
    const page = await creerPage({ width: 1280, height: 900 });
    try {
      await ouvrirCarte(page, '?commune=75056');
      await attendre(page, () => !document.querySelector('[data-couts-fiche]').hidden, { timeout: 45000 });
      // Depuis le 25 décembre 2026, les prix de la fiche sont relevés en direct :
      // la fiche s’affiche avant la réponse, le calcul de surface attend la
      // médiane relevée (ou le repli daté sur la collecte si la source ne répond pas).
      await attendre(page, () => /Prix relevés à l’affichage|dernière collecte/.test(document.querySelector('[data-couts-source]').textContent), { timeout: 120000 });
      assert.equal(await page.$eval('[data-couts-mensualite]', (element) => element.value), '', 'aucune mensualité arbitraire ne doit être présaisie');
      assert.equal(await page.$eval('[data-couts-taux]', (element) => element.value), '', 'aucun taux arbitraire ne doit être présaisi');
      assert.equal(await page.$eval('[data-couts-duree]', (element) => element.value), '', 'aucune durée arbitraire ne doit être présaisie');
      assert.match(await page.$eval('[data-couts-surface]', (element) => element.textContent), /Saisissez une mensualité/);

      const saisirValeur = (selecteur, valeur) => page.$eval(selecteur, (element, nombre) => {
        element.value = String(nombre);
        element.dispatchEvent(new Event('input', { bubbles: true }));
      }, valeur);
      await saisirValeur('[data-couts-mensualite]', 3450);
      await saisirValeur('[data-couts-taux]', 3);
      await saisirValeur('[data-couts-duree]', 25);
      let texte = await page.$eval('[data-couts-surface]', (element) => element.textContent);
      const capaciteTexte = texte.match(/capacité d’emprunt est d’environ ([\d\s ]+) €/);
      assert.ok(capaciteTexte, `la capacité d’emprunt doit être explicitée : ${texte}`);
      assert.equal(Number(capaciteTexte[1].replace(/\D/g, '')), 727524, '3 450 €/mois, 3 % sur 25 ans donnent environ 727 524 €, pas 1 m²');
      assert.match(texte, /25 ans à 3 %/);
      assert.doesNotMatch(texte, /correspondent à environ 1 m²/);

      // À taux nul, la capacité vaut mensualité × nombre de mois.
      await saisirValeur('[data-couts-taux]', 0);
      texte = await page.$eval('[data-couts-surface]', (element) => element.textContent);
      const capaciteNulle = texte.match(/capacité d’emprunt est d’environ ([\d\s ]+) €/);
      assert.ok(capaciteNulle, `le cas à taux nul doit afficher une capacité : ${texte}`);
      assert.equal(Number(capaciteNulle[1].replace(/\D/g, '')), 1035000);
    } finally {
      await page.close();
    }
  });

  await executer('Carte des coûts : trouver une ville par son nom, ses accents manquants ou son code INSEE', async () => {
    const page = await creerPage({ width: 1280, height: 900 });
    try {
      await ouvrirCarte(page);

      // Aucun département n'est ouvert : la recherche doit quand même trouver.
      await saisirCommune(page, 'saint etienne');
      await attendre(page, () => !document.querySelector('[data-couts-resultats]').hidden, { timeout: 45000 });
      const suggestion = await page.$eval('.couts-suggestion .couts-resultat-nom', (element) => element.textContent);
      assert.equal(suggestion, 'Saint-Étienne', 'le nom exact doit passer devant, sans accent ni majuscule');
      const annonce = await page.$eval('[data-couts-recherche-etat]', (element) => element.textContent);
      assert.match(annonce, /communes? trouvée/, 'le nombre de résultats doit être annoncé');
      assert.equal(await page.$eval('#couts-recherche', (element) => element.getAttribute('aria-expanded')), 'true');

      await page.keyboard.press('Enter');
      await attendre(page, () => !document.querySelector('[data-couts-fiche]').hidden, { timeout: 30000 });
      assert.match(await page.$eval('[data-couts-nom]', (element) => element.textContent), /Saint-Étienne \(42218\)/);
      assert.match(page.url(), /commune=42218/, 'l’adresse doit garder la commune choisie');

      // Le code INSEE, saisi seul, mène à la même fiche.
      await saisirCommune(page, '69123');
      await attendre(page, () => {
        const liste = document.querySelector('[data-couts-resultats]');
        return Boolean(liste && !liste.hidden && liste.children.length);
      }, { timeout: 45000 });
      assert.equal(
        await page.$eval('.couts-suggestion .couts-resultat-nom', (element) => element.textContent),
        'Lyon'
      );
      await page.keyboard.press('Enter');
      await attendre(page, () => /Lyon \(69123\)/.test(document.querySelector('[data-couts-nom]').textContent), { timeout: 30000 });
      await attendre(page, () => {
        const bloc = document.querySelector('[data-couts-revenus]');
        const note = document.querySelector('[data-couts-revenus-source]');
        return Boolean(bloc && !bloc.hidden && note && note.textContent && !/Chargement/.test(note.textContent));
      }, { timeout: 15000 });
      assert.match(
        await page.$eval('[data-couts-revenus-source]', (element) => element.textContent),
        /(FiLoSoFi|Aucune collecte de revenus)/
      );

      // Sans résultat, la page le dit et n'invente pas de fiche.
      const ficheAvant = await page.$eval('[data-couts-nom]', (element) => element.textContent);
      await saisirCommune(page, 'zzzz');
      await attendre(page, () => /Aucune commune/.test(document.querySelector('[data-couts-recherche-etat]').textContent), { timeout: 45000 });
      assert.equal(await page.$eval('[data-couts-resultats]', (element) => element.hidden), true);
      assert.equal(await page.$eval('[data-couts-nom]', (element) => element.textContent), ficheAvant);
    } finally {
      await page.close();
    }
  });

  await executer('Carte des coûts : le clavier choisit dans la liste, et Échap efface la recherche', async () => {
    const page = await creerPage({ width: 1280, height: 900 });
    try {
      await ouvrirCarte(page);
      await saisirCommune(page, 'saint');
      await attendre(page, () => !document.querySelector('[data-couts-resultats]').hidden, { timeout: 45000 });
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('ArrowDown');
      const actif = await page.$eval('#couts-recherche', (element) => element.getAttribute('aria-activedescendant'));
      assert.ok(actif, 'la ligne active doit être annoncée par aria-activedescendant');
      assert.equal(
        await page.$eval(`#${actif}`, (element) => element.getAttribute('aria-selected')),
        'true'
      );
      const second = await page.$eval(`#${actif} .couts-resultat-nom`, (element) => element.textContent);
      await page.keyboard.press('Enter');
      await attendre(page, () => !document.querySelector('[data-couts-fiche]').hidden, { timeout: 30000 });
      assert.match(await page.$eval('[data-couts-nom]', (element) => element.textContent), new RegExp(second.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')));
      await saisirCommune(page, 'brest');
      await attendre(page, () => !document.querySelector('[data-couts-resultats]').hidden, { timeout: 45000 });
      await page.keyboard.press('Escape');
      assert.equal(await page.$eval('#couts-recherche', (element) => element.value), '');
      assert.equal(await page.$eval('[data-couts-resultats]', (element) => element.hidden), true);
    } finally {
      await page.close();
    }
  });

  await executer('Carte des coûts : le zoom descend jusqu’à la ville, et le lien partagé y mène directement', async () => {
    const page = await creerPage({ width: 1280, height: 900 });
    try {
      await ouvrirCarte(page);
      const france = await largeurVue(page);
      assert.ok(france > 5, `la vue d’ensemble doit tenir la France, largeur ${france}`);

      await saisirCommune(page, 'lyon');
      await attendre(page, () => !document.querySelector('[data-couts-resultats]').hidden, { timeout: 45000 });
      await page.keyboard.press('Enter');
      await attendre(page, () => !document.querySelector('[data-couts-fiche]').hidden, { timeout: 30000 });
      const apresChoix = await largeurVue(page);
      assert.ok(apresChoix <= 0.2, `choisir une ville doit cadrer sur elle, largeur ${apresChoix}`);
      assert.equal(await page.$eval('[data-couts-svg]', (element) => Boolean(element.querySelector('[data-couts-choisie]'))), true);

      // Le 15 novembre 2026, la carte devenait blanche dès qu'on choisissait
      // une ville : le nom écrit à côté d'elle gardait la taille par défaut du
      // SVG — 16 unités de carte, des milliers de pixels à ce zoom — et son
      // liseré blanc recouvrait tout. Deux mesures le voient désormais.
      const etiquette = await page.$eval('[data-couts-etiquette]', (element) => {
        const rectangle = element.getBoundingClientRect();
        return { largeur: rectangle.width, hauteur: rectangle.height };
      });
      assert.ok(etiquette.hauteur > 4 && etiquette.hauteur <= 40, `le nom sur la carte doit rester lisible, hauteur ${etiquette.hauteur}`);
      const centrage = await page.evaluate(() => {
        const svg = document.querySelector('[data-couts-svg]');
        const boite = svg.getBoundingClientRect();
        const anneau = svg.querySelector('[data-couts-choisie]').getBoundingClientRect();
        return {
          ecartX: Math.abs((anneau.left + anneau.width / 2) - (boite.left + boite.width / 2)),
          ecartY: Math.abs((anneau.top + anneau.height / 2) - (boite.top + boite.height / 2)),
          rayon: anneau.width / 2,
        };
      });
      assert.ok(centrage.ecartX <= 6 && centrage.ecartY <= 6, `la commune choisie doit être au centre de la carte : ${JSON.stringify(centrage)}`);
      assert.ok(centrage.rayon >= 4, `l’anneau doit rester visible, rayon ${centrage.rayon} px`);

      await page.$eval('[data-couts-zoom="plus"]', (element) => element.scrollIntoView({ behavior: 'instant', block: 'center' }));
      for (let i = 0; i < 14; i += 1) await page.click('[data-couts-zoom="plus"]');
      const plancher = await largeurVue(page);
      assert.ok(plancher >= 0.029 && plancher <= 0.031, `le plancher de zoom vaut 0,03 degré, largeur ${plancher}`);

      await page.$eval('[data-couts-recentrer]', (element) => element.scrollIntoView({ behavior: 'instant', block: 'center' }));
      await page.click('[data-couts-recentrer]');
      await attendre(page, () => document.querySelectorAll('[data-couts-communes] circle').length === 0, { timeout: 15000 });
      assert.ok((await largeurVue(page)) > 5, '« Voir toute la France » doit revenir à la vue d’ensemble');
      assert.doesNotMatch(page.url(), /commune=/, 'revenir à la France doit retirer la commune de l’adresse');

      // Le lien partagé rouvre la fiche et le cadrage sans passer par la liste.
      await ouvrirCarte(page, '?commune=75056');
      await attendre(page, () => !document.querySelector('[data-couts-fiche]').hidden, { timeout: 45000 });
      assert.match(await page.$eval('[data-couts-nom]', (element) => element.textContent), /Paris \(75056\)/);
      assert.ok((await largeurVue(page)) <= 0.2, 'le lien partagé doit cadrer sur la commune');

      // Un code hors métropole ne fabrique pas de fiche.
      await ouvrirCarte(page, '?commune=97411');
      await attendre(page, () => /métropole/.test(document.querySelector('[data-couts-message]').textContent), { timeout: 30000 });
      assert.equal(await page.$eval('[data-couts-fiche]', (element) => element.hidden), true);
    } finally {
      await page.close();
    }
  });

  await executer('Carte des coûts : Tab ferme la liste, code corse, tri complet, bornes et ?dep=', async () => {
    const page = await creerPage({ width: 1280, height: 900 });
    try {
      // ?dep=75 ouvre le département demandé ; ?dep=974 refuse honnêtement.
      await ouvrirCarte(page, '?dep=75');
      await attendre(page, () => /Paris/.test(document.querySelector('[data-couts-message]').textContent), { timeout: 45000 });
      assert.equal(await page.$eval('#couts-departement', (element) => element.value), '75');

      await ouvrirCarte(page, '?dep=974');
      await attendre(page, () => /métropole/.test(document.querySelector('[data-couts-message]').textContent), { timeout: 30000 });

      // Code corse 2A004 trouvé sans département ouvert puis avec 2A ouvert.
      await ouvrirCarte(page);
      await saisirCommune(page, '2a004');
      await attendre(page, () => !document.querySelector('[data-couts-resultats]').hidden, { timeout: 45000 });
      assert.equal(
        await page.$eval('.couts-suggestion .couts-resultat-nom', (element) => element.textContent),
        'Ajaccio'
      );

      await page.select('#couts-departement', '2A');
      await attendre(page, () => document.querySelectorAll('[data-couts-communes] circle').length > 10, { timeout: 45000 });
      await saisirCommune(page, '2A004');
      await attendre(page, () => !document.querySelector('[data-couts-resultats]').hidden, { timeout: 45000 });
      assert.equal(
        await page.$eval('.couts-suggestion .couts-resultat-nom', (element) => element.textContent),
        'Ajaccio'
      );

      // Tri avant découpage : dans l'Oise (60), « Ville » dépasse la 40e place
      // alphabétique des noms en « ville », mais le nom exact passe devant.
      await page.select('#couts-departement', '60');
      await attendre(page, () => document.querySelectorAll('[data-couts-communes] circle').length > 100, { timeout: 45000 });
      await saisirCommune(page, 'ville');
      await attendre(page, () => !document.querySelector('[data-couts-resultats]').hidden, { timeout: 45000 });
      assert.equal(
        await page.$eval('.couts-suggestion .couts-resultat-nom', (element) => element.textContent),
        'Ville'
      );

      // Tab quitte la recherche en refermant la liste défilante sans s'y piéger.
      await page.keyboard.press('Tab');
      const apresTab = await page.evaluate(() => ({
        actif: document.activeElement ? document.activeElement.getAttribute('data-couts-zoom') : null,
        expanded: document.querySelector('#couts-recherche').getAttribute('aria-expanded'),
        hidden: document.querySelector('[data-couts-resultats]').hidden,
      }));
      assert.equal(apresTab.hidden, true, 'Tab doit fermer la liste des suggestions');
      assert.equal(apresTab.expanded, 'false', 'aria-expanded doit repasser à false');
      assert.equal(apresTab.actif, 'plus', 'Tab doit atteindre le bouton + sans piéger dans la liste');

      // Les flèches clavier restent bornées à la France ; le glisser déplace
      // la vue sans déclencher de clic involontaire sur un département.
      await page.$eval('[data-couts-recentrer]', (element) => element.scrollIntoView({ behavior: 'instant', block: 'center' }));
      await page.click('[data-couts-recentrer]');
      await attendre(page, () => document.querySelector('#couts-departement').value === '', { timeout: 15000 });
      await page.$eval('[data-couts-vue]', (element) => element.scrollIntoView({ behavior: 'instant', block: 'center' }));
      await page.focus('[data-couts-vue]');
      for (let i = 0; i < 30; i += 1) await page.keyboard.press('ArrowRight');
      const xApresFleches = await page.$eval('[data-couts-svg]', (element) => (
        Number(String(element.getAttribute('viewBox')).split(/\s+/)[0])
      ));
      assert.ok(xApresFleches < 6, `la vue ne doit pas sortir de la France vers l’est, x=${xApresFleches}`);

      const boite = await page.$eval('[data-couts-svg]', (element) => {
        const r = element.getBoundingClientRect();
        return { x: r.x, y: r.y, w: r.width, h: r.height };
      });
      const vbAvant = await page.$eval('[data-couts-svg]', (element) => element.getAttribute('viewBox'));
      const cx = boite.x + boite.w / 2;
      const cy = boite.y + boite.h / 2;
      await page.mouse.move(cx, cy);
      await page.mouse.down();
      await page.mouse.move(cx + 100, cy + 30, { steps: 10 });
      await page.mouse.up();
      const vbApres = await page.$eval('[data-couts-svg]', (element) => element.getAttribute('viewBox'));
      assert.notEqual(vbApres, vbAvant, 'glisser la souris doit déplacer la vue');
      assert.equal(await page.$eval('#couts-departement', (element) => element.value), '', 'glisser ne doit pas ouvrir un département');
    } finally {
      await page.close();
    }
  });

  const echoues = resultats.filter((resultat) => !resultat.reussi);
  console.log(`\n${resultats.length - echoues.length}/${resultats.length} essais navigateur réussis.`);
  if (echoues.length) process.exitCode = 1;
}

main()
  .catch((error) => {
    console.error(error.stack || error);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (puppeteerBrowser) await puppeteerBrowser.close().catch(() => undefined);
    if (serveurLocal && serveurLocal.exitCode === null) {
      serveurLocal.kill('SIGTERM');
      await new Promise((resolve) => {
        const fin = setTimeout(resolve, 2000);
        serveurLocal.once('exit', () => { clearTimeout(fin); resolve(); });
      });
      if (serveurLocal.exitCode === null) serveurLocal.kill('SIGKILL');
    }
  });
