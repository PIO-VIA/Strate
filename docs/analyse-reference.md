# Analyse du site de référence — Étape 0

> **Objet** : Analyse visuelle, structurelle et ergonomique des captures d'écran de référence (*System Design — designed-to-scale.vercel.app*, vue d'une leçon à l'étape 2/10) en vue de concevoir notre cours interactif original **« Virtualisation, réseau et cloud computing »**.
> **Principe** : Aucun texte, code ni asset graphique n'est repris du site de référence ; seuls les principes de mise en page, de narration étape par étape et de grammaire visuelle isométrique inspirent notre direction artistique.

---

## 1. Observation préliminaire sur les captures fournies

Les deux fichiers joints sont **strictement identiques** (même empreinte MD5, résolution `1024 × 554`) et montrent la **vue d'une leçon interactive** (`/#/request-lifecycle/2` — *« Le trajet d'une requête »*, Étape 2 sur 10). La page d'accueil globale du site de référence n'apparaît donc pas dans les captures, mais l'architecture demandée dans notre cahier des charges (`app/page.tsx` pour le sommaire des 4 parties + `app/[part]/[lesson]/page.tsx` pour chaque leçon) permet de couvrir les deux niveaux de navigation.

---

## 2. Mise en page (Sommaire, Page de leçon, Navigation)

### 2.1 Structure générale de la page de leçon (Desktop)

La vue de leçon adopte une disposition applicative « plein écran » calme et structurée en **barre supérieure + 3 colonnes** (avec repli vertical sur mobile : scène au-dessus, explications en dessous) :

```
┌──────────────────────────────────────────────────────────────────────────────────┐
│ Barre supérieure : Identité du cours │ Navigation rapide / Recherche / Progression│
├───────────────┬───────────────────────────────────────────┬──────────────────────┤
│               │ Fil d'Ariane · Titre · Badges (durée/ét.) │ ÉTAPE 2/10 [BADGE]   │
│  SOMMAIRE     │ Sous-titre de la leçon                    │ Titre de l'étape     │
│  LATÉRAL      ├───────────────────────────────────────────┤                      │
│               │ ┌─ Bandeau d'état / PDU ── [Rejouer][Pause]│ Description précise  │
│ ▸ Partie 1    │ │                                         │                      │
│ ▾ Partie 2    │ │          SCÈNE ISOMÉTRIQUE SVG          │ ┌──────────────────┐ │
│   • Leçon 2.1 │ │        (grille losanges ±30° +          │ │ Encadré / Note   │ │
│   ● Leçon 2.2 │ │      volumes + étiquettes + paquet)     │ └──────────────────┘ │
│   • Leçon 2.3 │ │                                         │                      │
│ ▸ Partie 3    │ └─ Légende pastilles ─────────────────────┘ OPÉRATIONS EFFECTUÉES│
│ ▸ Partie 4    ├───────────────────────────────────────────┤  + Opération 1       │
│               │ Frise : (1)───(2)───(3)───(4)─── ... ──(N)│  + Opération 2       │
│               │                                           │ [← Retour] [Suivant→]│
├───────────────┤                                           ├──────────────────────┤
│ PROGRESSION   │                                           │ OBJECTIFS / ACQUIS   │
│   X / 30      │                                           │  ☑ Point clé 1       │
└───────────────┴───────────────────────────────────────────┴──────────────────────┘
```

### 2.2 Détail des zones observées

