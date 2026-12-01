import type { CoursePart } from "./types";

export const part1Virtualisation: CoursePart = {
  slug: "virtualisation",
  number: "01",
  title: "Virtualisation matérielle et système",
  shortTitle: "Virtualisation",
  description:
    "Du serveur physique sous-exploité jusqu'aux extensions silicium x86 (Intel VT-x, EPT, SR-IOV) et à l'isolation par noyau partagé des conteneurs Linux : anatomie rigoureuse des couches d'abstraction système.",
  tone: "hypervisor",
  lessons: [
    // =========================================================================
    // LEÇON 1.1 — SANS VIRTUALISATION
    // =========================================================================
    {
      slug: "sans-virtualisation",
      number: "1.1",
      title: "Avant la virtualisation : le dilemme du serveur nu",
      subtitle:
        "Pourquoi l'équation « 1 serveur physique = 1 système d'exploitation = 1 application » conduit soit au gaspillage matériel massif, soit aux pannes en cascade.",
      durationMinutes: 10,
      level: "Fondamental",
      sceneKey: "p1-1",
      stepDurationMs: 5600,
      objectives: [
        "Expliquer le couplage historique entre matériel x86, noyau d'OS et pile applicative.",
        "Quantifier le sous-emploi chronique (CPU ~10–15 %, RAM immobilisée) du déploiement en silo.",
        "Analyser les conflits d'ABI, de ports réseau et l'effet domino lors d'une co-localisation sans isolation.",
      ],
      steps: [
        {
          id: "p1-1-s1",
          badge: "COUPLAGE MATÉRIEL",
          title: "Un serveur physique piloté par un unique noyau",
          description:
            "Sur une machine nue (*bare-metal*), la séquence d'amorçage UEFI/BIOS transfère le contrôle total du processeur, des contrôleurs mémoire et du bus PCIe à un seul noyau de système d'exploitation. Ce noyau s'approprie l'intégralité des cœurs physiques et configure une table globale unique de descripteurs d'interruptions (IDT).",
          operations: [
            "Amorçage UEFI → chargement d'un unique noyau en mémoire physique contiguë",
            "Prise de possession exclusive des 16 cœurs logiques et des 64 Go de RAM ECC",
            "Initialisation directe des pilotes matériels (stockage RAID/NVMe, carte réseau)",
          ],
          tip: "Sans couche d'interposition, le système d'exploitation suppose par construction qu'il est seul maître à bord de la machine physique.",
          active: ["srv-a-hw", "srv-a-os", "lbl-a-os"],
          metrics: [
            { label: "Topologie", value: "1 OS / châssis", tone: "network" },
            { label: "Cœurs acquis", value: "16 / 16 pCPU", tone: "hardware" },
            { label: "RAM adressée", value: "64 Go directs", tone: "hardware" },
          ],
        },
        {
          id: "p1-1-s2",
          badge: "MODÈLE EN SILO",
          title: "Une application critique par serveur pour éviter les interférences",
          description:
            "Pour garantir la stabilité en production dans les années 1990–2000, les administrateurs appliquaient la règle d'or d'un service majeur par châssis physique (ici `App CRM`). Chaque équipe dimensionne alors le matériel pour absorber le pic annuel de charge, même si le trafic nominal reste faible 95 % du temps.",
          operations: [
            "Déploiement dédié du service CRM sur l'instance système du Serveur A",
            "Dimensionnement matériel calé sur le pic maximal théorique (sur-provisionnement)",
            "Traitement nominal des requêtes clientes n'occupant que 2 cœurs sur 16",
          ],
          tip: "Le délai d'approvisionnement d'un nouveau service se chiffrait alors en semaines : commande fournisseur, mise en baie, câblage électrique et installation OS.",
          active: ["srv-a-hw", "srv-a-os", "app-crm", "lnk-req-crm"],
          packet: {
            from: "client-req",
            to: "app-crm",
            label: "Trafic nominal CRM",
            tone: "request",
            shape: "dot",
          },
          metrics: [
            { label: "Charge CPU moy.", value: "12 %", tone: "vm" },
            { label: "RAM active", value: "12 Go / 64 Go", tone: "vm" },
            { label: "Délai déploiement", value: "3 à 6 semaines", tone: "hardware" },
          ],
        },
        {
          id: "p1-1-s3",
          badge: "SOUS-EMPLOI",
          title: "Le gaspillage énergétique et financier des ressources figées",
          description:
            "Les relevés industriels pré-virtualisation en centre de données montraient un taux d'occupation CPU moyen compris entre 8 % et 15 %. Pourtant, un serveur x86 au repos consomme encore 50 % à 65 % de sa puissance électrique maximale, tandis que ses 52 Go de RAM inemployés sont physiquement impossibles à prêter au serveur voisin.",
          operations: [
            "14 cœurs restent majoritairement dans les états d'attente matériels C-states (HLT)",
            "52 Go de DRAM alimentés électriquement mais inutilisables par d'autres projets",
            "Multiplication des baies 1U/2U, de la climatisation (PUE) et des licences matérielles",
          ],
          tip: "En ingénierie Cloud, on appelle « ressource échouée » (*stranded resource*) une capacité payée et alimentée qu'aucun mécanisme logiciel ne permet de réallouer ailleurs.",
          active: ["srv-a-hw", "srv-a-os", "app-crm", "idle-res", "lbl-a-waste"],
          metrics: [
            { label: "CPU inexploité", value: "88 % dormant", tone: "hardware" },
            { label: "RAM immobilisée", value: "52 Go bloqués", tone: "hardware" },
            { label: "Conso. au repos", value: "~185 W / serveur", tone: "packet" },
          ],
        },
        {
          id: "p1-1-s4",
          badge: "CO-LOCALISATION",
          title: "La tentation de regrouper plusieurs applications sur le même OS",
          description:
            "Pour rentabiliser le matériel sans virtualisation, on tente alors d'installer plusieurs applications métiers sur un même système d'exploitation (`Serveur B`). Toutes partagent désormais le même espace d'identifiants de processus (PID), la même pile TCP/IP, la même arborescence racine `/` et le même compte administrateur `root`.",
          operations: [
            "Exécution conjointe d'App ERP dans l'espace utilisateur du Serveur B",
            "Partage global des tables de sockets TCP/UDP (un seul service autorisé sur le port 443)",
            "Visibilité mutuelle des processus et des fichiers temporaires sous /tmp et /etc",
          ],
          tip: "Deux serveurs HTTPS co-localisés sur une même adresse IP entrent immédiatement en collision `EADDRINUSE` à l'appel système `bind(443)` sans reverse-proxy.",
          active: ["srv-b-hw", "srv-b-os", "app-erp", "lbl-b-os"],
          metrics: [
            { label: "Espace PID", value: "Unique global", tone: "network" },
            { label: "Racine FS", value: "/ partagée", tone: "network" },
            { label: "Ports réseau", value: "Collision directe", tone: "packet" },
          ],
        },
        {
          id: "p1-1-s5",
          badge: "DEPENDENCY HELL",
          title: "Conflits de bibliothèques dynamiques et d'environnements",
          description:
            "L'arrivée d'une seconde application (`App API`) révèle l'impasse logicielle : l'ERP historique exige `OpenSSL 1.1` et `Python 3.8`, tandis que la nouvelle API requiert `OpenSSL 3.0` et une mise à jour de `glibc`. Une mise à jour globale dans `/usr/lib` écrase les symboles ABI partagés et brise instantanément l'application existante.",
          operations: [
            "Chargement dynamique via ld-linux.so résolvant les objets .so dans /usr/lib64",
            "Mise à jour de libssl.so pour App API → rupture de compatibilité ABI pour App ERP",
            "Fenêtres de maintenance bloquées : impossible de redémarrer l'OS pour un seul service",
          ],
          tip: "Même les gestionnaires d'environnements virtuels applicatifs ne protègent ni des mises à jour de la `glibc`, ni des paramètres noyau `sysctl`, ni des modules pilotes.",
          active: [
            "srv-b-hw",
            "srv-b-os",
            "shared-libs",
            "app-erp",
            "app-api",
            "lnk-abi-clash",
            "lbl-b-libs",
          ],
          packet: {
            from: "app-api",
            to: "lib-hub",
            label: "Écrasement libssl.so",
            tone: "request",
            shape: "dot",
          },
          metrics: [
            { label: "Liaison dyn.", value: "/usr/lib commun", tone: "packet" },
            { label: "Conflit ABI", value: "OpenSSL 1.1 ≠ 3.0", tone: "packet" },
            { label: "Couplage MàJ", value: "Critique", tone: "packet" },
          ],
        },
        {
          id: "p1-1-s6",
          badge: "EFFET DOMINO",
          title: "Absence d'isolation des pannes et de la sécurité",
          description:
            "Sans cloisonnement fort, le moindre incident dégénère en panne totale : une fuite mémoire dans `App API` sature la RAM et déclenche l'`OOM Killer` du noyau qui peut abattre `App ERP`, une boucle infinie monopolise l'ordonnanceur, une compromission `root` expose toutes les bases locales, et un *kernel panic* éteint l'ensemble des services simultanément.",
          operations: [
            "Saturation mémoire par App API → déclenchement global de l'OOM Killer noyau",
            "Compromission d'un démon privilégié → lecture latérale des secrets d'App ERP",
            "Bogue pilote ou noyau (Kernel Panic) → interruption brutale de 100 % des applications",
          ],
          tip: "Ce double échec — gaspillage en silo sur le Serveur A, fragilité systémique sur le Serveur B — est très exactement le problème fondateur résolu par la virtualisation.",
          active: [
            "srv-a-hw",
            "srv-a-os",
            "idle-res",
            "srv-b-hw",
            "srv-b-os",
            "shared-libs",
            "app-erp",
            "app-api",
            "lnk-abi-clash",
            "lnk-crash-prop",
            "lbl-b-panic",
          ],
          packet: {
            from: "lib-hub",
            to: "app-erp",
            label: "OOM / Kernel Panic",
            tone: "control",
            shape: "cube",
          },
          metrics: [
            { label: "Rayon de panne", value: "100 % du serveur", tone: "packet" },
            { label: "Isolation sécu.", value: "Nulle si root", tone: "packet" },
            { label: "Besoin clé", value: "Découpler OS / HW", tone: "hypervisor" },
          ],
        },
      ],
    },

    // =========================================================================
    // LEÇON 1.2 — L'HYPERVISEUR (VMM)
    // =========================================================================
    {
      slug: "hyperviseur",
      number: "1.2",
      title: "L'hyperviseur (VMM) : abstraire, isoler et mutualiser",
      subtitle:
        "Comment l'insertion d'un moniteur de machines virtuelles brise le lien rigide entre matériel physique et systèmes d'exploitation invités.",
      durationMinutes: 12,
      level: "Fondamental",
      sceneKey: "p1-2",
      stepDurationMs: 5600,
      objectives: [
        "Définir le rôle d'un Virtual Machine Monitor (VMM) selon les trois propriétés de Popek et Goldberg.",
        "Distinguer ressources physiques (pCPU, RAM hôte) et ressources virtuelles exposées (vCPU, RAM invitée).",
        "Comprendre le confinement des pannes, la consolidation hétérogène et l'encapsulation de l'état machine.",
      ],
      steps: [
        {
          id: "p1-2-s1",
          badge: "INTERPOSITION",
          title: "Insertion de la couche hyperviseur au-dessus du matériel",
          description:
            "Au lieu de confier la machine physique à un système d'exploitation applicatif, on intercale une couche logicielle mince et hautement privilégiée : l'**hyperviseur**, ou *Virtual Machine Monitor* (VMM). C'est désormais lui, et lui seul, qui possède les processeurs physiques (`pCPU`), la mémoire ECC et les contrôleurs d'entrées/sorties.",
          operations: [
            "Démarrage de l'hyperviseur dans le niveau de privilège matériel le plus élevé",
            "Inventaire de la topologie NUMA, des 32 pCPU et des 128 Go de DRAM physique",
            "Activation des mécanismes matériels d'interception avant tout lancement d'invité",
          ],
          tip: "Formulé dès 1974 par Popek et Goldberg, un VMM valide doit garantir trois propriétés : **équivalence** d'exécution, **contrôle total des ressources** et **efficacité** quasi native.",
          active: ["hw-base", "vmm-layer", "lbl-vmm-role"],
          metrics: [
            { label: "Maître matériel", value: "Hyperviseur (VMM)", tone: "hypervisor" },
            { label: "Pool physique", value: "32 pCPU · 128 Go", tone: "hardware" },
            { label: "Surface code VMM", value: "Minimale & auditée", tone: "ok" },
          ],
        },
        {
          id: "p1-2-s2",
          badge: "ENCAPSULATION",
          title: "Naissance d'une machine virtuelle et de son OS invité",
          description:
            "L'hyperviseur projette vers le haut l'illusion complète d'un ordinateur x86 standardisé : processeurs virtuels (`vCPU`), mémoire linéaire démarrant à l'adresse zéro, BIOS/UEFI virtuel, disque et carte réseau virtuels. À l'intérieur de cette enveloppe (`VM 1`), un noyau Debian complet démarre sans savoir qu'il ne touche pas le silicium réel.",
          operations: [
            "Création d'un matériel virtuel synthétique (4 vCPU, 16 Go RAM, contrôleur PCIe virtuel)",
            "Amorçage d'un noyau invité indépendant (Debian Linux) dans son propre espace mémoire",
            "Interception transparente par le VMM des opérations sensibles de configuration matérielle",
          ],
          tip: "On appelle **OS invité** (*Guest OS*) le système d'exploitation s'exécutant à l'intérieur d'une VM, par opposition à l'**hôte** (*Host*) qui pilote le serveur physique.",
          active: [
            "hw-base",
            "vmm-layer",
            "vm1-os",
            "vm1-cube",
            "lnk-vmm-1",
            "lbl-guest-os",
          ],
          metrics: [
            { label: "VM 1 vCPU", value: "4 vCPU exposés", tone: "vm" },
            { label: "RAM invitée", value: "16 Go isolés", tone: "vm" },
            { label: "Indépendance OS", value: "Noyau dédié", tone: "network" },
          ],
        },
        {
          id: "p1-2-s3",
          badge: "CONSOLIDATION",
          title: "Coexistence d'OS hétérogènes sur un seul châssis",
          description:
            "Puisque chaque machine virtuelle dispose de son propre noyau et de ses propres bibliothèques `/usr/lib` ou `System32`, un même serveur physique héberge simultanément une `VM 1` sous Debian 12, une `VM 2` de base de données sous Rocky Linux 9 (noyau différent) et une `VM 3` sous Windows Server — sans aucun conflit d'ABI ni de port TCP.",
          operations: [
            "Instanciation parallèle de VM 2 (Rocky Linux, 8 vCPU) et VM 3 (Windows Server, 4 vCPU)",
            "Attribution d'une adresse MAC et d'une pile IP distinctes à chaque machine virtuelle",
            "Chaque VM peut écouter sur son propre port 443 et redémarrer indépendamment des autres",
          ],
          tip: "Le ratio de consolidation typique en entreprise varie de 8:1 à 25:1 VM par serveur physique, divisant drastiquement l'empreinte énergétique et immobilière du datacenter.",
          active: [
            "hw-base",
            "vmm-layer",
            "vm1-os",
            "vm1-cube",
            "vm2-os",
            "vm2-cube",
            "vm3-os",
            "vm3-cube",
            "lnk-vmm-1",
            "lnk-vmm-2",
            "lnk-vmm-3",
          ],
          metrics: [
            { label: "OS simultanés", value: "Debian + Rocky + Win", tone: "ok" },
            { label: "Conflits libs", value: "0 (FS disjoints)", tone: "ok" },
            { label: "vCPU alloués", value: "16 vCPU cumulés", tone: "hypervisor" },
          ],
        },
        {
          id: "p1-2-s4",
          badge: "ORDONNANCEMENT",
          title: "Multiplexage temporel des vCPU et mutualisation dynamique",
          description:
            "Un `vCPU` n'est pas un cœur physique réservé en permanence : c'est un contexte d'exécution que l'ordonnanceur du VMM place dynamiquement sur les `pCPU` libres par tranches de quelques millisecondes (*time-slicing*). Quand `VM 1` attend le réseau, ses cycles processeur profitent immédiatement aux requêtes SQL de `VM 2`.",
          operations: [
            "File d'exécution du VMM : élection des vCPU prêts vers les cœurs physiques disponibles",
            "Respect des poids, réservations garanties (MHz/Go min) et plafonds (quotas max)",
            "Mutualisation statistique des pics de charge portant l'usage serveur vers 75–80 %",
          ],
          tip: "On peut même allouer plus de vCPU cumulés qu'il n'existe de pCPU physiques (*CPU overcommit*, ex. ratio 2:1 à 4:1) tant que toutes les VM ne saturent pas leurs cœurs au même instant.",
          active: [
            "hw-base",
            "vmm-layer",
            "vm1-cube",
            "vm2-os",
            "vm2-cube",
            "vm3-cube",
            "lnk-vmm-2",
            "lbl-vcpu-sched",
            "lbl-pool-eff",
          ],
          packet: {
            from: "hw-core",
            to: "vm2-cube",
            label: "Quantum pCPU alloué",
            tone: "encap",
            shape: "dot",
          },
          metrics: [
            { label: "Utilisation hôte", value: "~78 % utile", tone: "ok" },
            { label: "Quantum VMM", value: "1 à 10 ms", tone: "hypervisor" },
            { label: "QoS ressources", value: "Shares & Limits", tone: "hypervisor" },
          ],
        },
        {
          id: "p1-2-s5",
          badge: "CLOISONNEMENT",
          title: "Isolation étanche des pannes et des compromissions",
          description:
            "Supposons qu'un pilote défectueux provoque un écran bleu (*BSOD*) ou une boucle infinie dans `VM 3 · Test`. L'exception matérielle reste intégralement piégée dans le périmètre de `VM 3` par l'hyperviseur : ni l'espace mémoire de `VM 1`, ni les transactions SQL de `VM 2`, ni les autres cœurs physiques ne subissent la moindre perturbation.",
          operations: [
            "Déclenchement d'une faute fatale noyau (Triple Fault / BSOD) à l'intérieur de VM 3",
            "Interception de la faute par le VMM qui réinitialise ou suspend uniquement le domaine VM 3",
            "Maintien des tables mémoire matérielles interdisant tout accès inter-VM en RAM",
          ],
          tip: "L'unité de défaillance (*blast radius*) redevient la seule machine virtuelle concernée, tout en conservant les gains économiques d'un serveur mutualisé.",
          active: [
            "hw-base",
            "vmm-layer",
            "vm1-cube",
            "vm2-cube",
            "vm3-os",
            "vm3-cube",
            "lnk-vmm-3",
            "lbl-fault-box",
          ],
          packet: {
            from: "vm3-cube",
            to: "vmm-p3",
            label: "Panic piégé et confiné",
            tone: "request",
            shape: "cube",
          },
          metrics: [
            { label: "État VM 3", value: "Crash isolé", tone: "packet" },
            { label: "Impact VM 1 & 2", value: "0 % · SLA intact", tone: "ok" },
            { label: "Cloison RAM", value: "Matérielle stricte", tone: "hypervisor" },
          ],
        },
        {
          id: "p1-2-s6",
          badge: "MACHINE LOGICIELLE",
          title: "Découplage total : snapshots, clonage et migration à chaud",
          description:
            "Parce qu'une machine virtuelle ne dépend plus des numéros de série ou des cartes PCIe exactes du serveur hôte, son état entier se résume à une configuration déclarative, des images disques (`qcow2`, `VMDK`) et des pages de RAM. Le VMM peut figer cet état (*snapshot*), cloner un serveur en secondes ou le déplacer en marche vers un autre hôte (*Live Migration*).",
          operations: [
            "Sérialisation atomique des registres vCPU, de l'état des périphériques et de la RAM sale",
            "Copie itérative en arrière-plan des pages mémoire modifiées (dirty pages bitmap) sur le réseau",
            "Bascule finale vers un second châssis physique avec une coupure inférieure à 50 ms",
          ],
          tip: "La *Live Migration* (vMotion, `virsh migrate --live`) permet de vider un serveur physique pour remplacer une barrette RAM défectueuse en plein jour sans interrompre les applications !",
          active: [
            "hw-base",
            "vmm-layer",
            "vm1-os",
            "vm1-cube",
            "vm2-os",
            "vm2-cube",
            "vm3-os",
            "vm3-cube",
            "lbl-live-mig",
          ],
          packet: {
            from: "vm1-cube",
            to: "vmm-p1",
            label: "Snapshot RAM + vCPU",
            tone: "response",
            shape: "cube",
          },
          metrics: [
            { label: "Clonage VM", value: "< 5 secondes", tone: "ok" },
            { label: "Coupure Live Mig.", value: "15 à 50 ms", tone: "ok" },
            { label: "Format disque", value: "qcow2 / VMDK", tone: "vm" },
          ],
        },
      ],
    },

    // =========================================================================
    // LEÇON 1.3 — TYPE 1 VS TYPE 2
    // =========================================================================
    {
      slug: "type1-vs-type2",
      number: "1.3",
      title: "Hyperviseurs Type 1 (Bare-Metal) vs Type 2 (Hébergés)",
      subtitle:
        "Comparer l'architecture, la latence d'accès matériel et les cas d'usage entre un hyperviseur de centre de données (ESXi, KVM, Xen) et un hyperviseur de poste de travail (VirtualBox, Workstation).",
      durationMinutes: 11,
      level: "Fondamental",
      sceneKey: "p1-3",
      stepDurationMs: 5600,
      objectives: [
        "Différencier structurellement les piles logicielles Type 1 (natif) et Type 2 (hébergé).",
        "Expliquer l'origine du surcoût d'ordonnancement et d'E/S dans un hyperviseur de Type 2.",
        "Comprendre pourquoi Linux/KVM est classé comme hyperviseur de Type 1 malgré la présence d'un espace utilisateur Linux.",
      ],
      steps: [
        {
          id: "p1-3-s1",
          badge: "TYPE 1 · NATIF",
          title: "L'hyperviseur bare-metal s'installe directement sur le silicium",
          description:
            "Dans une architecture de **Type 1** (VMware ESXi, Citrix/Xen Project, Microsoft Hyper-V), aucun système d'exploitation généraliste préexistant ne s'interpose. L'hyperviseur démarre directement depuis le firmware UEFI du serveur : il embarque son propre micro-ordonnanceur orienté vCPU, son allocateur NUMA et ses pilotes matériels certifiés.",
          operations: [
            "Boot direct de l'image hyperviseur (~150 à 400 Mo en RAM) sans couche OS intermédiaire",
            "Contrôle direct des contrôleurs d'interruptions APIC et des files matérielles NVMe/NIC",
            "Absence totale d'environnement graphique, de suite bureautique ou de services superflus",
          ],
          tip: "Moins il y a de lignes de code privilégiées sous les VM (*Trusted Computing Base*), plus la surface d'attaque sécuritaire et la fréquence des redémarrages hôtes diminuent.",
          active: ["t1-hw", "t1-hv", "lbl-t1-hv"],
          metrics: [
            { label: "Couches sous VM", value: "1 seule (VMM)", tone: "hypervisor" },
            { label: "Empreinte RAM", value: "~300 Mo dédiés", tone: "ok" },
            { label: "Cible", value: "Datacenter / Cloud", tone: "hardware" },
          ],
        },
        {
          id: "p1-3-s2",
          badge: "CHEMIN COURT",
          title: "Latence déterministe et haut débit pour la production",
          description:
            "Lorsque `VM Prod A` ou `VM Prod B` effectue une opération réseau ou disque sur un hyperviseur Type 1, la requête ne traverse que le VMM avant d'atteindre le pilote matériel physique (voire le contourne par DMA direct). L'ordonnanceur connaît la topologie exacte des caches L3 et des nœuds mémoire NUMA du serveur.",
          operations: [
            "Placement affinitaire des vCPU et des pages mémoire sur le même socket NUMA physique",
            "Traversée directe VM → VMM → carte réseau 25/100 GbE sans changement d'espace utilisateur hôte",
            "Garantie de gigue (jitter) minimale indispensable aux bases transactionnelles et nœuds Kubernetes",
          ],
          tip: "100 % des grands fournisseurs Cloud (AWS Nitro/KVM, Google Cloud KVM, Azure Hyper-V) reposent exclusivement sur des architectures de Type 1.",
          active: [
            "t1-hw",
            "t1-hv",
            "t1-vm1",
            "t1-vm2",
            "lnk-t1-path",
            "lbl-t1-direct",
          ],
          packet: {
            from: "t1-vm1",
            to: "t1-hw-port",
            label: "Accès direct VMM → Matériel",
            tone: "response",
            shape: "dot",
          },
          metrics: [
            { label: "Surcoût CPU", value: "< 2 à 3 %", tone: "ok" },
            { label: "Gigue latence", value: "Microsecondes", tone: "ok" },
            { label: "Support NUMA", value: "Natif strict", tone: "hypervisor" },
          ],
        },
        {
          id: "p1-3-s3",
          badge: "TYPE 2 · HÉBERGÉ",
          title: "Un système d'exploitation de bureau comme socle préalable",
          description:
            "Sur l'ordinateur portable d'un développeur ou d'un étudiant (`Serveur / Poste Type 2`), le matériel est déjà gouverné par un **OS hôte généraliste** : Windows 11, macOS ou Ubuntu Desktop. Cet OS exécute quotidiennement un navigateur, un éditeur de code (`Apps Hôtes`), un compositeur graphique et un système de fichiers grand public.",
          operations: [
            "Le noyau de l'OS hôte détient le contrôle primaire de la RAM paginée et des pilotes USB/Wi-Fi",
            "Coexistence permanente avec des dizaines de processus interactifs utilisateurs (IDE, Chrome)",
            "Priorité de l'ordonnanceur hôte optimisée pour la réactivité de l'interface graphique",
          ],
          tip: "Le grand atout d'un OS hôte généraliste est sa compatibilité universelle avec les périphériques portables : Wi-Fi, Bluetooth, GPU hybrides, écrans Retina et mise en veille.",
          active: ["t2-hw", "t2-host-os", "t2-apps", "lbl-t2-os"],
          metrics: [
            { label: "Maître matériel", value: "OS Hôte Desktop", tone: "network" },
            { label: "Concurrence", value: "IDE, navigateur...", tone: "container" },
            { label: "Compatibilité HW", value: "Universelle (PC)", tone: "ok" },
          ],
        },
        {
          id: "p1-3-s4",
          badge: "DOUBLE COUCHE",
          title: "L'hyperviseur Type 2 tourne côte à côte avec les applications",
          description:
            "Oracle VirtualBox, VMware Workstation ou Fusion s'installent comme une application sur l'OS hôte (souvent appuyée par un module pilote auxiliaire comme `vboxdrv` ou l'API `Hypervisor.framework` / `WHPX`). La `VM Lab` subit alors une **double médiation** : ses vCPU sont des threads soumis à l'ordonnanceur de l'OS hôte, et ses écritures disque passent par des appels système classiques vers un fichier hôte.",
          operations: [
            "Instanciation de l'hyperviseur Type 2 comme processus utilisateur en concurrence avec l'IDE",
            "Écriture disque invitée → interprétée par le VMM → syscall write() dans le VFS de l'OS hôte",
            "Si l'OS hôte swappe sous pression mémoire ou plante, toutes les VM hébergées s'effondrent",
          ],
          tip: "Observez la différence de hauteur sur le schéma isométrique : une E/S en Type 2 franchit une couche système supplémentaire complète avant d'atteindre le matériel.",
          active: [
            "t2-hw",
            "t2-host-os",
            "t2-apps",
            "t2-hv",
            "t2-vm1",
            "lnk-t2-path",
            "lbl-t2-hv",
            "lbl-t2-cost",
          ],
          packet: {
            from: "t2-vm1",
            to: "t2-hw-port",
            label: "VM → VMM → Syscall OS → HW",
            tone: "request",
            shape: "dot",
          },
          metrics: [
            { label: "Couches sous VM", value: "2 (VMM + OS Hôte)", tone: "packet" },
            { label: "Latence E/S", value: "+15 à +40 %", tone: "packet" },
            { label: "Dépendance panne", value: "Liée à l'OS hôte", tone: "packet" },
          ],
        },
        {
          id: "p1-3-s5",
          badge: "CAS D'ÉCOLE · KVM",
          title: "Pourquoi Linux + KVM est un véritable hyperviseur de Type 1",
          description:
            "L'architecture **KVM** (*Kernel-based Virtual Machine*, intégrée au noyau Linux depuis la version 2.6.20) brouille souvent les pistes des débutants : on installe une distribution Linux minimale, puis le module noyau `kvm-intel.ko` ou `kvm-amd.ko` **transforme directement le noyau Linux lui-même en hyperviseur bare-metal** exécuté en mode matériel VMX Root !",
          operations: [
            "Chargement de /dev/kvm au cœur du noyau Linux : exécution directe des vCPU sur le matériel",
            "Réutilisation directe de l'ordonnanceur Linux (CFS/EEVDF) et du gestionnaire mémoire mature",
            "Délégation de la seule émulation des périphériques lents à un processus léger dédié (QEMU / Cloud Hypervisor / Firecracker)",
          ],
          tip: "Dans l'industrie moderne (AWS Firecracker, Proxmox VE, OpenStack, GCP), le duo **Linux/KVM** allie les performances pures du Type 1 à la richesse de l'écosystème de pilotes Linux.",
          active: ["t1-hw", "t1-hv", "t1-vm1", "t1-vm2", "lbl-t1-hv", "lbl-t1-kvm"],
          metrics: [
            { label: "Architecture KVM", value: "Type 1 intégré noyau", tone: "ok" },
            { label: "Interface API", value: "ioctl(/dev/kvm)", tone: "hypervisor" },
            { label: "VMM minimal AWS", value: "Firecracker (Rust)", tone: "vm" },
          ],
        },
        {
          id: "p1-3-s6",
          badge: "SYNTHÈSE INGÉNIEUR",
          title: "Choisir la bonne architecture selon le contexte opérationnel",
          description:
            "Les deux familles ne s'opposent pas mais répondent à deux métiers distincts : le **Type 2** excelle en ergonomie immédiate pour tester un réseau virtuel multi-OS, reproduire un bogue ou analyser un malware en bac à sable sur son poste ; le **Type 1** est l'unique standard viable dès qu'entrent en jeu disponibilité 24/7, haute densité, isolation multi-locataires et performances I/O.",
          operations: [
            "Production / Cloud IaaS / Cluster privé haute disponibilité → Type 1 exclusif (KVM, ESXi, Xen)",
            "Développement local / TP réseaux / rétrocompatibilité logicielle → Type 2 (VirtualBox, Workstation)",
            "Vérification systématique de l'activation matérielle VT-x / AMD-V dans le BIOS pour les deux types",
          ],
          tip: "Retenez ce critère décisif : si la coupure d'une session utilisateur ou d'un serveur graphique hôte peut tuer la VM, vous êtes face à du Type 2.",
          active: [
            "t1-hw",
            "t1-hv",
            "t1-vm1",
            "t1-vm2",
            "t2-hw",
            "t2-host-os",
            "t2-hv",
            "t2-vm1",
            "t2-apps",
            "lbl-t1-hv",
            "lbl-t2-hv",
          ],
          metrics: [
            { label: "Prod Datacenter", value: "Type 1 (99,99 % SLA)", tone: "ok" },
            { label: "Poste Ingénieur", value: "Type 2 (Flexibilité)", tone: "vm" },
            { label: "Prérequis CPU", value: "VT-x / AMD-V requis", tone: "hardware" },
          ],
        },
      ],
    },

    // =========================================================================
    // LEÇON 1.4 — VIRTUALISATION DU CPU
    // =========================================================================
    {
      slug: "virtualisation-cpu",
      number: "1.4",
      title: "Virtualisation du CPU : anneaux x86, VT-x / AMD-V et cycle VM Exit",
      subtitle:
        "Du théorème de Popek & Goldberg aux extensions matérielles Intel VT-x et AMD-V : comment exécuter un noyau invité à pleine vitesse sans lui céder le contrôle du processeur.",
      durationMinutes: 15,
      level: "Avancé",
      sceneKey: "p1-4",
      stepDurationMs: 6000,
      objectives: [
        "Maîtriser les anneaux de privilège x86 (Ring 0 à Ring 3) et la distinction entre instructions privilégiées et instructions sensibles.",
        "Expliquer pourquoi l'architecture x86 classique violait le théorème de Popek & Goldberg avant 2005.",
        "Détailler le fonctionnement matériel des modes VMX Root / Non-Root, de la structure VMCS et des transitions VM Entry / VM Exit.",
      ],
      steps: [
        {
          id: "p1-4-s1",
          badge: "ANNEAUX X86",
          title: "Protection par anneaux (Ring 0 vs Ring 3) et théorème de Popek & Goldberg",
          description:
            "L'architecture x86 définit 4 niveaux de privilège matériels encodés sur 2 bits (`CPL`, *Current Privilege Level*) dans le registre `CS` : en pratique, les applications tournent en **Ring 3** et le noyau en **Ring 0**. En 1974, Popek et Goldberg démontrent qu'une architecture est classiquement virtualisable *si et seulement si* toute **instruction sensible** (qui lit ou modifie la configuration matérielle ou l'état privilégié) est un sous-ensemble des **instructions privilégiées** (qui déclenchent une exception matérielle *trap* hors du Ring 0).",
          operations: [
            "Exécution non privilégiée des calculs applicatifs (ADD, MOV, JMP) en Ring 3 à vitesse native",
            "Transition contrôlée Ring 3 → Ring 0 uniquement via l'instruction SYSCALL ou une interruption",
            "Exigence formelle de virtualisation : Instruction Sensible ⟹ Instruction Privilégiée (Trap garanti)",
          ],
          tip: "Si un OS invité dé-privilégié exécute `HLT` ou `MOV CR3`, le processeur lève une faute `#GP(0)` (General Protection Fault) : l'hyperviseur peut alors intercepter et simuler l'effet attendu.",
          active: ["cpu-silicon", "guest-ring0", "guest-ring3", "lnk-syscall", "lbl-popek"],
          packet: {
            from: "guest-ring3",
            to: "guest-ring0",
            label: "SYSCALL (CPL 3 → 0)",
            tone: "request",
            shape: "dot",
          },
          metrics: [
            { label: "CPL Noyau", value: "Ring 0 (2 bits = 00)", tone: "vm" },
            { label: "CPL Utilisateur", value: "Ring 3 (2 bits = 11)", tone: "container" },
            { label: "Condition P&G", value: "Sensible ⊆ Privilégiée", tone: "hardware" },
          ],
        },
        {
          id: "p1-4-s2",
          badge: "ANOMALIE X86",
          title: "Le casse-tête historique du x86 et la dé-privilégiation en Ring 1",
          description:
            "Pour empêcher le noyau invité de contrôler le vrai matériel, l'approche classique **trap-and-emulate** consiste à placer le VMM en Ring 0 et à reléguer le noyau invité en **Ring 1** (*ring deprivileging*). Or, sur le jeu d'instructions x86 historique, **17 instructions sensibles n'étaient pas privilégiées** ! Par exemple, `SGDT`/`SIDT` lisaient directement la vraie table hôte sans trapper, et `POPF` ignorait silencieusement la modification du bit d'interruption `IF` en Ring 1 au lieu de lever une exception.",
          operations: [
            "Tentative de placer le noyau invité en Ring 1 (ou Ring 3) au-dessus du VMM en Ring 0",
            "Échec silencieux de POPF, SMSW, SGDT ou lecture directe du CPL dans CS par l'invité",
            "Parade logicielle historique (VMware 1999 / Xen) : traduction binaire à la volée ou paravirtualisation de l'OS",
          ],
          tip: "VMware inspectait dynamiquement le code binaire du noyau invité bloc par bloc pour réécrire ces 17 instructions fautives avant exécution ; Xen exigeait quant à lui de modifier le code source Linux pour remplacer ces instructions par des *hypercalls*.",
          active: [
            "cpu-silicon",
            "vmx-nonroot",
            "guest-ring0",
            "vmm-ring0",
            "lbl-popek",
            "lbl-ring1-hist",
          ],
          metrics: [
            { label: "Instr. x86 fautives", value: "17 non piégées", tone: "packet" },
            { label: "Exemples critiques", value: "POPF, SGDT, SIDT", tone: "packet" },
            { label: "Parade pré-2005", value: "Traduction binaire", tone: "hypervisor" },
          ],
        },
        {
          id: "p1-4-s3",
          badge: "VT-X & AMD-V",
          title: "La révolution silicium : modes orthogonaux VMX Root et Non-Root",
          description:
            "En 2005–2006, Intel (**VT-x**, extensions VMX) et AMD (**AMD-V**, extensions SVM) corrigent définitivement l'architecture x86 dans le silicium. Plutôt que de tordre les anneaux 0 à 3, le processeur introduit une **dimension orthogonale** de mode d'exécution : **VMX Root Operation** pour l'hyperviseur, et **VMX Non-Root Operation** pour les machines virtuelles (souvent surnommé informellement « Ring -1 » pour le VMM).",
          operations: [
            "Activation du mode VMX par l'hyperviseur via le bit CR4.VMXE et l'instruction VMXON",
            "Le noyau invité retrouve son vrai Ring 0 (CPL = 0) mais confiné en mode VMX Non-Root !",
            "Suppression totale des contournements Ring 1 : appels système SYSCALL/SYSRET invités 100 % natifs",
          ],
          tip: "Parce que le noyau invité tourne désormais réellement en `CPL = 0` (Non-Root), les appels système entre une application invitée (Ring 3 Non-Root) et son noyau invité (Ring 0 Non-Root) ne réveillent même plus l'hyperviseur !",
          active: [
            "cpu-silicon",
            "vmx-nonroot",
            "guest-ring0",
            "guest-ring3",
            "vmx-root",
            "vmm-ring0",
            "lbl-nonroot",
            "lbl-ring0-guest",
            "lbl-vmx-root",
          ],
          metrics: [
            { label: "Contexte VMM", value: "VMX Root · Ring 0", tone: "hypervisor" },
            { label: "Contexte Noyau VM", value: "VMX Non-Root · Ring 0", tone: "vm" },
            { label: "Syscall invité", value: "0 intervention VMM", tone: "ok" },
          ],
        },
        {
          id: "p1-4-s4",
          badge: "STRUCTURE VMCS",
          title: "La VMCS : contrat matériel de contrôle par processeur virtuel",
          description:
            "Pour chaque `vCPU`, l'hyperviseur alloue en mémoire physique une région alignée de 4 Ko appelée **VMCS** (*Virtual Machine Control Structure* chez Intel, **VMCB** chez AMD). Manipulée via les instructions `VMPTRLD`, `VMREAD` et `VMWRITE`, elle contient l'état complet des registres invités, l'état de restauration de l'hôte, ainsi que les masques binaires exacts décidant quels événements déclencheront une interception.",
          operations: [
            "Guest-State Area : sauvegarde matérielle automatique de RIP, RSP, RFLAGS, CR0, CR3, CR4, GDTR, IDTR",
            "Host-State Area : pointeurs registres et adresse exacte du gestionnaire VMM à restaurer en cas de sortie",
            "VM-Execution Control Fields : bitmaps configurant finement les instructions, exceptions et ports E/S à piéger",
          ],
          tip: "Le processeur lit et met à jour la VMCS directement en microcode matériel : le changement de monde entre VM et hyperviseur est atomique et infalsifiable par l'invité.",
          active: [
            "cpu-silicon",
            "vmx-root",
            "vmm-ring0",
            "vmcs-box",
            "lnk-vmcs",
            "lbl-vmcs-fields",
          ],
          packet: {
            from: "vmm-ring0",
            to: "vmcs-box",
            label: "VMWRITE bitmaps & états",
            tone: "encap",
            shape: "cube",
          },
          metrics: [
            { label: "Taille VMCS", value: "4 Ko par vCPU", tone: "ok" },
            { label: "Équivalent AMD", value: "VMCB (SVM)", tone: "ok" },
            { label: "Accès VMM", value: "VMREAD / VMWRITE", tone: "hypervisor" },
          ],
        },
        {
          id: "p1-4-s5",
          badge: "VM EXIT (TRAP)",
          title: "Interception matérielle automatique sur opération sensible",
          description:
            "Dès que le noyau invité en mode VMX Non-Root exécute une instruction marquée comme interceptée dans la VMCS — par exemple `CPUID`, `HLT`, `IN`/`OUT` sur un port E/S, un accès registre `MSR` sensible ou une interruption externe — le processeur suspend instantanément le `vCPU` et déclenche un **VM Exit** vers le gestionnaire de l'hyperviseur en mode VMX Root.",
          operations: [
            "Détection matérielle en Non-Root d'une condition d'interception (ex. instruction CPUID ou HLT)",
            "Sauvegarde atomique de tous les registres du vCPU dans la Guest-State Area de la VMCS",
            "Écriture du code précis de la cause dans VM-Exit Reason et saut matériel vers VMM Host-RIP",
          ],
          tip: "Un *VM Exit* complet suivi de son retour coûte typiquement entre **600 et 1 500 cycles d'horloge** (plus la pollution des caches) : toute l'optimisation d'un hyperviseur moderne vise à minimiser la fréquence des *VM Exits*.",
          active: [
            "cpu-silicon",
            "vmx-nonroot",
            "guest-ring0",
            "vmx-root",
            "vmcs-box",
            "vmm-ring0",
            "lnk-vmexit",
            "lnk-vmcs",
            "lbl-nonroot",
          ],
          packet: {
            from: "guest-r0-port",
            to: "vmm-ring0",
            label: "VM Exit : Exit Reason = CPUID",
            tone: "request",
            shape: "cube",
          },
          metrics: [
            { label: "Transition", value: "Non-Root → VMX Root", tone: "packet" },
            { label: "Coût latence", value: "~800 à 1 500 cycles", tone: "packet" },
            { label: "Diagnostic", value: "Champ Exit Reason", tone: "ok" },
          ],
        },
        {
          id: "p1-4-s6",
          badge: "VM ENTRY",
          title: "Émulation par le VMM et reprise d'exécution (VMRESUME)",
          description:
            "En mode VMX Root, l'hyperviseur lit le champ `Exit Reason` dans la VMCS, émule le comportement attendu (par exemple en plaçant dans `EAX/EBX/ECX/EDX` les capacités CPU virtuelles filtrées pour `CPUID`, puis en avançant `Guest RIP`), et exécute l'instruction **`VMRESUME`** (`VMLAUNCH` lors du tout premier lancement). Le processeur recharge atomiquement le contexte invité et poursuit l'exécution à vitesse native.",
          operations: [
            "Lecture de VMREAD(EXIT_REASON) par l'Exit Handler du VMM et simulation logicielle de l'opération",
            "Avancement du compteur ordinal invité (Guest RIP += longueur de l'instruction émulée)",
            "Exécution de VMRESUME → restauration matérielle Guest-State et retour immédiat en VMX Non-Root",
          ],
          tip: "Sous Linux, la commande `perf kvm stat live` permet d'observer en temps réel le nombre exact de `VM-Exits` par seconde et leur ventilation par cause (`HLT`, `EPT_MISCONFIG`, `MSR_WRITE`, `IO_INSTRUCTION`).",
          active: [
            "cpu-silicon",
            "vmx-nonroot",
            "guest-ring0",
            "guest-ring3",
            "vmx-root",
            "vmcs-box",
            "vmm-ring0",
            "lnk-vmexit",
            "lnk-vmentry",
            "lnk-vmcs",
          ],
          packet: {
            from: "vmm-ring0",
            to: "guest-r0-port",
            label: "VMRESUME → Reprise vCPU",
            tone: "response",
            shape: "dot",
          },
          metrics: [
            { label: "1er lancement", value: "Instr. VMLAUNCH", tone: "hypervisor" },
            { label: "Reprises suiv.", value: "Instr. VMRESUME", tone: "ok" },
            { label: "Code pur calcul", value: "99,8 % vitesse native", tone: "ok" },
          ],
        },
      ],
    },

    // =========================================================================
    // LEÇON 1.5 — VIRTUALISATION DE LA MÉMOIRE
    // =========================================================================
    {
      slug: "virtualisation-memoire",
      number: "1.5",
      title: "Virtualisation de la mémoire : GVA, GPA, HPA, EPT/NPT et Ballooning",
      subtitle:
        "Comment offrir à chaque machine virtuelle une mémoire physique contiguë commençant à zéro tout en partageant dynamiquement les barrettes DRAM de l'hôte.",
      durationMinutes: 15,
      level: "Avancé",
      sceneKey: "p1-5",
      stepDurationMs: 6000,
      objectives: [
        "Distinguer avec précision les trois espaces d'adressage : GVA, GPA et HPA.",
        "Comparer les Shadow Page Tables logicielles historiques et la traduction matérielle imbriquée EPT (Intel) / NPT (AMD).",
        "Analyser le coût mémoire d'un Page Walk 2D (jusqu'à 24 lectures), le rôle des identifiants TLB VPID et le mécanisme de Memory Ballooning.",
      ],
      steps: [
        {
          id: "p1-5-s1",
          badge: "TRIPLE ADRESSAGE",
          title: "Trois espaces d'adresses distincts : GVA, GPA et HPA",
          description:
            "Dans un système classique, la MMU traduit une adresse virtuelle en adresse physique. Avec la virtualisation, chaque OS invité exige de voir sa propre RAM « physique » démarrer à `0x0000_0000`, alors qu'un seul serveur n'a qu'une vraie mémoire physique ! Il apparaît donc trois niveaux : **GVA** (*Guest Virtual Address*, vue par l'application invitée), **GPA** (*Guest Physical Address*, crue réelle par le noyau invité) et **HPA** (*Host Physical Address*, véritable adresse sur les barrettes DRAM de l'hôte).",
          operations: [
            "GVA (ex. 0x7ffd_4000) : manipulée par les pointeurs d'un processus utilisateur dans la VM",
            "GPA (ex. 0x0004_2000) : espace « physique » illusoire géré par le noyau invité",
            "HPA (ex. 0x3a91_2000) : cadre de page réel de 4 Ko (ou HugePage 2 Mo) alloué par l'hyperviseur",
          ],
          tip: "Le noyau invité ne connaît jamais les adresses HPA réelles : cette opacité permet au VMM de fragmenter, compresser ou migrer les pages physiques hôtes en toute transparence.",
          active: [
            "mmu-hw",
            "guest-pt",
            "gva-cube",
            "gpa-cube",
            "host-ram",
            "hpa-cube",
            "lbl-gva-space",
          ],
          metrics: [
            { label: "Niveau 1", value: "GVA (Processus VM)", tone: "container" },
            { label: "Niveau 2", value: "GPA (Noyau invité)", tone: "vm" },
            { label: "Niveau 3", value: "HPA (DRAM réelle)", tone: "ok" },
          ],
        },
        {
          id: "p1-5-s2",
          badge: "TABLES INVITÉES",
          title: "Première étape : le noyau invité gère la traduction GVA → GPA",
          description:
            "À l'intérieur de la machine virtuelle, le noyau invité construit et maintient normalement ses propres tables de pages hiérarchiques à 4 niveaux (`PML4 → PDPT → PD → PT` sur x86-64) pointées par son registre `CR3` invité. À chaque changement de processus dans la VM, le noyau invité met à jour `CR3` pour définir comment chaque **GVA** correspond à une **GPA**.",
          operations: [
            "Découpage d'une GVA 48 bits en 4 index de 9 bits (512 entrées/table) + 12 bits d'offset (4 Ko)",
            "Mise à jour autonome des tables de pages invitées lors d'un appel mmap(), malloc() ou fork()",
            "Cependant, une GPA ne peut pas être envoyée telle quelle sur le bus mémoire physique !",
          ],
          tip: "Si la MMU matérielle utilisait directement la GPA `0x0004_2000` sur le bus DRAM, toutes les VM écraseraient mutuellement les premiers mégaoctets du serveur hôte !",
          active: [
            "mmu-hw",
            "guest-pt",
            "gva-cube",
            "gpa-cube",
            "lnk-gva-gpa",
            "lbl-gva-space",
          ],
          packet: {
            from: "gva-cube",
            to: "gpa-cube",
            label: "Tables CR3 invité : GVA → GPA",
            tone: "encap",
            shape: "dot",
          },
          metrics: [
            { label: "Registre invité", value: "Guest CR3", tone: "vm" },
            { label: "Hiérarchie x86-64", value: "4 niveaux (48 bits)", tone: "network" },
            { label: "Granularité base", value: "Page 4 Ko (2¹²)", tone: "hardware" },
          ],
        },
        {
          id: "p1-5-s3",
          badge: "SHADOW PAGE TABLES",
          title: "L'approche logicielle historique : tables fantômes et pièges coûteux",
          description:
            "Avant l'assistance matérielle MMU, l'hyperviseur maintenait en secret des **Shadow Page Tables** traduisant directement `GVA → HPA`, seules chargées dans le vrai `CR3` matériel. Pour garder ces tables fantômes synchronisées avec les tables de l'invité, le VMM devait protéger en écriture toutes les pages de tables invitées et intercepter chaque écriture dans `CR3` ou défaut de page (`#PF`) via de très nombreux **VM Exits** !",
          operations: [
            "Marquage en lecture seule des tables invitées → chaque modification déclenche un VM Exit #PF",
            "Synchronisation logicielle complexe de GVA → HPA par l'hyperviseur avant reprise",
            "Surcoût massif sur les charges créant beaucoup de processus (compilations, serveurs CGI, fork())",
          ],
          tip: "Les *Shadow Page Tables* offraient d'excellentes performances une fois remplies en cache, mais s'effondraient dès que l'invité modifiait intensivement sa cartographie mémoire.",
          active: [
            "mmu-hw",
            "guest-pt",
            "gva-cube",
            "ept-table",
            "gpa-cube",
            "host-ram",
            "hpa-cube",
            "lbl-shadow-pt",
          ],
          packet: {
            from: "gva-cube",
            to: "ept-table",
            label: "VM Exit sur écriture PTE / CR3",
            tone: "request",
            shape: "cube",
          },
          metrics: [
            { label: "Mécanisme 1re gén.", value: "Shadow Page Tables", tone: "packet" },
            { label: "Synchronisation", value: "Par VM Exits (#PF)", tone: "packet" },
            { label: "Empreinte RAM VMM", value: "Élevée par processus", tone: "packet" },
          ],
        },
        {
          id: "p1-5-s4",
          badge: "EPT & NPT (SLAT)",
          title: "Tables imbriquées matérielles : Intel EPT et AMD NPT",
          description:
            "Dès 2008, les processeurs intègrent le **SLAT** (*Second Level Address Translation*) : **EPT** (*Extended Page Tables*, pointées par `EPTP` dans la VMCS) chez Intel et **NPT / RVI** (*Nested Page Tables*) chez AMD. Le matériel connaît désormais simultanément **les deux arbres de tables** : l'invité modifie librement son `CR3` sans aucun *VM Exit*, et le *Page Walker* matériel traduit lui-même `GPA → HPA` via l'arbre EPT géré par l'hyperviseur.",
          operations: [
            "Chargement simultané en silicium de Guest CR3 (contrôlé par la VM) et d'EPTP (contrôlé par le VMM)",
            "Zéro VM Exit lors des context switches (MOV CR3) ou des défauts de pages internes à la VM",
            "VM Exit EPT Violation déclenché uniquement si la VM accède à une GPA non encore allouée par l'hôte",
          ],
          tip: "Grâce à EPT/NPT, l'allocation mémoire d'une VM devient paresseuse (*demand paging*) : une VM configurée avec 64 Go de RAM ne consomme réellement en HPA que les pages qu'elle a effectivement touchées.",
          active: [
            "mmu-hw",
            "guest-pt",
            "gva-cube",
            "ept-table",
            "gpa-cube",
            "host-ram",
            "hpa-cube",
            "lnk-gva-gpa",
            "lnk-gpa-hpa",
            "lbl-ept-walk",
          ],
          packet: {
            from: "gpa-cube",
            to: "hpa-cube",
            label: "EPT matériel : GPA → HPA",
            tone: "encap",
            shape: "dot",
          },
          metrics: [
            { label: "Pointeur VMM", value: "EPTP (dans VMCS)", tone: "hypervisor" },
            { label: "MOV CR3 invité", value: "0 VM Exit", tone: "ok" },
            { label: "Équivalent AMD", value: "NPT / RVI", tone: "ok" },
          ],
        },
        {
          id: "p1-5-s5",
          badge: "WALK 2D & VPID",
          title: "Le coût des 24 accès mémoire sur TLB Miss et le sauvetage par VPID",
          description:
            "Revers mathématique d'EPT : lors d'un défaut de cache **TLB** (*Translation Lookaside Buffer*), pour lire chacun des 4 niveaux de la table invitée (`CR3` et entrées PTE étant des GPA !), la MMU doit parcourir les 4 niveaux EPT ! Sur `m = 4` niveaux invités et `n = 4` niveaux hôtes, un *2D Page Walk* complet exige au pire `m × n + m + n = 4 × 4 + 4 + 4 = 24` accès mémoire ! Les processeurs ajoutent donc les étiquettes **VPID** (*Virtual Processor ID* / ASID chez AMD) dans le TLB et utilisent des **HugePages (2 Mo / 1 Go)**.",
          operations: [
            "Pire cas TLB miss 4 Ko (4×4) : 4 tables invitées × (4 niveaux EPT + 1 lecture) + 4 niveaux EPT finaux = 24 lectures",
            "Ajout d'un tag matériel VPID (16 bits) à chaque entrée TLB : GVA → HPA mis en cache d'un seul tenant",
            "Conservation du TLB chaud lors des transitions VM Exit / VM Entry sans vidage global (flush)",
          ],
          tip: "Activer les *Transparent Huge Pages* (2 Mo) ou des HugePages explicites de 1 Go sur l'hôte réduit la hauteur de l'arbre EPT de 4 à 2 niveaux, abaissant spectaculairement la latence des grosses bases de données en VM.",
          active: [
            "mmu-hw",
            "gva-cube",
            "ept-table",
            "hpa-cube",
            "lnk-tlb-bypass",
            "lbl-vpid-tag",
            "lbl-24-mem",
          ],
          packet: {
            from: "tlb-fast-in",
            to: "tlb-fast-out",
            label: "TLB Hit (VPID #4) : GVA → HPA direct",
            tone: "response",
            shape: "dot",
          },
          metrics: [
            { label: "TLB Miss (4×4)", value: "Jusqu'à 24 accès", tone: "packet" },
            { label: "TLB Hit (VPID)", value: "1 cycle · direct", tone: "ok" },
            { label: "Optimisation clé", value: "HugePages 2 Mo / 1 Go", tone: "ok" },
          ],
        },
        {
          id: "p1-5-s6",
          badge: "BALLOONING",
          title: "Sur-allocation mémoire (Overcommit) et pilote virtio-balloon",
          description:
            "Lorsque l'hôte manque de RAM physique HPA, comment récupérer proprement de la mémoire auprès d'une VM peu chargée ? Si le VMM swappe aveuglément une page HPA sur disque, il risque d'évincer une page noyau critique de l'invité (*double paging*). Le **Memory Ballooning** résout ce problème élégamment : un pilote coopératif (`virtio-balloon`) à l'intérieur de la VM « gonfle » sur ordre du VMM en réclamant de la mémoire à son propre OS invité, qui choisit intelligemment ses pages de cache inutiles, puis le pilote rend ces cadres **HPA** libres à l'hyperviseur !",
          operations: [
            "Pression RAM sur l'hôte → l'hyperviseur demande au pilote virtio-balloon de gonfler de 4 Go",
            "Allocation interne dans la VM → le noyau invité recycle d'abord son propre page cache inactif",
            "Transmission de la liste des GPA « épinglées » au VMM, qui désalloue aussitôt les HPA correspondantes",
          ],
          tip: "Complémentaire au *ballooning*, Linux propose aussi **KSM** (*Kernel Same-page Merging*) qui fusionne en lecture seule (*Copy-on-Write*) les pages HPA strictement identiques entre plusieurs VM — tout en étant souvent désactivé en Cloud public par prudence contre les canaux auxiliaires temporels.",
          active: [
            "mmu-hw",
            "ept-table",
            "gpa-cube",
            "host-ram",
            "hpa-cube",
            "vmm-balloon",
            "balloon-cube",
            "lnk-reclaim",
            "lbl-balloon-op",
          ],
          packet: {
            from: "balloon-cube",
            to: "hpa-cube",
            label: "Restitution cadres HPA libres",
            tone: "request",
            shape: "cube",
          },
          metrics: [
            { label: "Mécanisme", value: "virtio-balloon", tone: "packet" },
            { label: "Choix d'éviction", value: "Par l'OS invité", tone: "ok" },
            { label: "Déduplication", value: "KSM (CoW 4 Ko)", tone: "hypervisor" },
          ],
        },
      ],
    },

    // =========================================================================
    // LEÇON 1.6 — VIRTUALISATION DES E/S
    // =========================================================================
    {
      slug: "virtualisation-es",
      number: "1.6",
      title: "Virtualisation des E/S : Émulation, Paravirtualisation virtio et SR-IOV",
      subtitle:
        "Pourquoi l'accès réseau et disque peut devenir le goulot d'étranglement majeur d'une VM, et comment virtio puis SR-IOV + IOMMU restaurent les débits matériels de 25 à 100 Gb/s.",
      durationMinutes: 14,
      level: "Avancé",
      sceneKey: "p1-6",
      stepDurationMs: 5800,
      objectives: [
        "Comprendre le coût en VM Exits de l'émulation complète d'un périphérique matériel (ex. carte Intel e1000 sous QEMU).",
        "Expliquer l'architecture paravirtualisée virtio (pilote front-end, virtqueues en mémoire partagée et back-end noyau vhost).",
        "Détacher un périphérique haute performance avec SR-IOV (PF / VF) tout en garantissant l'isolation DMA grâce à l'IOMMU (Intel VT-d / AMD-Vi).",
      ],
      steps: [
        {
          id: "p1-6-s1",
          badge: "PARTAGE PCIe",
          title: "Le défi : partager une carte physique unique entre dix machines virtuelles",
          description:
            "Contrairement au CPU (découpable dans le temps) et à la RAM (découpable en pages de 4 Ko), une carte réseau physique PCIe 25 GbE ou un SSD NVMe possède des registres matériels d'état et des moteurs **DMA** (*Direct Memory Access*) conçus à l'origine pour dialoguer avec un seul système d'exploitation. Trois grandes architectures d'ingénierie permettent de virtualiser ces entrées/sorties.",
          operations: [
            "Réception de trames Ethernet à 25 Gb/s (~37 millions de paquets/s en trames minimales)",
            "Nécessité de multiplexer l'émission/réception vers plusieurs VM sans mêler leurs mémoires",
            "Arbitrage fondamental entre compatibilité universelle, portabilité Live Migration et latence pure",
          ],
          tip: "À 25 Gb/s avec des paquets de 64 octets, une nouvelle trame arrive toutes les **26,8 nanosecondes** (~80 cycles CPU à 3 GHz) : le moindre *VM Exit* superflu par paquet rend ce débit mathématiquement inatteignable.",
          active: ["nic-pcie", "lbl-sriov-pf"],
          metrics: [
            { label: "Support physique", value: "PCIe 4.0 · 25 GbE", tone: "hardware" },
            { label: "Budget / trame min", value: "~27 ns", tone: "packet" },
            { label: "Architectures E/S", value: "3 modèles clés", tone: "hypervisor" },
          ],
        },
        {
          id: "p1-6-s2",
          badge: "1 · ÉMULATION",
          title: "Émulation matérielle complète (Intel e1000 / RTL8139 par QEMU)",
          description:
            "Dans l'**émulation complète**, le processus utilisateur QEMU imite bit pour bit le comportement électrique et les registres d'une vieille carte matérielle célèbre (ex. Intel `82540EM e1000`). Avantage : même un vieil OS invité sans pilote spécifique fonctionne immédiatement. Inconvénient rédhibitoire : chaque lecture/écriture d'un registre **MMIO** par le pilote invité provoque un **VM Exit** vers KVM, suivi d'un réveil du processus QEMU en espace utilisateur !",
          operations: [
            "Écriture d'un registre MMIO par le pilote e1000 invité → faute EPT → VM Exit immédiat vers KVM",
            "Aller-retour noyau → espace utilisateur QEMU pour décoder l'accès registre et forger l'interruption",
            "Saturation rapide d'un cœur CPU entier pour plafonner autour de 0,8 à 1,5 Gb/s de débit réel",
          ],
          tip: "N'utilisez l'émulation `e1000` ou `IDE/SATA` que lors de l'installation initiale d'un OS exotique dépourvu de pilotes modernes, jamais pour un service réseau ou disque intensif.",
          active: [
            "nic-pcie",
            "emu-qemu",
            "emu-vm",
            "lnk-emu-up",
            "lnk-emu-dn",
            "lbl-emu-mmio",
          ],
          packet: {
            from: "emu-vm",
            to: "emu-qemu",
            label: "VM Exit MMIO + switch QEMU",
            tone: "request",
            shape: "cube",
          },
          metrics: [
            { label: "Modification OS", value: "Aucune (pilote natif)", tone: "ok" },
            { label: "VM Exits / paquet", value: "Très élevés (MMIO)", tone: "packet" },
            { label: "Débit typique", value: "~1 Gb/s max", tone: "packet" },
          ],
        },
        {
          id: "p1-6-s3",
          badge: "2 · VIRTIO",
          title: "Paravirtualisation OASIS virtio : coopérer via des anneaux partagés",
          description:
            "Pourquoi faire semblant d'être une carte physique des années 2000 avec de faux registres PCI lents ? Avec la **paravirtualisation `virtio`** (standard OASIS intégré nativement à Linux et disponible sous Windows), le pilote invité (*front-end* `virtio-net` ou `virtio-blk`) **sait qu'il est virtualisé**. Il dépose directement des lots de descripteurs de paquets dans des files circulaires sans verrou en mémoire RAM partagée avec l'hôte : les **virtqueues** (`vring`).",
          operations: [
            "Enchaînement de lots de trames (batching) dans l'anneau partagé Available Ring / Used Ring",
            "Suppression des faux registres matériels : une seule notification groupée (`ioeventfd`) pour N paquets",
            "Désactivation temporaire des interruptions redondantes (mode polling NAPI) sous forte charge",
          ],
          tip: "Le standard `virtio 1.1` (*Packed Virtqueues*) aligne les descripteurs de file pour tenir dans une seule ligne de cache CPU L1 (64 octets), maximisant la bande passante mémoire entre invité et hôte.",
          active: [
            "nic-pcie",
            "virtio-ring",
            "virtio-vm",
            "lnk-virtio-up",
            "lbl-virtio-vring",
          ],
          packet: {
            from: "virtio-vm",
            to: "virtio-ring",
            label: "Lot descripteurs vring",
            tone: "encap",
            shape: "dot",
          },
          metrics: [
            { label: "Standard ouvert", value: "OASIS virtio", tone: "hypervisor" },
            { label: "Structure clé", value: "Virtqueues (RAM)", tone: "vm" },
            { label: "Notifications", value: "Amorties par lot", tone: "ok" },
          ],
        },
        {
          id: "p1-6-s4",
          badge: "VHOST NOYAU",
          title: "Court-circuiter QEMU sur le chemin de données avec vhost-net",
          description:
            "Pour aller encore plus vite avec `virtio`, l'architecture **vhost** (`vhost-net`, `vhost-scsi`, ou `vhost-user` avec DPDK) déplace le traitement du côté hôte (*back-end*) directement dans un **thread du noyau Linux hôte** ! QEMU ne sert plus qu'au démarrage pour négocier la configuration PCI : en régime établi, les paquets transitent directement entre les *virtqueues* de la VM et la pile réseau du noyau hôte via `ioeventfd` et `irqfd`.",
          operations: [
            "Signal ioeventfd intercepté dans KVM → réveil direct du thread noyau vhost-net sans passer par QEMU",
            "Lecture directe des tampons mémoire GPA de la VM par le noyau hôte vers la carte physique",
            "Conservation intégrale de la compatibilité avec les snapshots et la Live Migration !",
          ],
          tip: "Le couple `virtio-net + vhost-net` (multi-queue) est le standard par défaut de la quasi-totalité des instances Cloud généralistes : il atteint 10 à 25 Gb/s tout en restant 100 % migrable à chaud.",
          active: [
            "nic-pcie",
            "virtio-ring",
            "virtio-vm",
            "lnk-virtio-up",
            "lnk-virtio-dn",
            "lbl-virtio-vring",
          ],
          packet: {
            from: "virtio-ring",
            to: "nic-p2",
            label: "vhost-net → NIC (zéro QEMU)",
            tone: "encap",
            shape: "dot",
          },
          metrics: [
            { label: "Plan de contrôle", value: "QEMU (init seule)", tone: "hypervisor" },
            { label: "Plan de données", value: "Thread noyau vhost", tone: "ok" },
            { label: "Débit multi-file", value: "10 à 25+ Gb/s", tone: "ok" },
          ],
        },
        {
          id: "p1-6-s5",
          badge: "3 · SR-IOV",
          title: "Passthrough PCIe et découpage matériel SR-IOV (PF et VF)",
          description:
            "Pour la finance haute fréquence, la 5G télécom ou l'entraînement IA distribué (GPU/RDMA), même la copie logicielle de `vhost` est de trop. La norme PCIe **SR-IOV** (*Single Root I/O Virtualization*) permet à **une seule carte physique** de se subdiviser matériellement sur le bus PCIe en une **Physical Function (`PF`)** administrée par l'hôte, et jusqu'à 64 ou 256 **Virtual Functions (`VF`)** indépendantes assignées directement aux VM (via `VFIO`) !",
          operations: [
            "La carte réseau expose un commutateur matériel interne (embedded L2 switch) répartissant le trafic par VF",
            "Attachement direct d'une VF PCIe dédiée dans l'espace d'adressage de `VM · SR-IOV`",
            "Émission/réception par DMA matériel direct entre la carte 25/100 GbE et la RAM de la VM sans intervention VMM",
          ],
          tip: "Le compromis majeur de SR-IOV est opérationnel : comme la VM pilote directement des registres matériels physiques de la carte, effectuer une *Live Migration* devient beaucoup plus complexe (nécessitant un basculement actif-passif `virtio_failover`).",
          active: [
            "nic-pcie",
            "sriov-iommu",
            "sriov-vm",
            "lnk-sriov-dma",
            "lbl-sriov-vf",
            "lbl-sriov-pf",
          ],
          packet: {
            from: "sriov-vm",
            to: "nic-p3",
            label: "DMA direct PCIe via VF 0",
            tone: "response",
            shape: "dot",
          },
          metrics: [
            { label: "Découpage PCIe", value: "1 PF + N VF", tone: "ok" },
            { label: "Surcoût VMM", value: "~0 % (Bypass CPU)", tone: "ok" },
            { label: "Performance", value: "Débit filaire 25–100G", tone: "ok" },
          ],
        },
        {
          id: "p1-6-s6",
          badge: "IOMMU · VT-D",
          title: "Sécuriser et traduire le DMA matériel avec l'IOMMU (VT-d / AMD-Vi)",
          description:
            "Un danger critique guette le *passthrough* PCIe : le pilote dans la VM programme la carte réseau avec des adresses **GPA**, et si la VM est compromise, elle pourrait ordonner au moteur DMA de la carte d'écrire à n'importe quelle adresse **HPA** du serveur hôte (*attaque DMA*) ! L'**IOMMU** matérielle (**Intel VT-d** / **AMD-Vi**) se place entre le bus PCIe et la RAM pour jouer exactement le rôle d'un EPT pour les périphériques : elle traduit les GPA en HPA à la volée et bloque toute transaction DMA hors des pages autorisées de cette VM.",
          operations: [
            "Inspection matérielle du Requester ID PCIe (Bus:Device.Function) de chaque transaction DMA",
            "Traduction à la volée de l'adresse IOVA/GPA vers HPA via les tables d'isolation de l'IOMMU",
            "Remappage sécurisé des interruptions matérielles MSI-X (Interrupt Remapping) directement vers le bon vCPU",
          ],
          tip: "Ne confondez jamais **VT-x** (virtualisation des instructions du CPU) et **VT-d** (IOMMU isolant et traduisant les accès mémoire DMA des périphériques PCIe) : l'assignation directe de GPU ou de VF SR-IOV exige impérativement VT-d !",
          active: [
            "nic-pcie",
            "emu-qemu",
            "emu-vm",
            "virtio-ring",
            "virtio-vm",
            "sriov-iommu",
            "sriov-vm",
            "lnk-sriov-dma",
            "lbl-iommu-vtd",
            "lbl-sriov-vf",
          ],
          packet: {
            from: "nic-p3",
            to: "sriov-vm",
            label: "DMA vérifié & traduit (VT-d)",
            tone: "response",
            shape: "cube",
          },
          metrics: [
            { label: "Protection DMA", value: "Intel VT-d / AMD-Vi", tone: "ok" },
            { label: "Interface Linux", value: "Sous-système VFIO", tone: "hypervisor" },
            { label: "Interruptions", value: "Posted Interrupts", tone: "ok" },
          ],
        },
      ],
    },

    // =========================================================================
    // LEÇON 1.7 — CONTENEURS VS MACHINES VIRTUELLES
    // =========================================================================
    {
      slug: "conteneurs-vs-vm",
      number: "1.7",
      title: "Conteneurs vs Machines Virtuelles : virtualisation d'OS contre hyperviseur",
      subtitle:
        "Démystifier les conteneurs (Docker, containerd, Kubernetes) : comment namespaces, cgroups v2 et OverlayFS isolent des processus en quelques millisecondes sur un noyau Linux partagé.",
      durationMinutes: 14,
      level: "Intermédiaire",
      sceneKey: "p1-7",
      stepDurationMs: 5800,
      objectives: [
        "Comparer rigoureusement la pile d'une Machine Virtuelle (matériel virtualisé + noyau invité dédié) et celle d'un Conteneur (processus isolé sur noyau hôte partagé).",
        "Distinguer le rôle exact des trois briques fondamentales du noyau Linux : namespaces (visibilité), cgroups v2 (quotas) et OverlayFS (système de fichiers en couches).",
        "Évaluer le compromis ingénieur entre densité/vitesse d'amorçage et isolation sécuritaire (et comprendre les microVM type Kata / Firecracker).",
      ],
      steps: [
        {
          id: "p1-7-s1",
          badge: "PILE VM",
          title: "Ce que paie chaque Machine Virtuelle : un noyau et un amorçage complets",
          description:
            "Sur la pile de gauche, chaque machine virtuelle (`VM 1`, `VM 2`) doit simuler une carte mère entière, initialiser un firmware virtuel, décompresser son propre noyau Linux ou Windows (`vm-a-kern`, `vm-b-kern`), lancer `systemd`, des démons internes (`journald`, `sshd`, `cron`) et maintenir son propre cache de pages en RAM. C'est le prix de l'indépendance matérielle totale.",
          operations: [
            "Duplication d'un noyau complet et de centaines de mégaoctets de mémoire résidente par instance",
            "Séquence de boot complète (firmware → bootloader → initramfs → noyau → services) en plusieurs secondes",
            "Excellente frontière de sécurité assurée en silicium par les extensions VT-x et les tables EPT",
          ],
          tip: "Pour déployer une simple fonction API en Go de 15 Mo qui ne vit que 30 secondes lors d'un pic de trafic, démarrer un système d'exploitation entier de 2 Go constitue une surcharge disproportionnée.",
          active: [
            "vm-stack-hw",
            "vm-stack-hv",
            "vm-a-kern",
            "vm-a-app",
            "vm-b-kern",
            "vm-b-app",
            "lnk-vm-boot",
            "lbl-vm-dup",
            "lbl-vm-iso",
          ],
          metrics: [
            { label: "Noyaux en RAM", value: "1 par VM (+ Hôte)", tone: "vm" },
            { label: "Temps de boot", value: "2 à 15 secondes", tone: "packet" },
            { label: "Surcoût RAM fixe", value: "256 Mo à 1+ Go / VM", tone: "packet" },
          ],
        },
        {
          id: "p1-7-s2",
          badge: "ZÉRO HYPERVISEUR",
          title: "Un conteneur n'est pas une mini-VM : c'est un processus Linux ordinaire",
          description:
            "En informatique système rigoureuse, l'objet « conteneur » n'existe même pas en tant que structure unique dans le code source du noyau Linux ! Sur la pile de droite, `CT 1 (nginx)`, `CT 2 (api-go)` et `CT 3 (redis)` sont de **simples processus enfants créés par l'appel système `clone()`** sur le **noyau Linux hôte unique** (`ct-host-kernel`). Leurs appels système (`read`, `epoll_wait`, `sendto`) frappent directement le noyau hôte sans aucune couche d'émulation ni hyperviseur.",
          operations: [
            "Absence totale de firmware virtuel, de noyau invité ou de démon d'initialisation lourd",
            "Création instantanée du processus applicatif via clone() par un runtime bas niveau (runc / crun)",
            "Exécution des appels système et accès mémoire à 100 % de la vitesse native du serveur nu",
          ],
          tip: "Depuis l'hôte lui-même, un administrateur lançant `ps aux` voit directement le binaire `nginx` ou `redis-server` du conteneur avec son véritable PID hôte (par exemple `PID 48219`) !",
          active: [
            "ct-stack-hw",
            "ct-host-kernel",
            "ct-1",
            "ct-2",
            "ct-3",
            "lnk-ct-syscall",
            "lbl-ct-kern",
          ],
          packet: {
            from: "ct-2",
            to: "kern-sys-port",
            label: "Syscall natif direct read()",
            tone: "response",
            shape: "dot",
          },
          metrics: [
            { label: "Noyaux en RAM", value: "1 seul partagé", tone: "ok" },
            { label: "Démarrage", value: "20 à 80 ms", tone: "ok" },
            { label: "Surcoût CPU/RAM", value: "~0 % (processus nu)", tone: "ok" },
          ],
        },
        {
          id: "p1-7-s3",
          badge: "NAMESPACES LINUX",
          title: "Cloisonner la visibilité : que a le droit de voir le processus ?",
          description:
            "Pour que le processus `CT 1` ait l'illusion d'être seul sur sa propre machine, le noyau Linux lui attache un jeu dédié de **namespaces** (activés par les drapeaux `CLONE_NEW*` de `clone()` ou `unshare()`). Chaque namespace filtre une table globale du noyau pour n'en présenter qu'une vue privée au conteneur :",
          operations: [
            "pid : CT 1 se voit comme PID 1 et ignore l'existence des processus de CT 2, CT 3 et de l'hôte",
            "net : pile réseau privée (interfaces virtuelles veth, table de routage, règles iptables/nftables, ports 80/443 dédiés)",
            "mnt, uts, ipc & user : racine de fichiers propre (pivot_root), nom d'hôte dédié et mappage UID 0 conteneur → UID non-root hôte",
          ],
          tip: "Retenez cette distinction capitale d'examen : **les namespaces isolent la visibilité** (ce que le processus voit), mais ne limitent aucunement sa consommation matérielle !",
          active: [
            "ct-stack-hw",
            "ct-host-kernel",
            "ct-1",
            "ct-2",
            "ct-3",
            "lbl-ct-ns",
          ],
          metrics: [
            { label: "Brique visibilité", value: "Linux Namespaces", tone: "container" },
            { label: "Types majeurs", value: "pid, net, mnt, user...", tone: "container" },
            { label: "Appels système", value: "clone() / unshare()", tone: "ok" },
          ],
        },
        {
          id: "p1-7-s4",
          badge: "CGROUPS V2",
          title: "Borner la consommation : quotas CPU, RAM et I/O avec cgroups v2",
          description:
            "Empêcher `CT 2` de voir `CT 1` ne suffit pas s'il peut engloutir 100 % de la RAM ou des cœurs CPU du serveur ! Le noyau Linux associe donc chaque conteneur à une hiérarchie unifiée de **Control Groups (`cgroups v2`)** montée dans `/sys/fs/cgroup`. Les contrôleurs du noyau comptabilisent en temps réel et plafonnent strictement les ressources consommées par le groupe de processus.",
          operations: [
            "memory.max : plafond dur de RAM (ex. 512 Mio) ; en cas de dépassement, seul le cgroup fautif subit l'OOM Killer",
            "cpu.max : quota de bande passante processeur (ex. 50000 100000 = 0,5 cœur maximum par période de 100 ms)",
            "pids.max & io.max : protection contre les fork bombs et limitation des IOPS/Mo/s disque par conteneur",
          ],
          tip: "Formule mnémotechnique infaillible : **Namespaces = ce que tu peux voir ; cgroups = combien tu peux consommer**.",
          active: [
            "ct-stack-hw",
            "ct-host-kernel",
            "ct-overlayfs",
            "ct-1",
            "ct-2",
            "ct-3",
            "lbl-ct-cg",
          ],
          metrics: [
            { label: "Brique quotas", value: "cgroups v2 unifiés", tone: "container" },
            { label: "Plafond RAM", value: "memory.max (OOM local)", tone: "ok" },
            { label: "Plafond CPU", value: "cpu.max (CFS bandwidth)", tone: "ok" },
          ],
        },
        {
          id: "p1-7-s5",
          badge: "OVERLAYFS (CoW)",
          title: "Mutualiser les images disque en couches immuables avec OverlayFS",
          description:
            "Pourquoi lancer 50 conteneurs `Alpine + Node.js` ne copie-t-il pas 50 fois l'image sur le SSD ? Le système de fichiers d'union **OverlayFS** assemble les couches d'images OCI en lecture seule (`lowerdir`, partagées non seulement sur disque mais aussi dans le **page cache RAM** du noyau hôte !) et ajoute au sommet de chaque conteneur une fine couche inscriptible éphémère (`upperdir`) fonctionnant en **copie à l'écriture** (*Copy-on-Write*).",
          operations: [
            "lowerdir (immuable, adressé par hash SHA-256) : partagé instantanément entre des dizaines de conteneurs",
            "upperdir (privé par conteneur) : seule une modification de fichier déclenche une copie locale (copy-up)",
            "merged : point de montage unifié devenu la nouvelle racine / du conteneur via pivot_root()",
          ],
          tip: "Puisque les bibliothèques d'un `lowerdir` commun possèdent le même inode sur l'hôte, le noyau Linux ne charge `libc.so` **qu'une seule fois en RAM physique** pour 100 conteneurs partageant la même image de base !",
          active: [
            "ct-stack-hw",
            "ct-host-kernel",
            "ct-overlayfs",
            "ct-1",
            "ct-2",
            "ct-3",
            "lbl-ct-cg",
          ],
          packet: {
            from: "ct-overlayfs",
            to: "ct-1",
            label: "Union lowerdir + CoW upperdir",
            tone: "control",
            shape: "cube",
          },
          metrics: [
            { label: "Système fichiers", value: "OverlayFS (Union)", tone: "container" },
            { label: "Couches base", value: "Immuables & dédupliquées", tone: "ok" },
            { label: "Standard image", value: "OCI Image Spec", tone: "ok" },
          ],
        },
        {
          id: "p1-7-s6",
          badge: "ARBITRAGE CLOUD",
          title: "Surface d'attaque noyau et convergence moderne (VM + Conteneurs)",
          description:
            "Le partage du noyau hôte est à la fois la force et le talon d'Achille des conteneurs : une vulnérabilité critique dans l'un des ~350 appels système Linux (même filtrés par `seccomp-bpf`, `Capabilities` et `AppArmor/SELinux`) ou un *kernel panic* compromet tout l'hôte — et un noyau Linux hôte ne peut pas exécuter un binaire noyau Windows natif. En production Cloud moderne, **on combine donc les deux** : chaque client reçoit ses propres **VM isolées par VT-x/EPT**, à l'intérieur desquelles Kubernetes orchestre des **conteneurs** ultra-agiles (ou utilise des **microVM** légères comme AWS Firecracker et Kata Containers) !",
          operations: [
            "Durcissement conteneur : abandon des capabilities root (CAP_DROP), profil seccomp-bpf et User Namespaces",
            "Multi-locataires non fiables (Cloud public IaaS / Serverless) : isolation matérielle VM ou microVM Firecracker",
            "Microservices d'une même équipe : conteneurs OCI orchestrés à haute densité à l'intérieur de nœuds VM",
          ],
          tip: "Ne voyez jamais Conteneurs et VM comme deux ennemis exclusifs : dans 95 % des clouds publics, vos conteneurs Kubernetes tournent en réalité à l'intérieur de machines virtuelles KVM/Nitro !",
          active: [
            "vm-stack-hw",
            "vm-stack-hv",
            "vm-a-kern",
            "vm-a-app",
            "vm-b-kern",
            "vm-b-app",
            "ct-stack-hw",
            "ct-host-kernel",
            "ct-overlayfs",
            "ct-1",
            "ct-2",
            "ct-3",
            "lbl-vm-iso",
            "lbl-ct-ns",
            "lbl-ct-kern",
          ],
          metrics: [
            { label: "Isolation forte", value: "VM / microVM (VT-x)", tone: "hypervisor" },
            { label: "Agilité & densité", value: "Conteneur OCI (<100 ms)", tone: "container" },
            { label: "Standard Cloud", value: "Conteneurs dans des VM", tone: "ok" },
          ],
        },
      ],
    },
  ],
};
