import type { CoursePart } from "@/content/types";

export const part3ReseauVirtuel: CoursePart = {
  slug: "reseau-virtuel",
  number: "03",
  title: "Le réseau virtualisé",
  shortTitle: "Réseau virtuel",
  description:
    "Là où le modèle OSI rencontre la virtualisation : des anneaux mémoire virtio-net et bridges Linux aux tunnels VXLAN RFC 7348 et plugins CNI de Kubernetes.",
  tone: "container",
  lessons: [
    // =========================================================================
    // LEÇON 3.1 — CARTE RÉSEAU VIRTUELLE (vNIC)
    // =========================================================================
    {
      slug: "carte-reseau-virtuelle-vnic",
      number: "3.1",
      title: "Carte réseau virtuelle (vNIC)",
      subtitle:
        "De la pile TCP/IP de l'OS invité jusqu'au laser de la carte physique : anatomie complète de virtio-net, virtqueue et vhost-net.",
      durationMinutes: 14,
      level: "Intermédiaire",
      osiFocus: "Couches 1 → 4",
      sceneKey: "p3-1",
      stepDurationMs: 6200,
      objectives: [
        "Suivre un paquet émis par une VM de la couche 4 invitée jusqu'à la couche 1 physique",
        "Distinguer une carte émulée (e1000, VM-exits coûteux) d'une vNIC para-virtuelle (virtio-net)",
        "Comprendre le fonctionnement des anneaux descripteurs partagés virtqueue (RX / TX) en RAM",
        "Expliquer le rôle du thread noyau vhost-net et du périphérique tap0 pour éviter l'espace utilisateur QEMU",
      ],
      steps: [
        {
          id: "p3-1-s1",
          badge: "COUCHES 4 & 3 INVITÉES",
          title: "Construction du paquet dans la pile TCP/IP de la VM",
          description:
            "Tout commence dans l'espace mémoire de la machine virtuelle invitée. Lorsqu'un processus applicatif appelle l'appel système send() sur un socket connecté, le noyau Linux invité alloue une structure sk_buff (socket buffer) en mémoire vive virtuelle.\n\nLa couche Transport (L4) segmente le flux d'octets et préfixe un en-tête TCP de 20 octets (ports source/destination, numéro de séquence, fenêtre de réception). La couche Réseau (L3) consulte ensuite la table de routage invitée, détermine le prochain saut et ajoute l'en-tête IPv4 (20 octets, TTL=64, Protocol=6) avant de transmettre le sk_buff à la sous-couche générique des périphériques réseau (net_device).",
          tip: "Grâce aux mécanismes TSO (TCP Segmentation Offload) et CSUM offload négociés avec l'hôte, l'OS invité peut confier un « super-segment » TCP de 64 Kio sans calculer immédiatement la somme de contrôle logicielle.",
          operations: [
            "Allocation d'un sk_buff dans le noyau invité (espace d'adressage GPA)",
            "Encapsulation L4 TCP : Src Port 51840 → Dst Port 443 [PSH, ACK]",
            "Encapsulation L3 IPv4 : 10.0.20.15 → 198.51.100.42 (TTL=64, Proto=6)",
            "Consultation du cache voisin ARP invité pour résoudre la passerelle L2",
          ],
          active: ["host-hw", "host-kernel", "vm-guest", "lbl-host-hw"],
          headers: [
            {
              layer: 3,
              name: "IPv4 (Invité)",
              state: "added",
              fields: [
                "Ver/IHL: 4 / 20o",
                "TTL: 64",
                "Proto: 6 (TCP)",
                "Src: 10.0.20.15",
                "Dst: 198.51.100.42",
              ],
            },
            {
              layer: 4,
              name: "TCP",
              state: "added",
              fields: [
                "Src Port: 51840",
                "Dst Port: 443",
                "Seq: 140921",
                "Flags: [PSH, ACK]",
                "Win: 502",
              ],
            },
          ],
          metrics: [
            { label: "Contexte", value: "OS Invité (Ring 0 VM)" },
            { label: "Tampon noyau", value: "sk_buff (GPA)" },
          ],
        },
        {
          id: "p3-1-s2",
          badge: "COUCHE 2 · VIRTIO-NET",
          title: "Interface eth0 et pilote para-virtuel virtio-net",
          description:
            "Le paquet descend vers l'interface réseau eth0 de la VM. Contrairement à une émulation matérielle complète (comme une carte Intel e1000 où chaque écriture dans un registre MMIO déclenche un coûteux VM-exit vers QEMU), la VM utilise le pilote para-virtuel standardisé OASIS virtio-net : l'OS invité « sait » qu'il est virtualisé et coopère directement avec l'hyperviseur.\n\nLe pilote virtio-net encadre le paquet IPv4 d'un en-tête Ethernet II de 14 octets portant l'adresse MAC virtuelle attribuée par KVM/libvirt (préfixe OUI 52:54:00), puis préfixe une structure interne virtio_net_hdr de 12 octets décrivant les délestages matériels (offloads de checksum et segmentation) destinés à l'hôte.",
          operations: [
            "Ajout de l'en-tête Ethernet II (Dst MAC passerelle, Src MAC 52:54:00:4a:19:01, EtherType 0x0800)",
            "Préfixage de la métadonnée virtio_net_hdr (12 octets : flags NEEDS_CSUM, gso_type)",
            "Traduction de l'adresse physique invitée (GPA) du tampon pour le descripteur DMA virtuel",
          ],
          active: ["vm-guest", "lbl-vm-mac"],
          headers: [
            {
              layer: 0,
              name: "virtio_net_hdr",
              state: "added",
              fields: [
                "flags: NEEDS_CSUM",
                "gso_type: TCPV4",
                "hdr_len: 54o",
                "num_buffers: 1",
              ],
            },
            {
              layer: 2,
              name: "Ethernet II",
              state: "added",
              fields: [
                "Dst: dc:a6:32:8f:10:01",
                "Src: 52:54:00:4a:19:01",
                "EtherType: 0x0800 (IPv4)",
              ],
            },
            {
              layer: 3,
              name: "IPv4",
              state: "active",
              fields: ["Src: 10.0.20.15", "Dst: 198.51.100.42", "TTL: 64"],
            },
            {
              layer: 4,
              name: "TCP",
              state: "active",
              fields: ["51840 → 443", "[PSH, ACK]"],
            },
          ],
          metrics: [
            { label: "Interface VM", value: "eth0 (virtio-net)" },
            { label: "OUI MAC KVM", value: "52:54:00:xx:xx:xx" },
          ],
        },
        {
          id: "p3-1-s3",
          badge: "MÉMOIRE PARTAGÉE · VRING",
          title: "Anneaux descripteurs partagés virtqueue (TX / RX)",
          description:
            "Comment transmettre la trame à l'hôte sans copier les octets un par un via un port d'E/S émulé ? La norme Virtio repose sur des files circulaires en mémoire vive partagée entre la VM et l'hôte : les virtqueues (au moins une file TX pour l'émission et une file RX pour la réception, voire N paires en mode multiqueue).\n\nEn architecture Split Virtqueue, chaque file comprend trois zones en RAM : la table des descripteurs (vring_desc pointant sur l'adresse GPA et la longueur de la trame), l'anneau disponible (vring_avail alimenté par la VM) et l'anneau utilisé (vring_used mis à jour par l'hôte après lecture). Le pilote virtio-net inscrit l'indice du descripteur dans vring_avail, incrémente l'index idx avec une barrière mémoire, et émet une notification légère (kick).",
          tip: "Lorsque le mécanisme EVENT_IDX est actif, si l'hôte est déjà en train de drainer la virtqueue en rafale (polling), la VM n'a même plus besoin d'émettre de notification kick à chaque paquet : zéro interruption, zéro VM-exit !",
          operations: [
            "Écriture du pointeur mémoire (addr GPA, len, flags) dans la table vring_desc",
            "Publication de l'indice du descripteur dans l'anneau partagé vring_avail (TX)",
            "Barrière mémoire SMP (smp_wmb) garantissant la visibilité inter-cœurs",
            "Écriture de notification rapide déclenchant un ioeventfd côté hyperviseur KVM",
          ],
          active: ["vm-guest", "virtqueue", "lnk-vm-vq"],
          packet: {
            from: "port-vm-tx",
            to: "port-vq-in",
            label: "desc TX #42 (vring_avail)",
            tone: "control",
            shape: "dot",
          },
          headers: [
            {
              layer: 0,
              name: "Descripteur vring_desc",
              state: "added",
              fields: [
                "addr: 0x13fa84000 (GPA)",
                "len: 1526 octets",
                "flags: 0x0",
                "avail.idx: 1029",
              ],
            },
            {
              layer: 2,
              name: "Ethernet II (en RAM)",
              state: "active",
              fields: [
                "Dst: dc:a6:32:8f:10:01",
                "Src: 52:54:00:4a:19:01",
                "Type: 0x0800",
              ],
            },
          ],
          metrics: [
            { label: "Transport interne", value: "Split / Packed Virtqueue" },
            { label: "Copies CPU ici", value: "0 (pointeur en RAM)" },
          ],
        },
        {
          id: "p3-1-s4",
          badge: "NOYAU HÔTE · VHOST-NET",
          title: "Dépilement noyau par vhost-net et injection sur tap0",
          description:
            "Historiquement, la notification de la VM réveillait le processus QEMU en espace utilisateur, imposant deux changements de contexte coûteux (KVM noyau → QEMU userland → appel système write() sur /dev/net/tun). En production moderne, le plan de données est déporté directement dans le noyau hôte grâce au module vhost-net.\n\nUn thread noyau dédié (vhost-<pid_qemu>) écoute directement l'événement ioeventfd. Dès qu'il est réveillé, il traduit l'adresse GPA de la VM en adresse virtuelle hôte (HVA) via la table mémoire KVM, lit la trame dans la virtqueue, restitue le descripteur dans vring_used (et notifie la VM via irqfd si besoin), puis injecte un sk_buff natif dans l'interface virtuelle L2 tap0 de l'hôte.",
          operations: [
            "Réveil immédiat du worker noyau vhost-net par signal ioeventfd (sans passer par QEMU)",
            "Traduction GPA → HVA et construction d'un sk_buff hôte à partir du tampon virtqueue",
            "Mise à jour de vring_used pour libérer le tampon TX côté VM invitée",
            "Réception de la trame Ethernet II sur le port virtuel noyau tap0 de l'hôte",
          ],
          active: [
            "virtqueue",
            "vhost-tap",
            "lnk-vq-tap",
            "lbl-vhost-kern",
          ],
          packet: {
            from: "port-vq-out",
            to: "port-tap-in",
            label: "vhost-net → tap0",
            tone: "encap",
            shape: "cube",
          },
          headers: [
            {
              layer: 0,
              name: "virtio_net_hdr",
              state: "removed",
              fields: ["Converti en flags sk_buff hôte (CHECKSUM_PARTIAL)"],
            },
            {
              layer: 2,
              name: "Ethernet II (sur tap0)",
              state: "active",
              fields: [
                "Dst: dc:a6:32:8f:10:01",
                "Src: 52:54:00:4a:19:01",
                "Type: 0x0800",
              ],
            },
            {
              layer: 3,
              name: "IPv4",
              state: "active",
              fields: ["10.0.20.15 → 198.51.100.42", "TTL: 64"],
            },
          ],
          metrics: [
            { label: "Périphérique hôte", value: "/dev/net/tun (mode TAP L2)" },
            { label: "Détour QEMU userland", value: "Évité (100 % Kernel)" },
          ],
        },
        {
          id: "p3-1-s5",
          badge: "COMMUTATION & DMA HÔTE",
          title: "Traversée du vSwitch br0 vers la file DMA de la pNIC ens3",
          description:
            "Du point de vue du noyau Linux hôte, tap0 se comporte exactement comme le port d'un câble Ethernet sur lequel la VM serait branchée. Comme tap0 est asservi en tant que port esclave au commutateur virtuel br0 (ou Open vSwitch), le gestionnaire de réception rx_handler intercepte immédiatement le sk_buff.\n\nLe pont br0 inspecte uniquement l'en-tête de couche 2 : il rafraîchit l'entrée MAC source (52:54:00:4a:19:01 → tap0) dans sa table FDB, recherche l'adresse MAC destination de la passerelle (dc:a6:32:8f:10:01) et sélectionne le port uplink correspondant à la carte réseau physique pNIC ens3. Le pilote matériel de ens3 (ex. mlx5_core ou i40e) place alors l'adresse physique hôte (HPA) du sk_buff dans son anneau DMA matériel d'émission.",
          operations: [
            "Capture de la trame entrante de tap0 par le hook noyau netdev_rx_handler du bridge br0",
            "Recherche FDB en O(1) : MAC dc:a6:32:8f:10:01 localisée sur le port physique ens3",
            "Sélection d'une file matérielle TX (RSS / XPS) par le pilote de la carte pNIC ens3",
            "Programmation du descripteur DMA PCIe (adresse physique hôte HPA) et écriture Doorbell",
          ],
          active: [
            "vhost-tap",
            "vswitch-br0",
            "pnic-ens3",
            "lnk-tap-br0",
            "lnk-br0-pnic",
            "lbl-br0-info",
          ],
          packet: {
            from: "port-tap-out",
            to: "port-br0-in",
            label: "sk_buff L2 → br0",
            tone: "request",
            shape: "cube",
          },
          headers: [
            {
              layer: 2,
              name: "Ethernet II",
              state: "active",
              fields: [
                "Dst: dc:a6:32:8f:10:01",
                "Src: 52:54:00:4a:19:01",
                "EtherType: 0x0800",
              ],
            },
            {
              layer: 3,
              name: "IPv4",
              state: "active",
              fields: ["10.0.20.15 → 198.51.100.42", "TTL: 64"],
            },
            {
              layer: 4,
              name: "TCP",
              state: "active",
              fields: ["51840 → 443", "CSUM délégué à la pNIC"],
            },
          ],
          metrics: [
            { label: "Pont logiciel", value: "Linux Bridge br0 (L2)" },
            { label: "Bus matériel", value: "PCIe Gen4 x8 DMA" },
          ],
        },
        {
          id: "p3-1-s6",
          badge: "COUCHE 1 · MÉDIUM PHYSIQUE",
          title: "Calcul matériel du FCS et sérialisation optique sur 10GBASE-SR",
          description:
            "Alertée par l'écriture dans son registre Doorbell PCIe, l'ASIC de la carte réseau physique ens3 lit directement les octets de la trame en RAM hôte par accès direct mémoire (DMA), sans mobiliser le processeur.\n\nL'ASIC exécute au fil de l'eau les délestages demandés par la VM (calcul final des sommes de contrôle IPv4/TCP), calcule et ajoute en queue de trame la séquence de contrôle de trame FCS (CRC-32 sur 4 octets), puis précède le tout du préambule (7 octets 10101010) et du délimiteur SFD (1 octet 10101011). Enfin, l'émetteur optique SFP+ code le flux binaire (codage 64b/66b en 10 Gigabit Ethernet) sous forme d'impulsions lumineuses vers le commutateur physique Top-of-Rack (ToR).",
          tip: "Dans les environnements ultra-haute performance (NFV, trading, 100 GbE), on peut court-circuiter vhost-net et br0 grâce à SR-IOV : la pNIC physique expose plusieurs Virtual Functions (VF) PCIe rattachées directement dans les VM !",
          operations: [
            "Lecture DMA directe en RAM hôte par l'ASIC de la carte physique ens3",
            "Finalisation matérielle du checksum TCP et calcul du FCS CRC-32 (4 octets)",
            "Ajout du Préambule (7 o) + SFD (1 o) et encodage ligne 64b/66b",
            "Transmission photonique sur la fibre optique 10GBASE-SR vers le Switch ToR",
          ],
          active: [
            "pnic-ens3",
            "lan-plat",
            "tor-switch",
            "lnk-pnic-tor",
            "lbl-tor-phy",
          ],
          packet: {
            from: "port-pnic-phy",
            to: "port-tor-in",
            label: "Trame L1/L2 · 10GbE",
            tone: "request",
            shape: "cube",
          },
          headers: [
            {
              layer: 1,
              name: "Physique 10GBASE-SR",
              state: "added",
              fields: [
                "Préambule: 7 octets",
                "SFD: 0xAB (1o)",
                "Codage: 64b/66b",
                "IFG: 12 octets",
              ],
            },
            {
              layer: 2,
              name: "Ethernet II + FCS",
              state: "modified",
              fields: [
                "Dst: dc:a6:32:8f:10:01",
                "Src: 52:54:00:4a:19:01",
                "Type: 0x0800",
                "FCS: 0x9c41e82b (CRC-32)",
              ],
            },
            {
              layer: 3,
              name: "IPv4",
              state: "active",
              fields: ["10.0.20.15 → 198.51.100.42"],
            },
            {
              layer: 4,
              name: "TCP",
              state: "modified",
              fields: ["51840 → 443", "Checksum matériel validé"],
            },
          ],
          metrics: [
            { label: "Carte physique", value: "ens3 (SFP+ 10GbE)" },
            { label: "Intégrité L2", value: "FCS CRC-32 (4 octets)" },
          ],
        },
      ],
    },

    // =========================================================================
    // LEÇON 3.2 — SWITCH VIRTUEL / BRIDGE LINUX (br0 / Open vSwitch)
    // =========================================================================
    {
      slug: "switch-virtuel-bridge",
      number: "3.2",
      title: "Switch virtuel & Bridge Linux (br0 / OVS)",
      subtitle:
        "Commutation Ethernet de couche 2 purement logicielle en RAM : ports tap, diffusion ARP, apprentissage MAC dans la FDB et trafic Est-Ouest.",
      durationMinutes: 12,
      level: "Fondamental",
      osiFocus: "Couche 2 · Liaison",
      sceneKey: "p3-2",
      stepDurationMs: 5800,
      objectives: [
        "Modéliser un bridge Linux (br0) comme un véritable commutateur L2 multi-ports en mémoire noyau",
        "Décrire l'apprentissage dynamique des adresses MAC dans la table FDB (Forwarding Database)",
        "Différencier l'inondation initiale (ARP broadcast) du transfert unicast ciblé entre deux ports tap",
        "Comprendre pourquoi deux VM co-localisées communiquent à vitesse RAM sans solliciter la pNIC physique",
      ],
      steps: [
        {
          id: "p3-2-s1",
          badge: "TOPOLOGIE L2 VIRTUELLE",
          title: "Trois VM branchées sur un commutateur logiciel en RAM",
          description:
            "Lorsque plusieurs machines virtuelles s'exécutent sur le même hyperviseur physique, comment les relier au même sous-réseau local ? Le noyau Linux intègre un commutateur Ethernet de couche 2 complet : le module bridge (ici instancié sous le nom br0).\n\nChaque VM possède sa propre interface hôte de type TAP : VM-1 (10.0.10.11, MAC 52:54:00:a1:00:01) est raccordée à tap1, VM-2 (10.0.10.12, MAC 52:54:00:b2:00:02) à tap2, et VM-3 (10.0.10.13, MAC 52:54:00:c3:00:03) à tap3. Au démarrage à froid, la table de transfert MAC (FDB, consultable par bridge fdb show) ne contient encore aucune adresse dynamique d'invité.",
          operations: [
            "Création du pont noyau : ip link add name br0 type bridge && ip link set br0 up",
            "Asservissement des ports virtuels : ip link set tap1 master br0 (idem tap2, tap3)",
            "Initialisation de la table de hachage FDB (net_bridge_fdb_entry) vide pour les VM",
          ],
          active: [
            "host-hw",
            "host-kernel",
            "vm1",
            "vm2",
            "vm3",
            "br0",
            "lnk-tap1",
            "lnk-tap2",
            "lnk-tap3",
          ],
          headers: [
            {
              layer: 2,
              name: "État initial FDB (br0)",
              state: "active",
              fields: [
                "Ports actifs: tap1, tap2, tap3, ens3",
                "MAC dynamiques apprises: 0",
                "Ageing timer: 300 s",
              ],
            },
          ],
          metrics: [
            { label: "Domaine L2", value: "10.0.10.0/24 (br0)" },
            { label: "Entrées FDB VM", value: "0 / 3 connues" },
          ],
        },
        {
          id: "p3-2-s2",
          badge: "DIFFUSION ARP · BROADCAST",
          title: "VM-1 émet une requête ARP Broadcast sur tap1",
          description:
            "Le serveur web de VM-1 (10.0.10.11) souhaite ouvrir une connexion PostgreSQL vers VM-2 (10.0.10.12). Comme les deux adresses appartiennent au même préfixe /24, VM-1 cherche l'adresse MAC associée à 10.0.10.12 dans sa table ARP locale : celle-ci est vide.\n\nLa pile réseau de VM-1 suspend le paquet TCP SYN et émet une requête ARP (EtherType 0x0806) encapsulée dans une trame Ethernet de diffusion générale : l'adresse MAC de destination vaut FF:FF:FF:FF:FF:FF. Cette trame franchit la virtqueue de VM-1 et arrive en mémoire hôte sur le port tap1 du bridge br0.",
          operations: [
            "Échec de résolution dans le cache ARP de VM-1 pour la cible 10.0.10.12",
            "Génération d'un PDU ARP Request (Opcode = 1 : Who has 10.0.10.12? Tell 10.0.10.11)",
            "Encapsulation Ethernet II avec Dst MAC = FF:FF:FF:FF:FF:FF (broadcast L2)",
            "Réception du sk_buff sur le port virtuel tap1 du bridge br0",
          ],
          active: ["vm1", "br0", "lnk-tap1", "lbl-vm1-addr"],
          packet: {
            from: "vm1",
            to: "br0",
            label: "ARP Who-has .10.12?",
            tone: "control",
            shape: "dot",
          },
          headers: [
            {
              layer: 2,
              name: "Ethernet II",
              state: "added",
              fields: [
                "Dst: ff:ff:ff:ff:ff:ff",
                "Src: 52:54:00:a1:00:01",
                "EtherType: 0x0806 (ARP)",
              ],
            },
            {
              layer: 2,
              name: "ARP (RFC 826)",
              state: "added",
              fields: [
                "Op: 1 (Request)",
                "Sender MAC: 52:54:00:a1:00:01",
                "Sender IP: 10.0.10.11",
                "Target IP: 10.0.10.12",
              ],
            },
          ],
          metrics: [
            { label: "Port d'entrée", value: "tap1" },
            { label: "Type de trame", value: "Broadcast L2" },
          ],
        },
        {
          id: "p3-2-s3",
          badge: "APPRENTISSAGE & FLOODING",
          title: "Apprentissage de la MAC source et inondation en mémoire",
          description:
            "Exactement comme un commutateur ASIC matériel, le bridge Linux applique deux règles fondamentales dès la réception d'une trame sur un port :\n\n1) Apprentissage sur l'adresse source (MAC Learning) : puisque la trame portant Src MAC = 52:54:00:a1:00:01 est entrée par tap1, br0 insère immédiatement l'association (52:54:00:a1:00:01 → tap1, compteur de vieillissement 300 s) dans sa FDB en RAM.\n2) Traitement de la destination : comme Dst MAC vaut FF:FF:FF:FF:FF:FF, br0 clone la référence du sk_buff (skb_clone, sans dupliquer les données utiles !) et inonde tous les autres ports actifs du pont (tap2, tap3 et l'uplink), à l'exception stricte du port d'origine tap1 (règle du split-horizon L2).",
          tip: "La fonction noyau skb_clone() ne copie que la petite structure d'en-tête métadonnée du sk_buff en incrémentant un compteur de référence atomique sur la zone de données : l'inondation en RAM est quasi instantanée.",
          operations: [
            "Insertion FDB #1 : 52:54:00:a1:00:01 → port tap1 (état REACHABLE / 300 s)",
            "Inspection Dst MAC = FF:FF:FF:FF:FF:FF → déclenchement de br_flood()",
            "Clonage léger skb_clone() vers tap2 (VM-2) et tap3 (VM-3), jamais vers tap1",
          ],
          active: ["br0", "vm2", "vm3", "lnk-tap2", "lnk-tap3"],
          packet: {
            from: "br0",
            to: "vm2",
            label: "Flood ARP (skb_clone)",
            tone: "control",
            shape: "dot",
          },
          headers: [
            {
              layer: 2,
              name: "Table FDB (br0)",
              state: "modified",
              fields: [
                "52:54:00:a1:00:01 → tap1 (+appris)",
                "Destination ff:ff:ff:ff:ff:ff → FLOOD",
              ],
            },
            {
              layer: 2,
              name: "ARP Request (cloné)",
              state: "active",
              fields: ["Who has 10.0.10.12? Tell 10.0.10.11"],
            },
          ],
          metrics: [
            { label: "Entrées FDB VM", value: "1 / 3 (VM-1 apprise)" },
            { label: "Action L2", value: "Flooding multi-ports" },
          ],
        },
        {
          id: "p3-2-s4",
          badge: "UNICAST ARP REPLY",
          title: "Réponse ARP Unicast de VM-2 et second apprentissage FDB",
          description:
            "VM-3 (10.0.10.13) reçoit la requête ARP, constate que l'IP cible 10.0.10.12 n'est pas la sienne et jette silencieusement la trame. En revanche, VM-2 reconnaît son adresse 10.0.10.12, enregistre d'emblée la MAC de VM-1 dans son propre cache ARP, et forge une réponse ARP Reply (Opcode = 2) directement en unicast vers 52:54:00:a1:00:01.\n\nLorsque cette réponse entre dans br0 par tap2, le bridge apprend aussitôt la seconde entrée (52:54:00:b2:00:02 → tap2). Puis il consulte sa FDB pour la destination 52:54:00:a1:00:01 : la correspondance existe déjà sur tap1 ! La réponse est donc aiguillée exclusivement vers tap1 : ni VM-3 ni le réseau externe ne la voient.",
          operations: [
            "Rejet silencieux de la requête ARP par VM-3 (Target IP 10.0.10.12 ≠ 10.0.10.13)",
            "Émission par VM-2 d'un ARP Reply unicast : 52:54:00:b2:00:02 → 52:54:00:a1:00:01",
            "Insertion FDB #2 dans br0 : 52:54:00:b2:00:02 → port tap2",
            "Commutation unicast directe vers tap1 uniquement (aucune diffusion vers tap3)",
          ],
          active: [
            "vm2",
            "br0",
            "vm1",
            "lnk-tap2",
            "lnk-tap1",
            "lbl-vm2-addr",
            "lbl-fdb-table",
          ],
          packet: {
            from: "vm2",
            to: "br0",
            label: "ARP Reply (.10.12 = b2:02)",
            tone: "response",
            shape: "dot",
          },
          headers: [
            {
              layer: 2,
              name: "Ethernet II (Unicast)",
              state: "modified",
              fields: [
                "Dst: 52:54:00:a1:00:01",
                "Src: 52:54:00:b2:00:02",
                "EtherType: 0x0806 (ARP)",
              ],
            },
            {
              layer: 2,
              name: "ARP Reply",
              state: "added",
              fields: [
                "Op: 2 (Reply)",
                "Sender MAC: 52:54:00:b2:00:02",
                "Sender IP: 10.0.10.12",
                "Target IP: 10.0.10.11",
              ],
            },
          ],
          metrics: [
            { label: "Entrées FDB VM", value: "2 / 3 (tap1 & tap2)" },
            { label: "Confidentialité", value: "VM-3 n'est plus sollicitée" },
          ],
        },
        {
          id: "p3-2-s5",
          badge: "TRAFIC EST-OUEST EN RAM",
          title: "Commutation Unicast à vitesse mémoire entre VM-1 et VM-2",
          description:
            "Les caches ARP et la table FDB étant désormais peuplés, VM-1 émet immédiatement ses segments TCP vers PostgreSQL (port 5432) sur VM-2. Chaque trame Ethernet arrive sur tap1, subit une simple recherche dans la table de hachage FDB de br0 en temps constant O(1) et est déposée directement dans la file de réception de tap2 (puis dans la virtqueue RX de VM-2).\n\nLe point fondamental est que ce débit n'est bridé par aucun câble physique 1 GbE ou 10 GbE : la « vitesse du lien » entre VM-1 et VM-2 dépend uniquement de la bande passante de la mémoire DDR4/DDR5 du serveur et du CPU, atteignant couramment 25 à 60 Gb/s avec une latence de quelques dizaines de microsecondes.",
          operations: [
            "Déblocage de la file d'attente ARP de VM-1 et envoi du segment TCP SYN vers :5432",
            "Lookup FDB O(1) dans br0 : 52:54:00:b2:00:02 → transfert direct tap1 → tap2",
            "Transfert mémoire-à-mémoire sans calcul de FCS CRC-32 matériel intermédiaire",
          ],
          active: [
            "vm1",
            "br0",
            "vm2",
            "lnk-tap1",
            "lnk-tap2",
            "lbl-fdb-table",
            "lbl-ram-speed",
          ],
          packet: {
            from: "vm1",
            to: "vm2",
            label: "TCP :5432 (Unicast RAM)",
            tone: "request",
            shape: "cube",
          },
          headers: [
            {
              layer: 2,
              name: "Ethernet II",
              state: "active",
              fields: [
                "Dst: 52:54:00:b2:00:02",
                "Src: 52:54:00:a1:00:01",
                "Type: 0x0800",
              ],
            },
            {
              layer: 3,
              name: "IPv4",
              state: "active",
              fields: [
                "Src: 10.0.10.11",
                "Dst: 10.0.10.12",
                "TTL: 64 (inchangé en L2 !)",
              ],
            },
            {
              layer: 4,
              name: "TCP",
              state: "added",
              fields: ["Src Port: 44210", "Dst Port: 5432 (PostgreSQL)", "[SYN]"],
            },
          ],
          metrics: [
            { label: "Débit inter-VM", value: "25 – 60+ Gb/s (RAM)" },
            { label: "Champ IPv4 TTL", value: "64 (aucun saut L3)" },
          ],
        },
        {
          id: "p3-2-s6",
          badge: "ISOLATION MATÉRIELLE & OVS",
          title: "Carte physique ens3 au repos et évolution vers Open vSwitch",
          description:
            "Pendant tout cet échange intensif entre le serveur d'application (VM-1) et sa base de données (VM-2), observez la carte physique pNIC ens3 : son compteur de paquets reste strictement à zéro ! Comme br0 sait que 52:54:00:b2:00:02 réside sur tap2, aucune trame unicast Est-Ouest ne sort sur le commutateur physique externe (ce qui économise la bande passante ToR mais exige des sondes locales type NetFlow/sFlow sur le vSwitch pour superviser ces flux).\n\nDans les grands clouds (OpenStack, Proxmox SDN, KVM), le bridge Linux natif est souvent remplacé par Open vSwitch (OVS) : son démon utilisateur ovs-vswitchd programme dynamiquement un cache noyau (megaflows) ou DPDK capable d'appliquer en une seule passe VLAN, ACL L2–L4, QoS, tunnels VXLAN/Geneve et règles SDN OpenFlow.",
          tip: "Un piège classique d'audit sécurité : une sonde IDS branchée uniquement en port mirroring (SPAN) sur le switch physique externe est totalement aveugle aux attaques latérales entre deux VM hébergées sur le même hyperviseur !",
          operations: [
            "Filtrage L2 par la FDB : 0 octet transmis sur le bus PCIe ni sur le port physique ens3",
            "Maintien des compteurs de vieillissement FDB tant que VM-1 et VM-2 échangent",
            "Alternative cloud : Open vSwitch (ovsdb-server + ovs-vswitchd + datapath noyau megaflow)",
          ],
          active: [
            "br0",
            "pnic-ens3",
            "lnk-ens3",
            "lbl-pnic-idle",
            "lbl-ram-speed",
          ],
          headers: [
            {
              layer: 2,
              name: "Comparatif Linux Bridge vs OVS",
              state: "active",
              fields: [
                "bridge noyau: simple, FDB L2 + VLAN filtering",
                "Open vSwitch: OpenFlow, sFlow/IPFIX, VXLAN, DPDK",
              ],
            },
          ],
          metrics: [
            { label: "Trafic sur pNIC ens3", value: "0 bit/s (Est-Ouest local)" },
            { label: "Visibilité sonde physique", value: "Nulle sans SPAN vSwitch" },
          ],
        },
      ],
    },

    // =========================================================================
    // LEÇON 3.3 — MODES RÉSEAU D'UNE VM (BRIDGE, NAT, HOST-ONLY)
    // =========================================================================
    {
      slug: "modes-reseau-vm",
      number: "3.3",
      title: "Modes réseau d'une VM : Bridge, NAT et Host-Only",
      subtitle:
        "Ce qui change réellement aux couches 2, 3 et 4 selon que la VM est pontée sur le LAN, masquée derrière un SNAT ou confinée en vase clos.",
      durationMinutes: 15,
      level: "Intermédiaire",
      osiFocus: "Couches 2, 3 & 4",
      sceneKey: "p3-3",
      stepDurationMs: 6000,
      objectives: [
        "Analyser l'impact exact du mode Bridge aux couches 2 et 3 sur le réseau local physique",
        "Décomposer la réécriture SNAT / Masquerading aux couches 3 et 4 ainsi que la table d'état conntrack",
        "Comprendre pourquoi une VM en NAT est injoignable de l'extérieur sans redirection de port DNAT",
        "Choisir avec rigueur entre Bridge, NAT et Host-Only selon les contraintes d'exposition et de routage",
      ],
      steps: [
        {
          id: "p3-3-s1",
          badge: "ARCHITECTURE COMPARÉE",
          title: "Trois modes d'attachement réseau sur un même hyperviseur",
          description:
            "Dans tout hyperviseur (KVM/libvirt, VMware ESXi/Workstation, VirtualBox, Proxmox), raccorder la vNIC d'une machine virtuelle revient à choisir la topologie du commutateur virtuel auquel elle se branche et la façon dont ce commutateur interagit — ou non — avec la carte physique ens3 (ici dotée de l'IP hôte 192.168.1.20/24 sur le LAN physique 192.168.1.0/24).\n\nTrois architectures canoniques coexistent sur notre scène :\n• VM-Prod en mode Bridge (pontée directement sur le LAN 192.168.1.0/24) ;\n• VM-App en mode NAT (sur le sous-réseau privé libvirt 192.168.122.0/24 derrière virbr0) ;\n• VM-Lab en mode Host-Only (sur le commutateur fermé vboxnet0 192.168.56.0/24).",
          operations: [
            "Mode Bridge : pont L2 direct entre la vNIC et la pNIC ens3 sur 192.168.1.0/24",
            "Mode NAT : commutateur interne virbr0 (192.168.122.1) + routage L3 + traduction Netfilter",
            "Mode Host-Only : commutateur virtuel isolé vboxnet0 (192.168.56.1) sans sortie externe",
          ],
          active: [
            "host-hw",
            "host-hv",
            "lan-plat",
            "vm-bridge",
            "vm-nat",
            "vm-hostonly",
            "pnic-ens3",
            "lan-router",
          ],
          headers: [
            {
              layer: 3,
              name: "Plans d'adressage IPv4 en présence",
              state: "active",
              fields: [
                "LAN Physique: 192.168.1.0/24",
                "Réseau NAT: 192.168.122.0/24",
                "Réseau Host-Only: 192.168.56.0/24",
              ],
            },
          ],
          metrics: [
            { label: "IP de l'hôte (ens3)", value: "192.168.1.20/24" },
            { label: "Passerelle LAN", value: "192.168.1.1" },
          ],
        },
        {
          id: "p3-3-s2",
          badge: "MODE BRIDGE · COUCHE 2 PURE",
          title: "Mode Bridge : la VM est un citoyen à part entière du LAN",
          description:
            "En mode Bridge, l'interface tap de VM-Prod et la carte physique ens3 sont rattachées au même pont de couche 2. Aux yeux du commutateur physique et du routeur du bâtiment (192.168.1.1), VM-Prod apparaît exactement comme une machine physique supplémentaire branchée sur la prise murale !\n\nÀ la couche 2, la trame sort de ens3 en conservant l'adresse MAC propre de la VM (52:54:00:10:aa:01). À la couche 3, VM-Prod obtient par le serveur DHCP du LAN sa propre adresse IP locale (192.168.1.50/24). Aucun champ L2, L3 ou L4 n'est réécrit par l'hôte, et n'importe quel poste du réseau d'entreprise peut initier directement une connexion vers 192.168.1.50.",
          tip: "Attention sur un poste portable connecté en Wi-Fi (IEEE 802.11) : la plupart des points d'accès rejettent les trames portant une adresse MAC source différente de celle associée lors de l'authentification WPA2/WPA3, ce qui empêche souvent le vrai Bridge L2 sans relais proxy ARP/MAC NAT !",
          operations: [
            "Diffusion DHCP Discover de VM-Prod directement jusqu'au routeur physique 192.168.1.1",
            "Conservation intacte de Src MAC (52:54:00:10:aa:01) et Src IP (192.168.1.50) sur le câble",
            "Accessibilité entrante directe depuis tous les hôtes du LAN 192.168.1.0/24",
          ],
          active: [
            "vm-bridge",
            "pnic-ens3",
            "lan-router",
            "lnk-bridge-pnic",
            "lnk-pnic-lan",
            "lbl-bridge-lan",
            "lbl-lan-ext",
          ],
          packet: {
            from: "vm-bridge",
            to: "lan-router",
            label: "L2 direct · Src .1.50",
            tone: "response",
            shape: "cube",
          },
          headers: [
            {
              layer: 2,
              name: "Ethernet II (intact sur le LAN)",
              state: "active",
              fields: [
                "Dst: aa:bb:cc:00:00:01 (Routeur)",
                "Src: 52:54:00:10:aa:01 (MAC VM-Prod)",
                "Type: 0x0800",
              ],
            },
            {
              layer: 3,
              name: "IPv4 (sans NAT)",
              state: "active",
              fields: [
                "Src: 192.168.1.50",
                "Dst: 1.1.1.1",
                "TTL: 64 (aucun saut dans l'hôte)",
              ],
            },
            {
              layer: 4,
              name: "TCP",
              state: "active",
              fields: ["Src Port: 50214", "Dst Port: 443"],
            },
          ],
          metrics: [
            { label: "Réécriture L2 / L3 / L4", value: "Aucune (transparent)" },
            { label: "Exposition LAN", value: "Totale (IP directe)" },
          ],
        },
        {
          id: "p3-3-s3",
          badge: "MODE NAT · SNAT L3 & L4",
          title: "Mode NAT (sortie) : routage L3 et Masquerading par l'hôte",
          description:
            "Observons maintenant VM-App en mode NAT : son IP privée 192.168.122.10/24 est totalement inconnue du routeur physique du LAN (qui ne connaît que 192.168.1.0/24). Si ce paquet sortait tel quel sur le câble, le routeur externe ne saurait jamais à qui renvoyer la réponse !\n\nL'hôte agit donc comme un véritable routeur-traducteur :\n• En couche 2 : la trame interne s'arrête sur virbr0 ; l'hôte forge sur ens3 une nouvelle trame L2 avec sa propre MAC source (dc:a6:32:01:02:03).\n• En couche 3 : le routage noyau (ip_forward=1) décrémente le TTL (64 → 63), puis la chaîne Netfilter POSTROUTING (MASQUERADE / SNAT) remplace Src IP 192.168.122.10 par l'IP de l'hôte 192.168.1.20.\n• En couche 4 : Netfilter remplace si nécessaire le Src Port (49152 → 61024) pour éviter les collisions entre VM, recalcule les sommes de contrôle IPv4 et TCP, et inscrit la correspondance dans la table d'état conntrack.",
          operations: [
            "Terminaison de la trame Ethernet interne sur la passerelle virtuelle virbr0 (192.168.122.1)",
            "Routage IPv4 noyau : décrémentation TTL (64 → 63) vers l'interface de sortie ens3",
            "Règle POSTROUTING MASQUERADE : Src IP 192.168.122.10:49152 → 192.168.1.20:61024",
            "Création d'une entrée d'état dans nf_conntrack + recalcul des checksums L3 et L4",
          ],
          active: [
            "vm-nat",
            "nat-engine",
            "pnic-ens3",
            "lan-router",
            "lnk-nat-virbr",
            "lnk-virbr-pnic",
            "lnk-pnic-lan",
            "lbl-snat-rule",
          ],
          packet: {
            from: "vm-nat",
            to: "lan-router",
            label: "SNAT .122.10 → .1.20:61024",
            tone: "request",
            shape: "cube",
          },
          headers: [
            {
              layer: 2,
              name: "Ethernet II (forgée par ens3)",
              state: "modified",
              fields: [
                "Dst: aa:bb:cc:00:00:01",
                "Src: dc:a6:32:01:02:03 (MAC Hôte !)",
                "Type: 0x0800",
              ],
            },
            {
              layer: 3,
              name: "IPv4 (SNAT appliqué)",
              state: "modified",
              fields: [
                "Src: 192.168.1.20 (ex-.122.10)",
                "Dst: 93.184.216.34",
                "TTL: 63",
                "Hdr CSUM: recalculé",
              ],
            },
            {
              layer: 4,
              name: "TCP (PAT / NAPT)",
              state: "modified",
              fields: [
                "Src Port: 61024 (ex-49152)",
                "Dst Port: 443",
                "TCP CSUM: recalculé",
              ],
            },
          ],
          metrics: [
            { label: "Type de traduction", value: "SNAT / NAPT (Masquerade)" },
            { label: "Table noyau", value: "nf_conntrack (SYN_SENT)" },
          ],
        },
        {
          id: "p3-3-s4",
          badge: "CONNTRACK & DNAT ENTRANT",
          title: "Mode NAT : suivi de retour conntrack et redirection de port DNAT",
          description:
            "Lorsque le serveur distant répond vers 192.168.1.20:61024, comment l'hôte sait-il que ce segment n'est pas destiné à un navigateur tournant sur l'hôte lui-même, mais à VM-App ? Avant la décision de routage local, Netfilter consulte la table conntrack : il retrouve la session active associant le port 61024 à 192.168.122.10:49152, inverse automatiquement la traduction (Dst IP → 192.168.122.10, Dst Port → 49152) et achemine le paquet sur virbr0.\n\nEn revanche, si un client externe tente d'initier de lui-même une connexion entrante vers un service hébergé dans VM-App, aucune entrée conntrack n'existe : le paquet s'arrête sur l'hôte ! Pour publier ce service, l'administrateur doit configurer une règle explicite de redirection de port (DNAT en chaîne PREROUTING), par exemple rediriger 192.168.1.20:8443 vers 192.168.122.10:443.",
          operations: [
            "Paquet retour sur ens3 (:61024) → correspondance ESTABLISHED dans nf_conntrack",
            "Dés-encapsulation inverse automatique : Dst 192.168.1.20:61024 → 192.168.122.10:49152",
            "Publication entrante optionnelle : règle PREROUTING DNAT (:8443 → 192.168.122.10:443)",
          ],
          active: [
            "lan-router",
            "pnic-ens3",
            "nat-engine",
            "vm-nat",
            "lnk-pnic-lan",
            "lnk-virbr-pnic",
            "lnk-nat-virbr",
            "lbl-snat-rule",
          ],
          packet: {
            from: "lan-router",
            to: "vm-nat",
            label: "Retour conntrack → .122.10",
            tone: "response",
            shape: "dot",
          },
          headers: [
            {
              layer: 2,
              name: "Ethernet II (sur virbr0)",
              state: "modified",
              fields: [
                "Dst: 52:54:00:20:bb:02 (VM-App)",
                "Src: 52:54:00:00:00:01 (virbr0)",
              ],
            },
            {
              layer: 3,
              name: "IPv4 (restauré)",
              state: "modified",
              fields: [
                "Src: 93.184.216.34",
                "Dst: 192.168.122.10",
                "TTL: 52 → 51",
              ],
            },
            {
              layer: 4,
              name: "TCP (restauré)",
              state: "modified",
              fields: ["Src Port: 443", "Dst Port: 49152", "[SYN, ACK]"],
            },
          ],
          metrics: [
            { label: "État conntrack", value: "ESTABLISHED" },
            { label: "Entrée directe", value: "Bloquée (sauf DNAT)" },
          ],
        },
        {
          id: "p3-3-s5",
          badge: "MODE HOST-ONLY · VASE CLOS",
          title: "Mode Host-Only : commutation privée hermétique",
          description:
            "En mode Host-Only, l'hyperviseur crée un commutateur virtuel purement interne (vboxnet0 ou un bridge libvirt en mode isolated sur 192.168.56.0/24). Aucune interface physique n'y est pontée en couche 2, et aucune règle de routage ni de NAT n'est ajoutée vers ens3 en couche 3.\n\nL'hôte possède toutefois une interface virtuelle rattachée à ce switch (192.168.56.1) : l'étudiant ou l'administrateur peut ainsi ouvrir une session SSH ou requêter une API sur VM-Lab (192.168.56.10) depuis son propre poste hôte, et plusieurs VM branchées sur vboxnet0 peuvent dialoguer entre elles, mais VM-Lab ne peut ni sortir sur Internet ni être atteinte depuis le LAN physique.",
          tip: "Variante encore plus stricte : le mode « Réseau interne » (Internal Network) supprime même l'interface 192.168.56.1 de l'hôte ! Les VM ne parlent plus qu'entre elles, idéal pour tester un routeur/pare-feu pfSense virtuel ou analyser un binaire suspect.",
          operations: [
            "Commutation L2 restreinte entre VM-Lab (192.168.56.10) et l'interface hôte vboxnet0 (.56.1)",
            "Absence totale de passerelle par défaut fonctionnelle vers Internet",
            "Rejet ICMP Network Unreachable pour toute tentative de sortie hors de 192.168.56.0/24",
          ],
          active: [
            "vm-hostonly",
            "sw-hostonly",
            "lnk-ho-sw",
            "lbl-ho-net",
            "lbl-ho-closed",
          ],
          packet: {
            from: "vm-hostonly",
            to: "sw-hostonly",
            label: "SSH local .56.1 ↔ .56.10",
            tone: "control",
            shape: "dot",
          },
          headers: [
            {
              layer: 2,
              name: "Ethernet II (interne)",
              state: "active",
              fields: [
                "Dst: 0a:00:27:00:00:00 (vboxnet0)",
                "Src: 08:00:27:9a:bc:10 (VM-Lab)",
                "Type: 0x0800",
              ],
            },
            {
              layer: 3,
              name: "IPv4 (non routé)",
              state: "active",
              fields: [
                "Src: 192.168.56.10",
                "Dst: 192.168.56.1",
                "Portée: Hôte ↔ VM uniquement",
              ],
            },
          ],
          metrics: [
            { label: "Accès Internet / LAN", value: "Aucun (hermétique)" },
            { label: "Accès Hôte ↔ VM", value: "Autorisé (.56.1)" },
          ],
        },
        {
          id: "p3-3-s6",
          badge: "SYNTHÈSE ARCHITECTURALE",
          title: "Choisir le bon mode selon les couches OSI impliquées",
          description:
            "Récapitulons rigoureusement les différences protocolaires entre ces trois modes :\n\n• Bridge opère en Couche 2 pure : la VM expose sa vraie MAC sur le LAN, consomme une IP du sous-réseau physique et offre des performances maximales sans état conntrack — privilégié pour les serveurs de production en datacenter.\n• NAT opère en Couches 3 et 4 : la VM reste dans un sous-réseau privé indépendant du Wi-Fi ou du LAN ambiant, sort librement vers Internet par SNAT, et est protégée par défaut des connexions entrantes (sauf DNAT explicite) — idéal sur poste de développement.\n• Host-Only s'arrête au commutateur virtuel local : zéro fuite réseau externe — indispensable pour les laboratoires de cybersécurité, bancs Active Directory de test ou réseaux d'administration hors-bande.",
          operations: [
            "Bridge : L2 transparent, 1 IP LAN par VM, exposition entrante/sortante directe",
            "NAT : routage L3 + SNAT/PAT L4 + suivi d'état conntrack, DNAT requis en entrée",
            "Host-Only : commutation L2 fermée Hôte ↔ VM, isolation totale vis-à-vis de ens3",
          ],
          active: [
            "host-hw",
            "host-hv",
            "vm-bridge",
            "vm-nat",
            "vm-hostonly",
            "sw-hostonly",
            "nat-engine",
            "pnic-ens3",
            "lan-router",
            "lbl-bridge-lan",
            "lbl-snat-rule",
            "lbl-ho-net",
          ],
          headers: [
            {
              layer: 2,
              name: "Bilan Couche 2",
              state: "active",
              fields: [
                "Bridge: MAC VM sur LAN",
                "NAT: MAC Hôte sur LAN",
                "Host-Only: MAC locale uniquement",
              ],
            },
            {
              layer: 3,
              name: "Bilan Couches 3 & 4",
              state: "active",
              fields: [
                "Bridge: IP LAN sans NAT",
                "NAT: IP privée + SNAT/conntrack",
                "Host-Only: IP privée non routée",
              ],
            },
          ],
          metrics: [
            { label: "Serveur Prod", value: "Bridge (+ VLAN)" },
            { label: "Poste Dev / Lab", value: "NAT / Host-Only" },
          ],
        },
      ],
    },

    // =========================================================================
    // LEÇON 3.4 — RÉSEAU DES CONTENEURS (LINUX / DOCKER)
    // =========================================================================
    {
      slug: "reseau-conteneurs",
      number: "3.4",
      title: "Réseau des conteneurs (Linux & Docker)",
      subtitle:
        "Pas d'hyperviseur ni de virtqueue : comment netns, les paires veth, le pont docker0 et nftables isolent et connectent les conteneurs.",
      durationMinutes: 14,
      level: "Intermédiaire",
      osiFocus: "Couches 2, 3 & 4",
      sceneKey: "p3-4",
      stepDurationMs: 6000,
      objectives: [
        "Expliquer comment un network namespace (netns) isole une pile réseau complète au sein d'un seul noyau Linux",
        "Comprendre le rôle d'une paire veth pour franchir la frontière d'un netns jusqu'au bridge docker0",
        "Suivre un paquet entre deux conteneurs sur 172.17.0.0/16 puis vers Internet via MASQUERADE",
        "Analyser mécaniquement l'option docker run -p 8080:80 via une règle DNAT Netfilter",
      ],
      steps: [
        {
          id: "p3-4-s1",
          badge: "ISOLATION NOYAU · NETNS",
          title: "Un noyau unique, plusieurs piles réseau : les Network Namespaces",
          description:
            "Contrairement à une machine virtuelle qui embarque son propre noyau invité et une carte para-virtuelle virtio-net, un conteneur Linux est un groupe de processus s'exécutant directement sur le noyau de l'hôte. Comment empêcher deux conteneurs Nginx d'entrer en conflit lorsqu'ils écoutent tous deux sur 0.0.0.0:80 ?\n\nLa réponse réside dans la primitive noyau network namespace (netns, drapeau système CLONE_NEWNET). Chaque conteneur reçoit sa propre instance virtualisée des structures réseau du noyau : ses propres interfaces (à commencer par sa boucle locale lo 127.0.0.1), sa propre table de voisinage ARP, sa propre table de routage IPv4/IPv6, son espace de numéros de ports TCP/UDP et ses propres tables de filtrage nftables/iptables !",
          operations: [
            "Appel système clone(..., CLONE_NEWNET) ou unshare() créant netns-web et netns-redis",
            "Instanciation d'une pile L2–L4 vierge par conteneur (table de routage et sockets dédiés)",
            "Activation de l'interface loopback lo (127.0.0.1/8) propre à chaque namespace",
          ],
          active: [
            "host-hw",
            "host-netns",
            "ns-web",
            "ns-redis",
            "ct-web",
            "ct-redis",
          ],
          headers: [
            {
              layer: 3,
              name: "Isolation CLONE_NEWNET",
              state: "added",
              fields: [
                "host netns: ens3, docker0",
                "netns-web: lo + table routage propre",
                "netns-redis: lo + table routage propre",
              ],
            },
          ],
          metrics: [
            { label: "Noyau partagé", value: "1 seul noyau Linux hôte" },
            { label: "Piles TCP/IP isolées", value: "3 (hôte + 2 netns)" },
          ],
        },
        {
          id: "p3-4-s2",
          badge: "PAIRE VETH & DOCKER0",
          title: "Câble virtuel veth et raccordement au bridge docker0",
          description:
            "Un network namespace fraîchement créé est une île totalement coupée du reste du système. Pour le relier au réseau de l'hôte, Linux fournit le pilote veth (Virtual Ethernet pair) : une paire d'interfaces créées ensemble qui agissent comme les deux extrémités d'un câble de brassage virtuel — toute trame entrant par un bout ressort instantanément à l'autre bout !\n\nLors d'un docker run, le moteur crée une paire veth : la première extrémité est déplacée à l'intérieur du netns du conteneur, renommée eth0 et configurée avec une IP du sous-réseau 172.17.0.0/16 (172.17.0.2 pour ct-web, 172.17.0.3 pour ct-redis). La seconde extrémité (ex. veth4a9c) demeure dans le netns racine de l'hôte et est branchée comme port esclave sur le commutateur virtuel docker0 (qui porte l'IP passerelle 172.17.0.1/16).",
          tip: "Sous Linux, la commande ip -n <netns> link show eth0 affiche un indice du type eth0@if14 : ce numéro 14 est l'ifindex exact de l'interface jumelle vethXXXX visible côté hôte avec ip link !",
          operations: [
            "Création du câble virtuel : ip link add veth4a9c type veth peer name eth0",
            "Déplacement dans le conteneur : ip link set eth0 netns netns-web (IP 172.17.0.2/16)",
            "Branchement côté hôte : ip link set veth4a9c master docker0 && ip link set up",
            "Ajout de la route par défaut dans le conteneur : default via 172.17.0.1 dev eth0",
          ],
          active: [
            "ct-web",
            "ct-redis",
            "docker0",
            "lnk-veth-web",
            "lnk-veth-redis",
            "lbl-ns-web",
            "lbl-ns-redis",
            "lbl-veth-pair",
          ],
          headers: [
            {
              layer: 2,
              name: "Paire veth (tube noyau direct)",
              state: "added",
              fields: [
                "Bout conteneur: eth0 (02:42:ac:11:00:02)",
                "Bout hôte: veth4a9c (master docker0)",
              ],
            },
            {
              layer: 3,
              name: "Configuration IP (netns-web)",
              state: "added",
              fields: [
                "IP: 172.17.0.2/16",
                "Gateway: 172.17.0.1 (docker0)",
              ],
            },
          ],
          metrics: [
            { label: "Bridge par défaut", value: "docker0 (172.17.0.1/16)" },
            { label: "OUI MAC Docker", value: "02:42:ac:11:xx:xx" },
          ],
        },
        {
          id: "p3-4-s3",
          badge: "EST-OUEST · COUCHE 2",
          title: "Communication inter-conteneurs directe sur docker0",
          description:
            "Lorsque l'application ct-web (172.17.0.2) ouvre une connexion TCP vers le cache ct-redis (172.17.0.3:6379), sa table de routage constate que les deux adresses appartiennent au même sous-réseau 172.17.0.0/16 : nul besoin de passer par un routeur L3 !\n\nAprès résolution ARP, ct-web émet une trame Ethernet sur son interface eth0. Le pointeur sk_buff traverse immédiatement la paire veth-web jusqu'au netns hôte, entre dans le bridge docker0, est commuté en couche 2 via la FDB vers veth-redis et débouche sur eth0 à l'intérieur de netns-redis. Aucune traduction d'adresse NAT n'intervient et le TTL demeure intact à 64.",
          operations: [
            "Résolution ARP directe sur 172.17.0.0/16 : 172.17.0.3 → MAC 02:42:ac:11:00:03",
            "Traversée sans copie du pointeur sk_buff : eth0 (ct-web) → veth-web → docker0",
            "Commutation L2 sur docker0 vers veth-redis → eth0 (ct-redis) sur le port 6379",
          ],
          active: [
            "ct-web",
            "docker0",
            "ct-redis",
            "lnk-veth-web",
            "lnk-veth-redis",
          ],
          packet: {
            from: "ct-web",
            to: "ct-redis",
            label: "RESP :6379 (L2 direct)",
            tone: "control",
            shape: "cube",
          },
          headers: [
            {
              layer: 2,
              name: "Ethernet II",
              state: "active",
              fields: [
                "Dst: 02:42:ac:11:00:03 (ct-redis)",
                "Src: 02:42:ac:11:00:02 (ct-web)",
                "Type: 0x0800",
              ],
            },
            {
              layer: 3,
              name: "IPv4 (sans NAT)",
              state: "active",
              fields: [
                "Src: 172.17.0.2",
                "Dst: 172.17.0.3",
                "TTL: 64",
              ],
            },
            {
              layer: 4,
              name: "TCP",
              state: "added",
              fields: ["Src Port: 38912", "Dst Port: 6379 (Redis)", "[PSH, ACK]"],
            },
          ],
          metrics: [
            { label: "Chemin noyau", value: "veth → docker0 → veth" },
            { label: "Surcoût NAT", value: "Aucun (L2 pur)" },
          ],
        },
        {
          id: "p3-4-s4",
          badge: "SORTIE WAN · MASQUERADE",
          title: "Sortie vers Internet : ip_forward et règle SNAT / MASQUERADE",
          description:
            "Pour contacter une API publique sur Internet (ex. 203.0.113.50:443), ct-web envoie son paquet à sa passerelle par défaut 172.17.0.1, qui n'est autre que l'interface docker0 du noyau hôte.\n\nPour que le paquet poursuive sa route vers la carte physique ens3 (203.0.113.10), Docker active le paramètre noyau sysctl net.ipv4.ip_forward = 1 et installe une règle MASQUERADE dans la chaîne POSTROUTING de Netfilter (nftables/iptables) pour toute source 172.17.0.0/16 sortant hors de docker0. Exactement comme pour une VM en NAT, l'IP source 172.17.0.2 est réécrite avec l'IP de l'hôte (203.0.113.10) et suivie dans conntrack.",
          operations: [
            "Réception L3 sur l'interface passerelle docker0 (172.17.0.1) dans le netns hôte",
            "Vérification sysctl net.ipv4.ip_forward = 1 et chaîne FORWARD (DOCKER-USER / DOCKER)",
            "Exécution POSTROUTING MASQUERADE : Src IP 172.17.0.2 → 203.0.113.10 (ens3)",
            "Enregistrement de la connexion sortante dans la table nf_conntrack de l'hôte",
          ],
          active: [
            "ct-web",
            "docker0",
            "nft-nat",
            "wan-client",
            "lnk-veth-web",
            "lnk-docker-nat",
            "lnk-nat-wan",
            "lbl-wan-ext",
          ],
          packet: {
            from: "ct-web",
            to: "wan-client",
            label: "MASQUERADE → 203.0.113.10",
            tone: "request",
            shape: "cube",
          },
          headers: [
            {
              layer: 2,
              name: "Ethernet II (sortie ens3)",
              state: "modified",
              fields: [
                "Dst: MAC Passerelle WAN",
                "Src: MAC ens3 Hôte",
                "Type: 0x0800",
              ],
            },
            {
              layer: 3,
              name: "IPv4 (SNAT / Masquerade)",
              state: "modified",
              fields: [
                "Src: 203.0.113.10 (ex-172.17.0.2)",
                "Dst: 203.0.113.50",
                "TTL: 63",
              ],
            },
            {
              layer: 4,
              name: "TCP",
              state: "modified",
              fields: ["Src Port: 49820", "Dst Port: 443", "[SYN]"],
            },
          ],
          metrics: [
            { label: "Paramètre noyau", value: "net.ipv4.ip_forward = 1" },
            { label: "Chaîne Netfilter", value: "nat POSTROUTING" },
          ],
        },
        {
          id: "p3-4-s5",
          badge: "PUBLICATION -p 8080:80 · DNAT",
          title: "Exposer un conteneur (-p 8080:80) par redirection DNAT",
          description:
            "Par défaut, aucun client externe ne peut joindre 172.17.0.2 directement. Lorsque vous lancez docker run -p 8080:80 nginx, Docker injecte automatiquement une règle DNAT dans la chaîne nat PREROUTING (sous-chaîne DOCKER) du noyau hôte.\n\nDès qu'un client externe (203.0.113.50) envoie un segment TCP SYN vers l'IP publique de l'hôte 203.0.113.10 sur le port 8080, Netfilter intercepte le paquet avant même le routage local : il réécrit Dst IP en 172.17.0.2 et Dst Port en 80 ! Le noyau route alors ce paquet modifié vers docker0, qui le pousse à travers veth-web jusqu'au serveur Nginx écoutant tranquillement sur le port 80 dans netns-web.",
          tip: "Attention en production : les règles DNAT de Docker dans la chaîne PREROUTING s'exécutent AVANT la chaîne INPUT d'un pare-feu classique comme UFW ! Pour filtrer un port publié par Docker sur l'hôte, il faut placer ses règles dans la chaîne dédiée DOCKER-USER.",
          operations: [
            "Arrivée du TCP SYN externe sur ens3 (Dst 203.0.113.10:8080)",
            "Interception PREROUTING → chaîne DOCKER : règle DNAT vers 172.17.0.2:80",
            "Décision de routage L3 vers l'interface docker0 puis commutation sur veth-web",
            "Réception par le processus Nginx dans netns-web sur son socket 0.0.0.0:80",
          ],
          active: [
            "wan-client",
            "nft-nat",
            "docker0",
            "ct-web",
            "lnk-nat-wan",
            "lnk-docker-nat",
            "lnk-veth-web",
            "lbl-dnat-rule",
          ],
          packet: {
            from: "wan-client",
            to: "ct-web",
            label: "DNAT :8080 → 172.17.0.2:80",
            tone: "response",
            shape: "cube",
          },
          headers: [
            {
              layer: 2,
              name: "Ethernet II (vers ct-web)",
              state: "modified",
              fields: [
                "Dst: 02:42:ac:11:00:02",
                "Src: 02:42:ac:11:00:01 (docker0)",
              ],
            },
            {
              layer: 3,
              name: "IPv4 (DNAT appliqué)",
              state: "modified",
              fields: [
                "Src: 203.0.113.50 (Client réel)",
                "Dst: 172.17.0.2 (ex-203.0.113.10)",
                "TTL: 55 → 54",
              ],
            },
            {
              layer: 4,
              name: "TCP (Port traduit)",
              state: "modified",
              fields: [
                "Src Port: 52410",
                "Dst Port: 80 (ex-8080)",
                "Flags: [SYN]",
              ],
            },
          ],
          metrics: [
            { label: "Option CLI", value: "-p 8080:80" },
            { label: "Chaîne Netfilter", value: "PREROUTING → DOCKER (DNAT)" },
          ],
        },
        {
          id: "p3-4-s6",
          badge: "BONNES PRATIQUES DOCKER",
          title: "Ponts définis par l'utilisateur et DNS embarqué (127.0.0.11)",
          description:
            "Sur le bridge historique docker0, tous les conteneurs partagent le même domaine L2 sans résolution de noms automatique. En ingénierie moderne (et avec Docker Compose), on crée systématiquement un bridge dédié par pile applicative (docker network create app-net).\n\nDocker instancie alors un nouveau bridge Linux dédié (br-xxxx, ex. 172.18.0.0/16), isole strictement les ponts entre eux via des règles nftables (DOCKER-ISOLATION-STAGE-1/2), et injecte dans chaque conteneur un résolveur DNS interne écoutant sur 127.0.0.11 : ct-web peut désormais joindre ct-redis simplement par son nom DNS « redis » au lieu d'une IP codée en dur !",
          operations: [
            "Création d'un bridge dédié par projet (br-a8f31c sur 172.18.0.0/16)",
            "Blocage L3 inter-bridges par la chaîne Netfilter DOCKER-ISOLATION-STAGE",
            "Résolution de noms dynamique via le serveur DNS embarqué 127.0.0.11 (/etc/resolv.conf)",
          ],
          active: [
            "host-netns",
            "ns-web",
            "ns-redis",
            "ct-web",
            "ct-redis",
            "docker0",
            "nft-nat",
            "lbl-ns-web",
            "lbl-ns-redis",
            "lbl-dnat-rule",
          ],
          headers: [
            {
              layer: 7,
              name: "DNS interne Docker (127.0.0.11:53)",
              state: "added",
              fields: [
                "Query A: redis.",
                "Answer: 172.18.0.3 (TTL 600s)",
                "Isolation: inter-bridge DROP",
              ],
            },
          ],
          metrics: [
            { label: "DNS embarqué", value: "127.0.0.11 (UDP/TCP 53)" },
            { label: "Portée", value: "Mono-hôte (voir 3.6/3.7 pour multi-hôtes)" },
          ],
        },
      ],
    },

    // =========================================================================
    // LEÇON 3.5 — VLAN ET SEGMENTATION (IEEE 802.1Q)
    // =========================================================================
    {
      slug: "vlan-segmentation",
      number: "3.5",
      title: "VLAN et segmentation (IEEE 802.1Q)",
      subtitle:
        "Cloisonner plusieurs réseaux virtuels de couche 2 sur les mêmes vSwitchs et câbles physiques grâce à l'étiquette 802.1Q de 4 octets.",
      durationMinutes: 15,
      level: "Intermédiaire",
      osiFocus: "Couche 2 · 802.1Q",
      sceneKey: "p3-5",
      stepDurationMs: 6000,
      objectives: [
        "Distinguer le comportement d'un port Access (trames non étiquetées) et d'un lien Trunk (trames 802.1Q)",
        "Décomposer au bit près l'étiquette IEEE 802.1Q de 4 octets (TPID 0x8100, PCP, DEI, VID sur 12 bits)",
        "Expliquer pourquoi l'insertion ou le retrait d'un tag 802.1Q impose le recalcul du FCS CRC-32",
        "Justifier l'obligation de traverser un routeur de couche 3 pour communiquer entre deux VLAN distincts",
      ],
      steps: [
        {
          id: "p3-5-s1",
          badge: "PORTS ACCESS · UNTAGGED",
          title: "Co-hébergement multi-environnements et ports Access",
          description:
            "Dans un datacenter virtualisé, nous ne tirons évidemment pas un câble fibre séparé pour chaque service ou chaque client ! Sur l'Hôte A comme sur l'Hôte B cohabitent des machines de Production (VLAN 10, 10.10.0.0/24) et des machines d'Administration (VLAN 20, 10.20.0.0/24) raccordées au même commutateur virtuel.\n\nLe port virtuel reliant VM-Prod-1 à vSwitch-A est configuré en mode Access VLAN 10. L'OS invité de VM-Prod-1 n'a aucune connaissance du VLAN : il émet sur sa vNIC une trame Ethernet II classique de 14 octets d'en-tête, totalement dépourvue d'étiquette (untagged). C'est vSwitch-A qui classe implicitement cette trame dans le VLAN 10 dès son entrée sur ce port.",
          operations: [
            "Configuration du port vSwitch de VM-Prod-1 en mode Access (PVID / tag implicite = 10)",
            "Configuration du port vSwitch de VM-Admin-1 en mode Access (PVID / tag implicite = 20)",
            "Émission par VM-Prod-1 (10.10.0.11) d'une trame Ethernet II standard non étiquetée",
          ],
          active: [
            "hostA-plat",
            "vm-a-v10",
            "vm-a-v20",
            "vsw-a",
            "lnk-acc-a10",
            "lnk-acc-a20",
            "lbl-access-untag",
            "lbl-hosta-title",
          ],
          packet: {
            from: "vm-a-v10",
            to: "vsw-a",
            label: "Untagged → Port Access 10",
            tone: "request",
            shape: "cube",
          },
          headers: [
            {
              layer: 2,
              name: "Ethernet II (Untagged)",
              state: "added",
              fields: [
                "Dst: 52:54:00:10:00:12 (VM-Prod-2)",
                "Src: 52:54:00:10:00:11 (VM-Prod-1)",
                "EtherType: 0x0800 (IPv4)",
              ],
            },
            {
              layer: 3,
              name: "IPv4",
              state: "active",
              fields: ["Src: 10.10.0.11", "Dst: 10.10.0.12", "TTL: 64"],
            },
          ],
          metrics: [
            { label: "Mode du port VM", value: "Access (Untagged)" },
            { label: "Conscience VLAN invitée", value: "Aucune (transparent)" },
          ],
        },
        {
          id: "p3-5-s2",
          badge: "INSERTION TAG 802.1Q · TRUNK",
          title: "Ajout de l'étiquette IEEE 802.1Q (4 octets) sur le lien Trunk",
          description:
            "Pour joindre VM-Prod-2 sur l'Hôte B, la trame doit emprunter le câble physique reliant vSwitch-A au Switch ToR. Or ce câble transporte simultanément le trafic des VLAN 10 et 20 : c'est un lien Trunk ! Sans marquage explicite, le Switch ToR serait incapable de savoir à quel réseau virtuel appartient la trame.\n\nAvant d'émettre sur le Trunk, vSwitch-A insère donc un en-tête IEEE 802.1Q de 4 octets (32 bits) juste après l'adresse MAC source :\n• TPID (16 bits) = 0x8100, identifiant universellement une trame taguée 802.1Q ;\n• TCI (16 bits) comprenant PCP (3 bits de priorité QoS 802.1p), DEI (1 bit d'éligibilité au rejet) et surtout le VID sur 12 bits fixé à 10 (0x00A).\nComme le contenu binaire de la trame a changé, l'émetteur DOIT intégralement recalculer le FCS CRC-32 de fin de trame !",
          tip: "Une trame Ethernet standard maximale passe ainsi de 1518 à 1522 octets sur un lien Trunk (trame dite « Baby Giant »). Toutes les cartes et commutateurs modernes conformes IEEE 802.3ac acceptent nativement ces 4 octets supplémentaires.",
          operations: [
            "Insertion des 4 octets 802.1Q entre Src MAC et EtherType original (0x0800)",
            " Écriture TPID = 0x8100 | PCP = 0 (3b) | DEI = 0 (1b) | VID = 10 (12b = 0x00A)",
            "Recalcul obligatoire de la somme de contrôle FCS CRC-32 sur toute la trame élargie",
          ],
          active: [
            "vsw-a",
            "tor-plat",
            "tor-8021q",
            "lnk-trunk-a",
            "lbl-tag-8021q",
          ],
          packet: {
            from: "vsw-a",
            to: "tor-8021q",
            label: "802.1Q [0x8100 | VID=10]",
            tone: "encap",
            shape: "cube",
          },
          headers: [
            {
              layer: 2,
              name: "Ethernet II + Tag 802.1Q",
              state: "modified",
              fields: [
                "Dst: 52:54:00:10:00:12",
                "Src: 52:54:00:10:00:11",
                "TPID: 0x8100 (16b)",
                "PCP: 0 (3b) | DEI: 0 (1b)",
                "VID: 10 (12b)",
                "Type: 0x0800",
                "FCS: recalculé !",
              ],
            },
            {
              layer: 3,
              name: "IPv4",
              state: "active",
              fields: ["10.10.0.11 → 10.10.0.12", "TTL: 64"],
            },
          ],
          metrics: [
            { label: "Surcoût 802.1Q", value: "+4 octets (max 1522 o)" },
            { label: "TPID / VID", value: "0x8100 / VID 10" },
          ],
        },
        {
          id: "p3-5-s3",
          badge: "POP 802.1Q · LIVRAISON",
          title: "Commutation Trunk vers l'Hôte B et retrait de l'étiquette",
          description:
            "Le Switch ToR physique lit le champ VID = 10 et consulte sa table MAC dédiée au seul VLAN 10 (Independent VLAN Learning — IVL : une même MAC pourrait théoriquement exister dans deux VLAN sans conflit). Il conserve l'étiquette 802.1Q intacte pour franchir le second lien Trunk vers vSwitch-B sur l'Hôte B.\n\nÀ la réception, vSwitch-B identifie que le port de destination vers VM-Prod-2 est un port Access VLAN 10. Il retire alors les 4 octets de l'étiquette 802.1Q (opération pop_vlan), recalcule un FCS valide pour la trame redevenue standard, et remet une trame Ethernet II pure à VM-Prod-2 (10.10.0.12).",
          operations: [
            "Consultation de la table FDB partitionnée par VLAN (VID=10) sur le Switch ToR",
            "Transit tagué VID=10 sur le lien Trunk ToR → vSwitch-B (liste allowed VLANs : 10, 20)",
            "Retrait des 4 octets 802.1Q (pop tag) par vSwitch-B avant sortie sur le port Access",
            "Livraison d'une trame non étiquetée intacte à la vNIC de VM-Prod-2",
          ],
          active: [
            "tor-8021q",
            "hostB-plat",
            "vsw-b",
            "vm-b-v10",
            "lnk-trunk-b",
            "lnk-acc-b10",
            "lbl-hostb-v10",
          ],
          packet: {
            from: "tor-8021q",
            to: "vm-b-v10",
            label: "Trunk VID=10 → Pop Tag",
            tone: "encap",
            shape: "cube",
          },
          headers: [
            {
              layer: 2,
              name: "Tag 802.1Q",
              state: "removed",
              fields: ["TPID 0x8100 | VID 10 retiré sur le port Access de sortie"],
            },
            {
              layer: 2,
              name: "Ethernet II (reçue par VM-Prod-2)",
              state: "modified",
              fields: [
                "Dst: 52:54:00:10:00:12",
                "Src: 52:54:00:10:00:11",
                "Type: 0x0800",
                "FCS: recalculé",
              ],
            },
            {
              layer: 3,
              name: "IPv4",
              state: "active",
              fields: ["10.10.0.11 → 10.10.0.12", "TTL: 64"],
            },
          ],
          metrics: [
            { label: "Opération vSwitch-B", value: "Strip / Pop 802.1Q" },
            { label: "Saut L3 effectué", value: "Aucun (même VLAN 10)" },
          ],
        },
        {
          id: "p3-5-s4",
          badge: "CLOISONNEMENT BROADCAST L2",
          title: "Étanchéité stricte des domaines de diffusion (VLAN 10 ≠ VLAN 20)",
          description:
            "Que se passe-t-il lorsqu'une machine du VLAN 10 émet un broadcast Ethernet (FF:FF:FF:FF:FF:FF, tel qu'une requête ARP ou DHCP) ou lorsqu'un attaquant tente un empoisonnement ARP ?\n\nChaque VLAN constitue un domaine de diffusion L2 hermétiquement clos. Le broadcast tagué VID=10 est uniquement répliqué vers les ports Access appartenant au VLAN 10 et les Trunks autorisant le VLAN 10. Sur l'Hôte A comme sur l'Hôte B, ni VM-Admin-1 ni VM-Admin-2 (ports Access VLAN 20) ne reçoivent le moindre octet de cette diffusion : les deux réseaux virtuels sont aussi isolés en couche 2 que s'ils étaient câblés sur deux commutateurs physiquement distincts.",
          operations: [
            "Confinement strict des trames FF:FF:FF:FF:FF:FF aux seuls ports membres du VID=10",
            "Aucune fuite de trame vers les ports Access VLAN 20 (VM-Admin-1 et VM-Admin-2)",
            "Protection native contre le reniflage L2, le DHCP rogue et l'ARP spoofing inter-VLAN",
          ],
          active: [
            "vm-a-v10",
            "vsw-a",
            "tor-8021q",
            "vsw-b",
            "vm-b-v10",
            "vm-a-v20",
            "vm-b-v20",
            "lnk-acc-a10",
            "lnk-trunk-a",
            "lnk-trunk-b",
            "lnk-acc-b10",
          ],
          headers: [
            {
              layer: 2,
              name: "Isolation des tables FDB (IVL)",
              state: "active",
              fields: [
                "FDB(VLAN 10): VM-Prod-1, VM-Prod-2",
                "FDB(VLAN 20): VM-Admin-1, VM-Admin-2",
                "Intersection L2: ∅ (vide)",
              ],
            },
          ],
          metrics: [
            { label: "Domaines de broadcast", value: "2 (indépendants)" },
            { label: "Communication directe 10↔20", value: "Impossible en L2" },
          ],
        },
        {
          id: "p3-5-s5",
          badge: "ROUTAGE INTER-VLAN · COUCHE 3",
          title: "Passage obligatoire par un routeur L3 entre VLAN 20 et VLAN 10",
          description:
            "Comment le poste d'administration VM-Admin-1 (10.20.0.50, VLAN 20) peut-il alors ouvrir une session SSH légitime vers VM-Prod-2 (10.10.0.12, VLAN 10) ? Puisque les deux sous-réseaux diffèrent, il est obligatoire de monter à la couche 3 (Réseau) !\n\nVM-Admin-1 adresse sa trame à sa passerelle par défaut 10.20.0.1, portée par le Routeur/Pare-feu L3 (soit via sous-interfaces Trunk eth0.10 / eth0.20 dites « Router-on-a-Stick », soit via interfaces SVI d'un switch L3). La trame monte jusqu'au routeur avec VID=20. Le routeur retire l'en-tête L2, vérifie ses règles de pare-feu (ACL autorisant 22/TCP d'Admin vers Prod), décrémente le TTL IPv4 (64 → 63), forge une nouvelle trame L2 taguée VID=10 avec sa propre MAC source (.10.1) et l'achemine vers VM-Prod-2.",
          operations: [
            "Envoi par VM-Admin-1 vers sa passerelle 10.20.0.1 → tag VID=20 sur le Trunk jusqu'au Routeur L3",
            "Décapsulation L2 et inspection des ACL de sécurité L3/L4 (SSH 22/TCP autorisé)",
            "Routage IPv4 : décrémentation TTL (64 → 63) et consultation de la table ARP du VLAN 10",
            "Ré-encapsulation Ethernet avec VID=10 (Src MAC Routeur .10.1 → Dst MAC VM-Prod-2)",
          ],
          active: [
            "vm-a-v20",
            "vsw-a",
            "tor-8021q",
            "rtr-plat",
            "router-l3",
            "vsw-b",
            "vm-b-v10",
            "lnk-acc-a20",
            "lnk-trunk-a",
            "lnk-rtr-trunk",
            "lnk-trunk-b",
            "lnk-acc-b10",
            "lbl-rtr-intervlan",
          ],
          packet: {
            from: "router-l3",
            to: "vm-b-v10",
            label: "Routé L3 · VID 20 → VID 10",
            tone: "response",
            shape: "cube",
          },
          headers: [
            {
              layer: 2,
              name: "Ethernet + 802.1Q (sortie Routeur)",
              state: "modified",
              fields: [
                "Dst: 52:54:00:10:00:12 (VM-Prod-2)",
                "Src: 00:1b:21:aa:10:01 (SVI .10.1)",
                "TPID: 0x8100 | VID: 10 (ex-20 !)",
              ],
            },
            {
              layer: 3,
              name: "IPv4 (routé)",
              state: "modified",
              fields: [
                "Src: 10.20.0.50",
                "Dst: 10.10.0.12",
                "TTL: 63 (décrémenté !)",
              ],
            },
            {
              layer: 4,
              name: "TCP",
              state: "active",
              fields: ["Src Port: 54012", "Dst Port: 22 (SSH)", "[SYN]"],
            },
          ],
          metrics: [
            { label: "Transition VLAN", value: "VID 20 → Routeur L3 → VID 10" },
            { label: "Contrôle d'accès", value: "Filtrage ACL centralisé" },
          ],
        },
        {
          id: "p3-5-s6",
          badge: "LIMITES DES 12 BITS VID",
          title: "Arithmétique du champ VID (1 à 4 094) et plafond du Cloud public",
          description:
            "Examinons la limite mathématique de IEEE 802.1Q : le champ VID occupe exactement 12 bits dans le mot TCI, soit 2^12 = 4 096 combinaisons possibles (de 0x000 à 0xFFF).\n\nDeux valeurs extrêmes sont réservées par le standard :\n• VID = 0 (0x000) indique une trame priority-tagged (portant uniquement une priorité QoS PCP 802.1p sans appartenir à un VLAN explicite) ;\n• VID = 4095 (0xFFF) est strictement réservé à l'implémentation interne des équipements.\nIl reste donc très exactement 4 094 VLAN utilisables (identifiants 1 à 4094). Largement suffisant pour une entreprise ou un campus, ce plafond devient un mur infranchissable pour un fournisseur Cloud hébergeant des centaines de milliers de clients isolés — d'où l'invention des réseaux overlay VXLAN que nous étudions dans la leçon suivante !",
          tip: "Règle d'hygiène sécurité sur les Trunks : désactivez ou isolez toujours le VLAN 1 par défaut (Native VLAN non tagué) vers un VLAN inutilisé afin de parer les attaques de double étiquetage (VLAN Hopping / QinQ spoofing).",
          operations: [
            "Calcul de capacité : 2^12 = 4 096 valeurs − 2 réservées (0 et 4095) = 4 094 VLAN valides",
            "Extension opérateur IEEE 802.1ad (QinQ, TPID 0x88A8) : empilement d'un S-Tag et d'un C-Tag",
            "Limitation structurelle : tables MAC des switchs physiques + blocage Spanning Tree (STP)",
          ],
          active: [
            "hostA-plat",
            "hostB-plat",
            "tor-8021q",
            "router-l3",
            "lbl-tag-8021q",
            "lbl-rtr-intervlan",
          ],
          headers: [
            {
              layer: 2,
              name: "Structure binaire 802.1Q (32 bits)",
              state: "active",
              fields: [
                "TPID [16b]: 0x8100",
                "PCP [3b]: 0..7 (QoS)",
                "DEI [1b]: 0..1",
                "VID [12b]: 1..4094 (0 & 4095 réservés)",
              ],
            },
          ],
          metrics: [
            { label: "VLAN utilisables", value: "4 094 max (12 bits)" },
            { label: "Solution Cloud massif", value: "VXLAN (24 bits = 16,7 M)" },
          ],
        },
      ],
    },

    // =========================================================================
    // LEÇON 3.6 — RÉSEAUX OVERLAY : VXLAN (RFC 7348)
    // =========================================================================
    {
      slug: "reseaux-overlay-vxlan",
      number: "3.6",
      title: "Réseaux overlay : VXLAN (RFC 7348)",
      subtitle:
        "Étendre des réseaux virtuels L2 par-dessus une fabrique routée Spine-Leaf L3 grâce aux VTEP et à la double encapsulation MAC-in-UDP (port 4789).",
      durationMinutes: 18,
      level: "Avancé",
      osiFocus: "L2 dans UDP L4 (4789)",
      sceneKey: "p3-6",
      stepDurationMs: 6500,
      objectives: [
        "Expliquer pourquoi les grands datacenters remplacent le L2/Spanning Tree global par un underlay Spine-Leaf routé en L3",
        "Décomposer la double encapsulation VXLAN : trame L2 interne, en-tête VXLAN (8o, VNI 24 bits), UDP (4789) et IPv4 externe",
        "Comprendre comment le hachage du port source UDP externe permet l'équilibrage ECMP sur les liens Spine-Leaf",
        "Calculer précisément le surcoût de +50 octets et dimensionner le MTU underlay (>= 1550 / Jumbo Frames)",
      ],
      steps: [
        {
          id: "p3-6-s1",
          badge: "UNDERLAY L3 VS OVERLAY L2",
          title: "Pourquoi VXLAN ? Dépasser les 4 094 VLAN et Spanning Tree",
          description:
            "Dans un datacenter Cloud massif, étendre des VLAN L2 d'un bout à l'autre des baies pose trois problèmes majeurs : le plafond des 4 094 identifiants 802.1Q, la saturation des tables MAC matérielles des commutateurs centraux, et le protocole Spanning Tree (STP) qui désactive la moitié des liens redondants pour éviter les boucles L2 !\n\nL'architecture moderne découple donc le réseau en deux plans :\n• L'Underlay (dessous) est une fabrique physique Spine-Leaf purement routée en IP couche 3, exploitant tous les liens en parallèle grâce au routage à coût égal ECMP ;\n• L'Overlay (dessus) crée des tunnels virtuels de couche 2 à la demande entre hyperviseurs grâce au protocole VXLAN (RFC 7348). Les extrémités du tunnel sont appelées VTEP (VXLAN Tunnel Endpoints), ici VTEP-A (172.16.10.1) et VTEP-B (172.16.20.2).",
          operations: [
            "Architecture Underlay : routage IP L3 pur entre Leaf-1 (Rack 1), Spine L3 et Leaf-2 (Rack 2)",
            "Instanciation des interfaces tunnel VTEP sur chaque hyperviseur (vxlan0 : 172.16.10.1 et .20.2)",
            "Association du réseau virtuel client au segment VXLAN VNI 5001 (10.10.1.0/24)",
          ],
          active: [
            "hostA-plat",
            "hostB-plat",
            "leaf1-plat",
            "leaf2-plat",
            "spine-plat",
            "vm1",
            "vtep-a",
            "vm2",
            "vtep-b",
            "leaf1",
            "leaf2",
            "spine-core",
            "lnk-vxlan-overlay",
          ],
          headers: [
            {
              layer: 3,
              name: "Plan Underlay (Physique L3)",
              state: "active",
              fields: [
                "VTEP-A: 172.16.10.1/24 (Rack 1)",
                "VTEP-B: 172.16.20.2/24 (Rack 2)",
                "Fabrique: Spine-Leaf ECMP",
              ],
            },
            {
              layer: 2,
              name: "Plan Overlay (Virtuel L2)",
              state: "active",
              fields: [
                "Segment: VNI 5001",
                "Sous-réseau VM: 10.10.1.0/24",
                "VM-1 (.1.5) ↔ VM-2 (.1.9)",
              ],
            },
          ],
          metrics: [
            { label: "Capacité VXLAN", value: "16 777 216 segments (24b)" },
            { label: "Topologie physique", value: "Spine-Leaf L3 (sans STP)" },
          ],
        },
        {
          id: "p3-6-s2",
          badge: "ÉTAPE 1 · TRAME INTERNE VM",
          title: "1. Trame Ethernet interne émise par VM-1",
          description:
            "Suivons pas à pas la double encapsulation d'un paquet entre VM-1 (10.10.1.5, hébergée dans la baie 1 sur l'Hôte A) et VM-2 (10.10.1.9, hébergée dans la baie 2 sur l'Hôte B). Pour les deux machines virtuelles, elles semblent branchées sur le même switch local 10.10.1.0/24 !\n\nVM-1 construit une trame Ethernet II strictement ordinaire (sans aucun savoir sur VXLAN ni sur le réseau 172.16.x.x) : Src MAC = 52:54:00:01:05:a1, Dst MAC = 52:54:00:02:09:b2, transportant le paquet IPv4 interne 10.10.1.5 → 10.10.1.9 et son segment TCP. Cette trame « interne » (Inner Frame) sort de la vNIC de VM-1 et entre dans le commutateur virtuel / VTEP-A de l'Hôte A.",
          operations: [
            "Émission par VM-1 d'une trame L2 classique vers MAC VM-2 (52:54:00:02:09:b2)",
            "Aucun champ d'encapsulation présent dans l'OS invité (transparence totale)",
            "Interception de la trame sur le pont virtuel associé au segment VNI 5001 par VTEP-A",
          ],
          active: ["hostA-plat", "vm1", "vtep-a", "lnk-vm1-vtepa", "lbl-vm1-inner"],
          packet: {
            from: "vm1",
            to: "vtep-a",
            label: "Trame L2 interne (.1.5 → .1.9)",
            tone: "request",
            shape: "cube",
          },
          headers: [
            {
              layer: 2,
              name: "Ethernet II (Interne)",
              state: "added",
              fields: [
                "Dst: 52:54:00:02:09:b2 (VM-2)",
                "Src: 52:54:00:01:05:a1 (VM-1)",
                "Type: 0x0800",
              ],
            },
            {
              layer: 3,
              name: "IPv4 (Interne)",
              state: "added",
              fields: [
                "Src: 10.10.1.5",
                "Dst: 10.10.1.9",
                "TTL: 64",
                "Proto: 6 (TCP)",
              ],
            },
            {
              layer: 4,
              name: "TCP (Interne)",
              state: "added",
              fields: ["Src Port: 48320", "Dst Port: 8080", "[PSH, ACK]"],
            },
          ],
          metrics: [
            { label: "Taille PDU interne", value: "1500 o IP (1514 o Eth sans FCS)" },
            { label: "Couche visible VM", value: "LAN virtuel 10.10.1.0/24" },
          ],
        },
        {
          id: "p3-6-s3",
          badge: "ÉTAPE 2 · EN-TÊTE VXLAN (8 OCTETS)",
          title: "2. Encapsulation VXLAN : ajout du VNI sur 24 bits",
          description:
            "VTEP-A consulte sa table de correspondance (alimentée soit par le plan de contrôle BGP EVPN moderne, soit par apprentissage multicast) et découvre que la MAC 52:54:00:02:09:b2 du segment 5001 se trouve derrière le VTEP distant 172.16.20.2.\n\nPremière opération d'encapsulation : VTEP-A retire le FCS éventuel de la trame interne et préfixe l'en-tête VXLAN de 8 octets défini par la RFC 7348 :\n• Flags (8 bits) = 0x08 (seul le 5e bit 'I' vaut 1 pour certifier un VNI valide, les autres valent 0) ;\n• Reserved (24 bits) = 0x000000 ;\n• VNI — VXLAN Network Identifier (24 bits) = 5001 (de 0 à 16 777 215 !) ;\n• Reserved (8 bits) = 0x00.",
          operations: [
            "Lookup table FDB distante VTEP-A : (VNI 5001, MAC 52:54:00:02:09:b2) → VTEP 172.16.20.2",
            "Préfixage de l'en-tête VXLAN (8 octets) devant l'en-tête Ethernet II interne",
            "Positionnement Flags = 0x08 (bit I=1) et VNI 24 bits = 5001 (0x001389)",
          ],
          active: ["vtep-a", "lbl-vtepa-encap"],
          headers: [
            {
              layer: 0,
              name: "VXLAN (RFC 7348 · 8 octets)",
              state: "added",
              fields: [
                "Flags [8b]: 0x08 (I=1)",
                "Reserved [24b]: 0x000000",
                "VNI [24b]: 5001 (0..16 777 215)",
                "Reserved [8b]: 0x00",
              ],
            },
            {
              layer: 2,
              name: "Ethernet II (Interne)",
              state: "active",
              fields: ["52:54:00:01:05:a1 → 52:54:00:02:09:b2"],
            },
            {
              layer: 3,
              name: "IPv4 + TCP (Interne)",
              state: "active",
              fields: ["10.10.1.5:48320 → 10.10.1.9:8080"],
            },
          ],
          metrics: [
            { label: "En-tête VXLAN", value: "+8 octets" },
            { label: "Identifiant VNI", value: "5001 (sur 24 bits)" },
          ],
        },
        {
          id: "p3-6-s4",
          badge: "ÉTAPE 3 · UDP EXTERNE (PORT 4789)",
          title: "3. Encapsulation UDP externe : port 4789 et hachage ECMP",
          description:
            "Pourquoi encapsuler VXLAN dans de l'UDP (couche 4) plutôt que directement dans IP ? L'astuce d'ingénierie est redoutable d'efficacité : les commutateurs matériels Spine-Leaf équilibrent les flux sur leurs multiples liens parallèles (ECMP) en calculant un hachage sur le quintuplet (Src IP, Dst IP, Proto, Src Port, Dst Port) externe.\n\nSi le port source externe était fixe entre VTEP-A et VTEP-B, toutes les VM de l'Hôte A parlant à l'Hôte B emprunteraient un seul et même câble Spine ! VTEP-A ajoute donc un en-tête UDP externe de 8 octets dont :\n• le Dst Port vaut obligatoirement 4789 (port officiel attribué par l'IANA à VXLAN) ;\n• le Src Port éphémère (ex. 54912, dans la plage 49152–65535) est calculé par hachage des en-têtes L2/L3/L4 de la trame interne de VM-1, garantissant à la fois la répartition ECMP inter-flux et le maintien de l'ordre des paquets d'une même connexion TCP !",
          tip: "Conformément à la RFC 7348, le champ UDP Checksum externe est généralement mis à 0x0000 en IPv4 pour économiser du CPU sur les VTEP, l'intégrité étant déjà protégée par le FCS Ethernet externe et le checksum TCP interne.",
          operations: [
            "Calcul d'un condensat (hash) sur le flux interne (MAC/IP/Ports de VM-1 → VM-2) → Src Port 54912",
            "Ajout de l'en-tête UDP externe (8 octets) avec Dst Port = 4789 (IANA VXLAN)",
            "Mise à zéro optionnelle du Checksum UDP externe (0x0000) selon RFC 7348",
          ],
          active: ["vtep-a", "lbl-vtepa-encap", "lbl-spine-ecmp"],
          headers: [
            {
              layer: 0,
              name: "UDP Externe (8 octets)",
              state: "added",
              fields: [
                "Src Port: 54912 (Hash flux interne !)",
                "Dst Port: 4789 (IANA VXLAN)",
                "Length: 1530 o",
                "Checksum: 0x0000",
              ],
            },
            {
              layer: 0,
              name: "VXLAN (8 octets)",
              state: "active",
              fields: ["Flags: I=1", "VNI: 5001"],
            },
            {
              layer: 2,
              name: "Trame Ethernet Interne",
              state: "active",
              fields: ["MAC VM-1 → MAC VM-2", "IP 10.10.1.5 → 10.10.1.9"],
            },
          ],
          metrics: [
            { label: "Port officiel IANA", value: "UDP 4789" },
            { label: "Astuce Src Port", value: "Entropie ECMP Spine-Leaf" },
          ],
        },
        {
          id: "p3-6-s5",
          badge: "ÉTAPE 4 · IPV4 EXTERNE & MTU 1550",
          title: "4. En-têtes IPv4 + Ethernet externes et impératif du MTU (>= 1550)",
          description:
            "Pour être routé à travers le datacenter, le datagramme UDP est enfin enveloppé par le noyau de l'Hôte A dans un paquet IPv4 externe de 20 octets (Src IP = 172.16.10.1 VTEP-A, Dst IP = 172.16.20.2 VTEP-B, Protocol = 17 UDP) puis dans une trame Ethernet II externe de 14 octets adressée à la passerelle du rack (Leaf-1).\n\nFaisons l'addition exacte du surcoût d'encapsulation :\n14 o (Ethernet interne sans FCS) + 8 o (VXLAN) + 8 o (UDP externe) + 20 o (IPv4 externe) = +50 octets au-dessus du paquet IP interne de 1500 octets (voire +54 octets avec un VLAN 802.1Q externe) ! Si le réseau physique Underlay était laissé au MTU standard de 1500 octets, chaque paquet de 1500 o émis par une VM produirait un paquet IP externe de 1550 octets, provoquant rejet (DF=1) ou fragmentation désastreuse ! Tout réseau Underlay VXLAN DOIT donc être configuré avec un MTU >= 1550 octets (en pratique Jumbo Frames MTU 9000).",
          operations: [
            "Ajout de l'en-tête IPv4 externe (20 o) : 172.16.10.1 (VTEP-A) → 172.16.20.2 (VTEP-B), Proto=17",
            "Ajout de l'en-tête Ethernet II externe (14 o) vers l'adresse MAC du routeur Leaf-1",
            "Vérification du MTU Underlay : 1500 (IP interne) + 50 (overhead VXLAN) = 1550 octets requis",
          ],
          active: [
            "vtep-a",
            "leaf1",
            "lnk-vtepa-leaf1",
            "lbl-vtepa-encap",
            "lbl-mtu-jumbo",
          ],
          packet: {
            from: "vtep-a",
            to: "leaf1",
            label: "IP ext .10.1→.20.2 (1550 o)",
            tone: "encap",
            shape: "cube",
          },
          headers: [
            {
              layer: 0,
              name: "Ethernet + IPv4 Externe (+34 o)",
              state: "added",
              fields: [
                "Eth Dst: MAC Leaf-1",
                "IP Src: 172.16.10.1 (VTEP-A)",
                "IP Dst: 172.16.20.2 (VTEP-B)",
                "Proto: 17 (UDP) | DF: 1",
              ],
            },
            {
              layer: 0,
              name: "UDP + VXLAN (+16 o)",
              state: "active",
              fields: ["UDP 54912 → 4789", "VNI: 5001"],
            },
            {
              layer: 2,
              name: "Eth + IPv4 + TCP Interne",
              state: "active",
              fields: [
                "MAC VM-1 → VM-2",
                "IP 10.10.1.5 → 10.10.1.9 (1500 o)",
              ],
            },
          ],
          metrics: [
            { label: "Surcoût total VXLAN", value: "+50 octets (+54 avec 802.1Q)" },
            { label: "MTU Underlay requis", value: ">= 1550 o (Jumbo 9000)" },
          ],
        },
        {
          id: "p3-6-s6",
          badge: "ÉTAPE 5 · TRANSIT SPINE-LEAF L3",
          title: "5. Routage L3 pur à travers la fabrique Spine-Leaf",
          description:
            "Le paquet VXLAN traverse maintenant le cœur du datacenter : Leaf-1 → Spine L3 → Leaf-2. Observez la beauté architecturale de ce découplage : aucun routeur Leaf ou Spine n'ouvre l'en-tête VXLAN ni ne connaît les adresses MAC ou IP (10.10.1.x) des dizaines de milliers de machines virtuelles hébergées !\n\nLes tables de routage matérielles des Spine restent minuscules et ultra-rapides : elles ne contiennent que les préfixes IP des racks de serveurs (172.16.10.0/24, 172.16.20.0/24, annoncés en OSPF ou eBGP). À chaque saut L3, seule l'enveloppe Ethernet externe change et le TTL externe décrémente, tandis que la trame interne de VM-1 voyage encapsulée comme une simple charge utile UDP.",
          operations: [
            "Routage IP sur Leaf-1 vers un commutateur Spine choisi par hachage ECMP (Src Port 54912)",
            "Routage IP sur Spine L3 vers Leaf-2 (préfixe 172.16.20.0/24), décrémentation du seul TTL externe",
            "Ignorance totale des MAC/IP clientes par les ASIC du cœur de réseau physique",
          ],
          active: [
            "leaf1",
            "spine-core",
            "leaf2",
            "vtep-a",
            "vtep-b",
            "lnk-leaf1-spine",
            "lnk-spine-leaf2",
            "lnk-leaf2-vtepb",
            "lnk-vxlan-overlay",
            "lbl-spine-ecmp",
          ],
          packet: {
            from: "vtep-a",
            to: "vtep-b",
            label: "VXLAN VNI 5001 · UDP :4789",
            tone: "encap",
            shape: "cube",
          },
          headers: [
            {
              layer: 0,
              name: "IPv4 Externe (en transit L3)",
              state: "modified",
              fields: [
                "Src: 172.16.10.1",
                "Dst: 172.16.20.2",
                "TTL ext: 64 → 62",
              ],
            },
            {
              layer: 0,
              name: "UDP :4789 + VXLAN",
              state: "active",
              fields: ["Src Port: 54912", "Dst Port: 4789", "VNI: 5001"],
            },
            {
              layer: 3,
              name: "IPv4 Interne (intact !)",
              state: "active",
              fields: [
                "10.10.1.5 → 10.10.1.9",
                "TTL interne: toujours 64 !",
              ],
            },
          ],
          metrics: [
            { label: "Tables Spine L3", value: "IP des VTEP uniquement" },
            { label: "TTL IPv4 interne", value: "64 (inchangé)" },
          ],
        },
        {
          id: "p3-6-s7",
          badge: "ÉTAPE 6 · DÉCAPSULATION VTEP-B",
          title: "6. Décapsulation par VTEP-B et remise intacte à VM-2",
          description:
            "Leaf-2 remet enfin le paquet à l'Hôte B (172.16.20.2). Voyant un datagramme UDP à destination du port local 4789, la pile noyau de l'Hôte B le transmet directement à son module VTEP-B.\n\nVTEP-B vérifie la validité du drapeau I=1, extrait l'identifiant VNI = 5001, retire d'un coup les 50 octets d'encapsulation externe (Ethernet ext + IPv4 ext + UDP ext + VXLAN), mémorise que la MAC source de VM-1 est joignable via le VTEP 172.16.10.1 pour les paquets retour, et commute la trame Ethernet interne dans le pont virtuel local associé au VNI 5001. VM-2 reçoit exactement la trame L2 émise par VM-1 à l'étape 1, avec un TTL interne égal à 64, comme si un simple fil de brassage les reliait !",
          tip: "En datacenter moderne, pour éviter d'inonder le réseau de trafic ARP broadcast dans les tunnels, on couple VXLAN au plan de contrôle MP-BGP EVPN (RFC 7432 / 8365) : dès qu'une VM démarre, son VTEP annonce directement son couple (MAC, IP) en BGP à tous les autres VTEP !",
          operations: [
            "Réception sur le socket noyau UDP :4789 de VTEP-B (172.16.20.2)",
            "Retrait des en-têtes Ethernet externe, IPv4 externe, UDP externe et VXLAN (-50 octets)",
            "Validation de l'appartenance au segment VNI 5001 et apprentissage retour (MAC VM-1 → 172.16.10.1)",
            "Livraison de la trame Ethernet II interne strictement intacte à la vNIC de VM-2",
          ],
          active: [
            "hostB-plat",
            "vtep-b",
            "vm2",
            "lnk-vtepb-vm2",
            "lnk-vxlan-overlay",
            "lbl-vm2-outer",
          ],
          packet: {
            from: "vtep-b",
            to: "vm2",
            label: "Trame L2 interne intacte",
            tone: "response",
            shape: "cube",
          },
          headers: [
            {
              layer: 0,
              name: "Enveloppe externe + VXLAN",
              state: "removed",
              fields: ["IPv4 ext + UDP :4789 + VXLAN (VNI 5001) retirés par VTEP-B"],
            },
            {
              layer: 2,
              name: "Ethernet II (Interne restituée)",
              state: "active",
              fields: [
                "Dst: 52:54:00:02:09:b2 (VM-2)",
                "Src: 52:54:00:01:05:a1 (VM-1)",
                "Type: 0x0800",
              ],
            },
            {
              layer: 3,
              name: "IPv4 (Interne intacte)",
              state: "active",
              fields: ["Src: 10.10.1.5", "Dst: 10.10.1.9", "TTL: 64"],
            },
            {
              layer: 4,
              name: "TCP (Interne)",
              state: "active",
              fields: ["48320 → 8080", "[PSH, ACK]"],
            },
          ],
          metrics: [
            { label: "VNI vérifié", value: "5001 → Pont local VM-2" },
            { label: "Évolution standard", value: "Geneve (RFC 8926, UDP 6081)" },
          ],
        },
      ],
    },

    // =========================================================================
    // LEÇON 3.7 — INTRODUCTION AUX CNI KUBERNETES
    // =========================================================================
    {
      slug: "cni-kubernetes",
      number: "3.7",
      title: "Introduction aux CNI Kubernetes",
      subtitle:
        "Du modèle IP-par-Pod sans NAT aux plugins CNI (Calico, Cilium, Flannel) et à l'équilibrage virtuel L4 des Services ClusterIP.",
      durationMinutes: 16,
      level: "Avancé",
      osiFocus: "Couches 2, 3 & 4",
      sceneKey: "p3-7",
      stepDurationMs: 6200,
      objectives: [
        "Énoncer les exigences du modèle réseau plat de Kubernetes (une IP routable par Pod, zéro NAT inter-Pods)",
        "Décrire l'exécution d'un plugin CNI (ADD/DEL) et l'allocation de sous-réseaux par nœud via IPAM",
        "Comparer l'acheminement inter-nœuds par routage BGP natif (Calico) et par overlay VXLAN/Geneve (Flannel, Cilium)",
        "Expliquer comment un Service ClusterIP équilibre le trafic en couche 4 via kube-proxy ou eBPF",
      ],
      steps: [
        {
          id: "p3-7-s1",
          badge: "MODÈLE PLAT · IP PAR POD",
          title: "Le contrat réseau Kubernetes et le conteneur sandbox (pause)",
          description:
            "Pourquoi Kubernetes n'utilise-t-il pas le modèle Docker par défaut (-p 8080:80 avec SNAT/DNAT sur chaque machine) ? Dans un cluster de 500 nœuds orchestrant 15 000 microservices, gérer les collisions de ports sur les IP des hôtes et masquer les IP sources derrière du NAT casserait la découverte de services et les politiques de sécurité.\n\nKubernetes impose donc un modèle réseau plat (« IP-per-Pod ») régi par trois axiomes :\n1) L'unité d'adressage est le Pod : au démarrage d'un Pod, le runtime (containerd) lance d'abord un minuscule conteneur d'infrastructure (« pause » / sandbox) qui détient le network namespace partagé par tous les conteneurs du Pod (qui dialoguent entre eux sur localhost) ;\n2) Chaque Pod possède sa propre adresse IP unique dans le cluster ;\n3) Tout Pod peut joindre n'importe quel autre Pod sur n'importe quel nœud directement par son IP Pod, SANS NAT !",
          operations: [
            "Création du conteneur sandbox (pause) détenant le netns unique du Pod",
            "Partage de lo (127.0.0.1) et de eth0 entre le conteneur applicatif et ses sidecars",
            "Interdiction du SNAT lors des communications Est-Ouest entre deux Pods du cluster",
          ],
          active: [
            "node1-plat",
            "node2-plat",
            "pod-front",
            "pod-api",
            "lbl-node1-cidr",
          ],
          headers: [
            {
              layer: 3,
              name: "Axiomes Réseau Kubernetes",
              state: "active",
              fields: [
                "1 Pod = 1 netns = 1 IP unique",
                "Pod A → Pod B sans SNAT",
                "Node → Pod local sans SNAT",
              ],
            },
          ],
          metrics: [
            { label: "Unité réseau", value: "Pod (netns partagé)" },
            { label: "Exigence inter-Pods", value: "Routable sans NAT" },
          ],
        },
        {
          id: "p3-7-s2",
          badge: "SPECIFICATION CNI & IPAM",
          title: "Exécution du plugin CNI (ADD) et allocation IPAM par nœud",
          description:
            "Kubernetes ne code lui-même ni VXLAN ni BGP : il délègue le câblage à un binaire externe respectant le standard CNCF CNI (Container Network Interface, configuré dans /etc/cni/net.d/). Dès que containerd crée le netns d'un Pod, il invoque le binaire CNI avec la commande CNI_COMMAND=ADD et le chemin /var/run/netns/cni-xxxx.\n\nLe plugin CNI exécute alors deux tâches :\n• Il appelle son module IPAM (IP Address Management), qui puise dans le sous-réseau dédié au nœud : ici Node-1 gère 10.244.1.0/24 (et attribue 10.244.1.14 à Pod-Front) tandis que Node-2 gère 10.244.2.0/24 (et attribue 10.244.2.21 à Pod-API) ;\n• Il câble eth0 dans le Pod vers le noyau du nœud via une paire veth (ou un point d'attache noyau tcx / netkit avec Cilium eBPF) et programme la route locale.",
          operations: [
            "Invocation par containerd : CNI_COMMAND=ADD CNI_NETNS=/var/run/netns/cni-8f2a",
            "Allocation IPAM : 10.244.1.14/32 (ou /24) sur Node-1, 10.244.2.21 sur Node-2",
            "Création de l'interface eth0 du Pod et raccordement veth / eBPF au noyau du nœud",
            "Retour d'un document JSON normalisé CNI à kubelet décrivant l'IP et les routes créées",
          ],
          active: [
            "node1-plat",
            "node2-plat",
            "pod-front",
            "cni-node1",
            "pod-api",
            "cni-node2",
            "lnk-pod1-cni1",
            "lnk-cni2-pod2",
            "lbl-ipam-n1",
          ],
          headers: [
            {
              layer: 3,
              name: "Plan IPAM du Cluster (10.244.0.0/16)",
              state: "added",
              fields: [
                "PodCIDR Node-1: 10.244.1.0/24 → Pod-Front .1.14",
                "PodCIDR Node-2: 10.244.2.0/24 → Pod-API .2.21",
              ],
            },
          ],
          metrics: [
            { label: "Standard CNCF", value: "CNI (ADD / DEL / CHECK)" },
            { label: "Allocation IP", value: "IPAM par tranche Node CIDR" },
          ],
        },
        {
          id: "p3-7-s3",
          badge: "SERVICE CLUSTERIP · DNAT L4",
          title: "Résolution d'un Service ClusterIP et équilibrage en Couche 4",
          description:
            "En pratique, Pod-Front n'appelle jamais l'adresse 10.244.2.21 en dur, car Pod-API peut être détruit et recréé ailleurs avec une nouvelle IP à tout instant ! Kubernetes fournit l'objet Service (ici api-svc), doté d'un nom CoreDNS stable et d'une adresse IP virtuelle immuable : ClusterIP = 10.96.42.10:80.\n\nAttention : aucune carte réseau dans le cluster ne porte réellement l'IP 10.96.42.10 ! C'est une IP purement virtuelle programmée dans le noyau de chaque nœud par kube-proxy (en mode iptables ou IPVS) ou directement en eBPF par Cilium. Dès que Pod-Front émet un segment TCP SYN vers 10.96.42.10:80, le programme eBPF / Netfilter de Node-1 intercepte l'appel, choisit aléatoirement ou en round-robin un Pod sain dans les EndpointSlices (ici 10.244.2.21:8080) et applique un DNAT sur la destination tout en préservant Src IP = 10.244.1.14 !",
          tip: "Avec Cilium en mode kube-proxy replacement, la réécriture ClusterIP → IP Pod a lieu dès l'appel système connect() sur le socket grâce à un programme cgroup/connect4 eBPF : le paquet naît directement avec Dst IP = 10.244.2.21 sans même subir de DNAT paquet par paquet !",
          operations: [
            "Résolution CoreDNS par Pod-Front : api-svc.default.svc.cluster.local → 10.96.42.10",
            "Émission TCP SYN : 10.244.1.14:41900 → VIP 10.96.42.10:80",
            "Interception L4 sur Node-1 (eBPF / IPVS) et sélection de l'Endpoint sain 10.244.2.21:8080",
            "Traduction DNAT : Dst 10.96.42.10:80 → 10.244.2.21:8080 (Src IP 10.244.1.14 conservée !)",
          ],
          active: [
            "pod-front",
            "cni-node1",
            "svc-plat",
            "svc-clusterip",
            "cni-node2",
            "lnk-pod1-cni1",
            "lnk-cni1-svc",
            "lnk-svc-cni2",
            "lbl-svc-vip",
          ],
          packet: {
            from: "pod-front",
            to: "cni-node1",
            label: "SYN → VIP 10.96.42.10:80",
            tone: "request",
            shape: "dot",
          },
          headers: [
            {
              layer: 3,
              name: "IPv4 (après traduction Service L4)",
              state: "modified",
              fields: [
                "Src: 10.244.1.14 (Pod-Front préservé !)",
                "Dst: 10.244.2.21 (ex-VIP 10.96.42.10)",
                "TTL: 63",
              ],
            },
            {
              layer: 4,
              name: "TCP (TargetPort traduit)",
              state: "modified",
              fields: [
                "Src Port: 41900",
                "Dst Port: 8080 (ex-80)",
                "Flags: [SYN]",
              ],
            },
          ],
          metrics: [
            { label: "ClusterIP (virtuel)", value: "10.96.42.10:80" },
            { label: "Endpoint choisi", value: "10.244.2.21:8080" },
          ],
        },
        {
          id: "p3-7-s4",
          badge: "TRANSIT INTER-NŒUDS · BGP VS OVERLAY",
          title: "Acheminement de Node-1 vers Node-2 : BGP natif ou Overlay",
          description:
            "Le noyau de Node-1 (192.168.10.21) doit maintenant acheminer ce paquet destiné à 10.244.2.21 vers Node-2 (192.168.10.22). Les plugins CNI emploient ici deux grandes stratégies d'architecture :\n\n• Mode Routage Natif L3 / BGP (ex. Calico BGP, Cilium Native Routing) : un démon BGP (BIRD / FRR) sur chaque nœud annonce « 10.244.2.0/24 est joignable via 192.168.10.22 ». Node-1 envoie alors directement le paquet IP du Pod sur le réseau physique avec la MAC de Node-2 : 0 octet d'encapsulation, MTU maximal, performances optimales !\n• Mode Overlay Encapsulé (ex. Flannel VXLAN, Cilium Geneve UDP/6081) : lorsque le réseau cloud sous-jacent refuse les routes Pod personnalisées, l'agent CNI encapsule le paquet dans un tunnel UDP (VXLAN ou Geneve) entre 192.168.10.21 et 192.168.10.22.",
          operations: [
            "Option A — Routage natif BGP : route noyau 10.244.2.0/24 via 192.168.10.22 (0 octet d'overhead)",
            "Option B — Overlay VXLAN / Geneve (:6081) : encapsulation UDP entre les IP des deux nœuds",
            "Traversée du réseau physique du cluster de Node-1 (.10.21) jusqu'à Node-2 (.10.22)",
          ],
          active: [
            "cni-node1",
            "fabric-plat",
            "k8s-fabric",
            "cni-node2",
            "lnk-cni1-fabric",
            "lnk-fabric-cni2",
            "lbl-bgp-vs-vxlan",
          ],
          packet: {
            from: "cni-node1",
            to: "cni-node2",
            label: "BGP L3 ou Geneve :6081",
            tone: "encap",
            shape: "cube",
          },
          headers: [
            {
              layer: 2,
              name: "Mode BGP Natif (Ethernet Node-1 → Node-2)",
              state: "active",
              fields: [
                "Eth Dst: MAC Node-2 (192.168.10.22)",
                "Eth Src: MAC Node-1 (192.168.10.21)",
                "Overhead: 0 octet !",
              ],
            },
            {
              layer: 3,
              name: "IPv4 Pod (transmis tel quel en BGP)",
              state: "active",
              fields: [
                "Src: 10.244.1.14",
                "Dst: 10.244.2.21",
                "TTL: 63",
              ],
            },
            {
              layer: 0,
              name: "Alternative Overlay (Geneve UDP :6081)",
              state: "active",
              fields: [
                "IP ext: .10.21 → .10.22",
                "UDP Dst: 6081 + TLV métadonnées sécurité",
              ],
            },
          ],
          metrics: [
            { label: "Surcoût BGP L3", value: "0 octet (vitesse ligne)" },
            { label: "Surcoût VXLAN/Geneve", value: "+50 octets (+TLV)" },
          ],
        },
        {
          id: "p3-7-s5",
          badge: "LIVRAISON & NETWORKPOLICY",
          title: "Réception par Pod-API avec identité source préservée",
          description:
            "À l'arrivée sur Node-2, l'agent CNI (après décapsulation éventuelle si un overlay est actif) consulte sa table de routage ou sa carte eBPF locale pour 10.244.2.21 et injecte immédiatement le paquet dans le netns de Pod-API.\n\nObservez l'avantage décisif de l'absence de SNAT inter-Pods : Pod-API reçoit un paquet dont l'adresse IP source est authentiquement 10.244.1.14 (celle de Pod-Front, et non celle de Node-1) ! L'agent CNI sur Node-2 peut donc appliquer des objets Kubernetes NetworkPolicy ultra-précis (pare-feu distribué L3/L4, voire L7 HTTP/gRPC avec Cilium) du type : « Autoriser vers Pod-API :8080 uniquement les Pods porteurs du label app=frontend ».",
          operations: [
            "Vérification des règles NetworkPolicy entrantes (Ingress) par le filtre eBPF / nftables de Node-2",
            "Validation de l'identité source 10.244.1.14 (associée aux labels de Pod-Front)",
            "Livraison du segment TCP SYN sur le socket 0.0.0.0:8080 à l'intérieur de Pod-API",
          ],
          active: [
            "node2-plat",
            "cni-node2",
            "pod-api",
            "lnk-cni2-pod2",
            "lbl-ipam-n2",
          ],
          packet: {
            from: "cni-node2",
            to: "pod-api",
            label: "Livré : Src 10.244.1.14 → :8080",
            tone: "request",
            shape: "cube",
          },
          headers: [
            {
              layer: 2,
              name: "Ethernet II (eth0 Pod-API)",
              state: "modified",
              fields: ["Dst: MAC Pod-API", "Type: 0x0800"],
            },
            {
              layer: 3,
              name: "IPv4 (Src IP authentique)",
              state: "active",
              fields: [
                "Src: 10.244.1.14 (Pod-Front)",
                "Dst: 10.244.2.21 (Pod-API)",
                "TTL: 62",
              ],
            },
            {
              layer: 4,
              name: "TCP",
              state: "active",
              fields: [
                "Src Port: 41900",
                "Dst Port: 8080",
                "NetworkPolicy: ALLOW",
              ],
            },
          ],
          metrics: [
            { label: "Src IP vue par Pod-API", value: "10.244.1.14 (vraie IP Pod)" },
            { label: "Sécurité Zero-Trust", value: "NetworkPolicy L3/L4/L7" },
          ],
        },
        {
          id: "p3-7-s6",
          badge: "PANORAMA DES CNI EN PRODUCTION",
          title: "Retour symétrique et choix entre Flannel, Calico et Cilium",
          description:
            "Lorsque Pod-API répond vers 10.244.1.14:41900, le paquet traverse le réseau en sens inverse jusqu'à Node-1. Avant d'entrer dans Pod-Front, la table d'état eBPF / conntrack de Node-1 rétablit automatiquement Src IP = 10.96.42.10 et Src Port = 80 afin que la pile TCP de Pod-Front reconnaisse la réponse de son Service !\n\nEn ingénierie Kubernetes, trois plugins CNI dominent l'écosystème :\n• Flannel : minimaliste et léger (overlay VXLAN simple), idéal en lab ou petits clusters mais dépourvu de moteur NetworkPolicy natif ;\n• Calico : référence historique du routage BGP L3 natif et des politiques de sécurité fines L3/L4 ;\n• Cilium : architecture de nouvelle génération propulsée par eBPF directement dans le noyau Linux, remplaçant avantageusement kube-proxy (tables de hachage O(1) au lieu de milliers de règles iptables séquentielles) avec observabilité temps réel Hubble et chiffrement transparent WireGuard.",
          operations: [
            "Retour direct 10.244.2.21:8080 → 10.244.1.14:41900 jusqu'à Node-1",
            "Traduction inverse sur Node-1 : Src 10.244.2.21:8080 → 10.96.42.10:80 pour le socket client",
            "Choix architectural : Flannel (VXLAN simple), Calico (BGP + ACL), Cilium (eBPF O(1) + L7 + WireGuard)",
          ],
          active: [
            "pod-api",
            "cni-node2",
            "k8s-fabric",
            "cni-node1",
            "pod-front",
            "svc-clusterip",
            "lnk-cni2-pod2",
            "lnk-fabric-cni2",
            "lnk-cni1-fabric",
            "lnk-pod1-cni1",
            "lbl-bgp-vs-vxlan",
            "lbl-svc-vip",
          ],
          packet: {
            from: "pod-api",
            to: "pod-front",
            label: "HTTP 200 OK (VIP restaurée)",
            tone: "response",
            shape: "cube",
          },
          headers: [
            {
              layer: 3,
              name: "IPv4 (reçu par Pod-Front)",
              state: "modified",
              fields: [
                "Src: 10.96.42.10 (VIP restaurée)",
                "Dst: 10.244.1.14",
              ],
            },
            {
              layer: 4,
              name: "TCP",
              state: "modified",
              fields: [
                "Src Port: 80 (ex-8080)",
                "Dst Port: 41900",
                "Flags: [SYN, ACK]",
              ],
            },
          ],
          metrics: [
            { label: "Complexité iptables", value: "O(N) Services" },
            { label: "Complexité Cilium eBPF", value: "O(1) Hash Map noyau" },
          ],
        },
      ],
    },
  ],
};