1. **Barre supérieure globale** :
   - Marque du cours à gauche avec pictogramme isométrique et mot-clé surligné d'un aplat vert pastel.
   - Accès rapide au sommaire / recherche de leçon. *(Les onglets hors périmètre du site de référence comme « Pratique / Labo / Fiches » ne s'appliquent pas ici puisque nous réalisons un cours unique focalisé).*

2. **Colonne gauche — Navigation dans le cours (~220–250 px)** :
   - Arborescence repliable par parties numérotées avec compteur par partie (`0/7`, `0/10`, etc.) et icône colorée distincte par partie.
   - La leçon active se détache dans une **carte vert sauge clair bordée d'un filet anthracite** avec ombre nette.
   - Pied de colonne fixe affichant la **progression globale** mémorisée côté client (`localStorage`).

3. **Zone centrale — En-tête de leçon, Scène SVG et Frise (~55–60 % de la largeur)** :
   - **En-tête** : fil d'Ariane (`Partie X / Leçon Y sur Z`), titre principal fort, sous-titre synthétique d'une ligne, et **badges pilules pastel** à droite (durée estimée, niveau ou couche concernée, nombre d'étapes).
   - **Canvas isométrique encadré** :
     - Fond ivoire quadrillé d'une **grille isométrique très subtile** qui pose le plan horizontal.
     - **Bandeau supérieur interne** : cartes d'état en temps réel à gauche (sur la capture : latences par phase ; dans notre cours : **inspecteur permanent de PDU / en-têtes OSI** ou indicateurs matériels CPU/RAM/réseau) et boutons `Rejouer` / `Pause` à droite.
     - **Légende minimale** en bas à gauche du canvas (code couleur des paquets en transit : requête, réponse, trame ARP/contrôle, etc.).
   - **Frise des étapes (`DANS CETTE LEÇON`)** : barre de progression horizontale numérotée de `1` à `N` avec libellés courts sous chaque pastille, permettant un **accès direct au clic** à n'importe quelle étape.

4. **Colonne droite — Panneau pédagogique (~300–350 px)** :
   - **Carte principale de l'étape** (`aria-live="polite"`) :
     - Compteur `ÉTAPE X / N` + badge de catégorie (ex. `COUCHE 3 · RÉSEAU`, `MATÉRIEL`, `ENCAPSULATION`).
     - Titre de l'étape et `description` détaillée avec mise en valeur en chasse fixe des valeurs techniques (IP, MAC, ports, registres, tailles d'en-têtes).
     - Liste structurée des **opérations précises** (`operations?: string[]`), inspirée de la rubrique *« CE QUI A CHANGÉ »* avec puces `+` / `→` explicites.
     - Boutons `← Précédent` et `Suivant : [Titre suivant] →` (annoncer le titre de l'étape suivante sur le bouton améliore fortement la continuité cognitive), suivis du rappel discret des raccourcis clavier (`←` `→` étape · `R` recommencer · `Espace` lecture/pause).
   - **Carte secondaire inférieure (optionnelle / récapitulatif)** : points clés de la leçon ou navigation rapide vers la leçon précédente / suivante en fin de parcours.

5. **Page d'accueil / Sommaire (`app/page.tsx`)** :
   - Vue éditoriale présentant le cours **« Virtualisation, réseau et cloud computing »**, une barre de progression générale, puis les **4 parties** (30 leçons au total : 7 + 10 + 7 + 6) sous forme de cartes structurées comportant chacune une **miniature isométrique SVG**, le numéro, le titre, un résumé court, la durée estimée, le nombre d'étapes et l'état de complétion.

---

## 3. Style isométrique et direction artistique

### 3.1 Projection géométrique et grille

- **Projection isométrique symétrique à 30°** conforme à la formule du projet :
  - `x' = (x - y) * Math.cos(Math.PI / 6) * s`
  - `y' = (x + y) * Math.sin(Math.PI / 6) * s - z * s`
- **Grille de référence** : lignes diagonales à `+30°` et `-30°` tracées en motif SVG `<pattern>` léger (`stroke="#e7dfd2"`, `strokeWidth="1"`) sur le fond du canvas. Cela ancre immédiatement la perspective sans alourdir le DOM.

### 3.2 Luminosité des 3 faces des volumes

L'analyse des blocs de la capture (socle beige sous l'ordinateur portable et bloc ambré du résolveur DNS) révèle un **éclairage directionnel zénithal venant du haut-gauche** produisant systématiquement **3 niveaux de luminosité nets** séparés par des arêtes franches :

| Face du cube / dalle | Rôle lumineux | Variation relative de clarté | Rendu observé |
| :--- | :--- | :--- | :--- |
| **Dessus (`top`)** | Lumière directe zénithale | **La plus claire** (`+15 %` à `+20 %`) | Teinte pastel lumineuse, très lisible pour accueillir une icône ou un label |
| **Gauche (`left`)** | Lumière rasante secondaire | **Intermédiaire** (`0 %`, teinte de base) | Donne la couleur identitaire franche du composant |
| **Droite (`right`)** | Ombre propre | **La plus sombre** (`-14 %` à `-20 %`) | Assure le relief volumétrique immédiat avec la face gauche |

### 3.3 Palette chromatique proposée (originale et sémantique)

Pour respecter la direction artistique (fond crème `#f4ebe0`, une couleur constante par famille d'objet technique dans tout le cours, contraste AA vérifié) :

| Famille sémantique | Usage dans le cours | Face Dessus (`top`) | Face Gauche (`left`) | Face Droite (`right`) |
| :--- | :--- | :---: | :---: | :---: |
| **Fond & Surfaces** | Page `#f4ebe0` · Cartes/Canvas `#faf6ee` · Bordures calmes `#dfd6c7` | — | — | — |
| **Socle / Matériel** | Serveur physique, CPU, RAM, NIC physique, médium | `#f2ece1` | `#d8cfc0` | `#bdb2a0` |
| **Hyperviseur / Noyau** | ESXi, KVM, Xen, VMCS, noyau Linux hôte | `#e2d6f7` | `#c4b0eb` | `#a38ad6` |
| **Machine Virtuelle (VM)** | OS invité, vCPU, mémoire invité, vNIC | `#cde3f7` | `#9bc4eb` | `#75a5d4` |
| **Conteneur / Pod** | Conteneur, namespace, cgroup, pod Kubernetes | `#c8ebd8` | `#92d1b1` | `#6cb390` |
| **Réseau & Couches OSI** | Switch, routeur, bridge, VPC, dalles OSI actives | `#fae0a8` | `#efc06b` | `#d49e43` |
| **Paquet / En-tête actif** | Paquet émis, PDU mise en avant, alerte / trap | `#f9c9b1` | `#ee9b72` | `#d1784d` |
| **UI Accent (Validation)** | Bouton Suivant, étape courante, réponse OK | `#d4ebb8` | `#b8dc93` | `#96be6e` |

### 3.4 Traits, étiquettes et connecteurs (« Ligne claire technique »)

- **Contours des objets** : trait continu brun-anthracite chaud (`#23221e`), épaisseur constante (`1.5px` à `1.75px`), jointures et extrémités arrondies (`strokeLinejoin="round"`, `strokeLinecap="round"`).
- **Ombres de contact** : fine silhouette assombrie ou léger décalage vertical (`2px` à `3px`) sous les socles et les boutons interactifs, donnant un aspect tactile « maquette posée sur papier ».
- **Étiquettes flottantes (`IsoLabel`)** : capsules arrondies (`rx="999"` ou `rx="8"`), fond ivoire `#fffdf9` (ou teinté selon le rôle), bordure `#23221e` de `1.5px` et ombre franche décalée de `2px` vers le bas pour rester lisibles même au-dessus d'un faisceau de câbles.
- **Connecteurs (`Link`) et transit (`Packet`)** : tracés suivant prioritairement les axes isométriques, flèches pleines nettes, pointillés animés optionnels pour les tunnels logiques (VLAN, VXLAN, veth), et bille/bloc paquet cerclé de `#23221e` interpolé fluidement entre la source et la destination.

### 3.5 Typographie

- **Titres, numéros d'étapes, badges, en-têtes réseau (MAC, IP, TCP, VXLAN) et adresses** : `Geist Mono` (déjà chargée dans `app/layout.tsx`), qui évoque immédiatement la rigueur système/réseau comme sur la référence.
- **Corps explicatif et descriptions longues** : `Geist Sans`, avec interlignage généreux (`leading-relaxed`) et largeur de colonne maîtrisée (`60–70` caractères max dans le panneau latéral) pour le confort de lecture des étudiants.

---

## 4. Mécanisme d'interaction et d'animation

1. **Architecture pilotée par les données (`Step[]`)** :
   - La scène SVG est un composant pur recevant l'étape courante (`step: Step`, `stepIndex: number`) et le préférence `reducedMotion`. Aucune chaîne pédagogique n'est codée en dur dans la logique d'animation.
2. **Allumage et atténuation des éléments (`step.active`)** :
   - **Élément actif** (son `id` figure dans `step.active`) : opacité `1`, teintes pleines de sa famille sémantique, contour franc `#23221e`, légère élévation verticale isométrique optionnelle (`Δz = +2` ou halo doux) lors de sa mise au premier plan.
   - **Élément passif / hors focus** : opacité atténuée (`~0.35`), couleurs légèrement adoucies, transition douce (`250–350 ms` via `motion`).
3. **Animation des paquets (`step.packet`) et en-têtes (`step.headers`)** :
   - Lorsqu'une étape définit `packet: { from, to, label }`, le composant `Packet` anime sa position des coordonnées projetées du nœud `from` vers le nœud `to` (avec lecture en boucle douce ou arrêt net à destination + étiquette flottante `label`).
   - Lorsqu'une étape définit `headers`, un composant **Inspecteur de PDU** affiche l'empilement exact des en-têtes actifs (ex. `[Eth II][IPv4][TCP][TLS][HTTP]` + détail des champs réels de la couche étudiée : ports, Seq/Ack, TTL, MAC, VNI, etc.) avec animation d'ajout (encapsulation) ou de retrait (décapsulation).
4. **Contrôles du `LessonPlayer`** :
   - Boutons : `Recommencer`, `Précédent`, `Lecture / Pause`, `Suivant`.
   - Clavier : `ArrowLeft` / `ArrowRight` (navigation d'étape hors champs de saisie), `Space` (lecture/pause), `R` ou `Home` (recommencer).
   - Lecture automatique : temporisation configurable par défaut (ex. `4,5 s` par étape, ajustable via sélecteur de vitesse `0.75× / 1× / 1.5×` ou constante par étape), mise en pause automatique dès que l'utilisateur clique manuellement sur une étape ou arrive à la dernière étape.
   - Accessibilité : `aria-live="polite"` sur le conteneur de texte de l'étape, focus visible net, boutons labellisés, et désactivation des translations continues si `prefers-reduced-motion: reduce` est actif (remplacées par de simples fondus d'opacité rapides).

---

## 5. Décisions d'architecture validées (Étape 0)

Suite à la revue des points d'arbitrage, les orientations suivantes sont retenues pour tout le projet :

1. **Navigation sur la page de leçon (`/[part]/[lesson]`)** :
   - **Page d'accueil complète (`/`)** présentant les 4 parties, miniatures isométriques, durées et progression **+** **barre latérale gauche rétractable** sur la page de leçon (comme sur la référence), permettant de naviguer directement entre les 30 leçons sans repasser par l'accueil.

2. **Bandeau dynamique interne au canvas** :
   - Zone contextuelle placée dans le cadre de la scène : **Inspecteur permanent de PDU & en-têtes** (`step.headers`) pour les Parties 2 et 3, et **indicateurs d'état système** (anneau CPU, tables mémoire, métriques de scaling) pour les Parties 1 et 4.

3. **Cycle de visibilité des éléments de scène (`step.active`)** :
   - **Masquage complet avant première apparition** : tout élément qui n'a **pas encore été activé** entre l'étape `1` et l'étape courante reste totalement masqué (`hidden`), puis apparaît en douceur lors de l'étape où il entre en jeu.
   - **Atténuation après activation** : une fois qu'un élément a été introduit dans une étape antérieure, s'il ne figure plus dans `step.active` d'une étape ultérieure, il demeure visible mais **atténué** (`opacity ~0.35`) pour conserver le contexte architectural, et se ré-illumine à `100 %` dès qu'il redevient actif.

4. **Thème Crème par défaut + Mode Sombre** :
   - Support natif dès la Phase 1 d'un **thème Crème éditorial par défaut** (`#f4ebe0`) et d'une **bascule en Mode Sombre** chaud (`#181715`) mémorisée dans `localStorage` (avec `try/catch`).
   - Toutes les teintes de surfaces, de traits et les **3 faces (`top`, `left`, `right`) de chaque famille isométrique** sont exposées via des variables CSS sémantiques afin que les scènes SVG s'adaptent instantanément aux deux thèmes.
