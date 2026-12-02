# Strate — Virtualisation, Réseau & Cloud Computing

Cours interactif en français pour étudiants en informatique, illustré étape par étape par des diagrammes isométriques animés en SVG.  
L'objectif est de comprendre **ce qui se passe tout en bas** : du silicium (`VT-x`, `EPT`, `MMIO/DMA`) jusqu'aux architectures Cloud (`VPC`, `Load Balancers L4/L7`, `Multi-AZ`), en passant par l'encapsulation complète du modèle OSI et les réseaux virtualisés (`veth`, `802.1Q`, `VXLAN`, `CNI`).

---

## Aperçu du parcours (4 parties · 30 leçons · 197 étapes)

| Partie | Thème | Leçons | Notions clés |
| :--- | :--- | :---: | :--- |
| **01** | **Virtualisation** | 7 | Serveur nu, hyperviseur (VMM), Type 1 vs Type 2, `VT-x`/`AMD-V`/`VMCS`/`VM Exit`, `GVA→GPA→HPA` & `EPT`/`NPT`, E/S (`e1000`, `virtio`, `SR-IOV` + `IOMMU`), Conteneurs (`namespaces`, `cgroups v2`, `OverlayFS`) vs VM + **maquette 3D WebGL interactive** sur la leçon 1.2 |
| **02** | **Réseau & Modèle OSI** | 10 | Modèle en couches vs `TCP/IP`, **scène phare d'encapsulation/décapsulation HTTPS** (A → Switch → Routeur → B), détail complet émission/réception des 7 couches (**L7 Application** à **L1 Physique**) avec vrais champs d'en-têtes, et tableau synoptique animé (`2.10`) |
| **03** | **Réseau virtualisé** | 7 | `vNIC` (`virtio-net`/`vhost-net`/`tap0`), bridge Linux `br0` & table FDB, modes Bridge / NAT (`SNAT`/`DNAT`) / Host-Only, réseau conteneurs (`netns`, `veth`, `docker0`), VLAN `802.1Q` (12 bits), double encapsulation **VXLAN** (`UDP 4789`, `VNI 24 bits`), CNI Kubernetes (`BGP`, `eBPF`, `ClusterIP`) |
| **04** | **Cloud Computing** | 6 | Caractéristiques NIST, modèles de service (`On-Prem`, `IaaS`, `PaaS`, `SaaS`), déploiement (`Public`, `Privé`, `Hybride`), Régions & Zones de Disponibilité (`Multi-AZ` / `Failover`), ordonnancement & `Auto-Scaling`, réseau Cloud (`VPC`, `Security Groups`, `NLB L4` vs `ALB L7`) |

---

## Fonctionnalités clés

- **Moteur isométrique SVG piloté par les données (`Step[]`)** : projection à 30°, tri topologique 3D exact, masquage avant première introduction puis atténuation douce, fils colorés animés et pastilles numérotées reliées à une légende détaillée sous chaque schéma.
- **Inspecteur de PDU en temps réel** : affichage des en-têtes protocolaires ajoutés, modifiés ou retirés à chaque étape (`Ethernet II`, `802.1Q`, `IPv4`, `TCP`, `UDP`, `TLS 1.3`, `HTTP`, `VXLAN`).
- **Navigation & confort de lecture** :
  - Sommaire complet avec filtre instantané et suivi de progression mémorisé côté client (`localStorage`).
  - Lecteur étape par étape (`Précédent`, `Suivant`, `Lecture / Pause` à vitesse réglable `0.75× / 1× / 1.5×`, frise cliquable, raccourcis clavier `←` `→` `Espace` `R`).
  - **Zoom (`65 %` à `360 %`), déplacement libre à la souris et mode plein écran (`Échap`)** sur chaque diagramme.
  - **Thème Crème éditorial** par défaut + **Mode Sombre** chaleureux, respect de `prefers-reduced-motion` et `aria-live="polite"`.
- **Explorateur 3D optionnel (React Three Fiber)** : chargé à la demande (`next/dynamic`, `ssr: false`) sur la leçon `1.2` pour manipuler la pile Matériel → Hyperviseur → VM en vue assemblée ou éclatée.

---

## Stack technique

- **Framework** : Next.js 16 (App Router) + React 19 + TypeScript (`strict: true`)
- **Styles & animations** : Tailwind CSS v4 + Framer Motion (`motion`)
- **Rendu graphique** : SVG isométrique pur + React Three Fiber / `@react-three/drei` (lazy uniquement sur la vue 3D bonus)
- **Données** : 100 % statique, sans backend

---

## Structure du projet

```text
app/
  page.tsx                       # Sommaire général des 4 parties
  [part]/[lesson]/page.tsx       # Page statique d'une leçon (Suspense + LessonViewClient)
  demo/page.tsx                  # Banc d'essai des primitives isométriques
  icon.svg, favicon.ico, apple-icon.png
components/
  iso/                           # IsoCanvas, IsoCube, IsoPlatform, IsoLabel, Link, Packet, SceneRenderer
  lesson/                        # LessonPlayer, CourseHome, CourseSidebar, PduInspector, OsiRecapTable
  scenes/                        # Scènes isométriques par partie + HypervisorScene3D (R3F)
  ui/                            # BrandLogo, ThemeToggle
content/
  types.ts                       # Modèle de données Step / Lesson / CoursePart
  part1-virtualisation.ts        # Partie 1 (7 leçons)
  part2a-osi-upper.ts            # Partie 2A (leçons 2.1 à 2.5)
  part2b-osi-lower.ts            # Partie 2B (leçons 2.6 à 2.10)
  part3-reseau-virtuel.ts        # Partie 3 (7 leçons)
  part4-cloud.ts                 # Partie 4 (6 leçons)
lib/
  iso.ts                         # Projection 30°, tri topologique 3D et géométrie
  progress.ts                    # Persistance locale de la progression
```

---

## Installation et lancement

```bash
# 1. Installer les dépendances
npm install

# 2. Lancer le serveur de développement
npm run dev
```

Ouvrir ensuite [http://localhost:3000](http://localhost:3000) dans le navigateur.

### Scripts disponibles

```bash
npm run dev      # Serveur de développement Next.js (Turbopack)
npm run lint     # Vérification ESLint
npm run build    # Compilation TypeScript + build de production (42 routes)
npm run start    # Démarrer le build de production
```
