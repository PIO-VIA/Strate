import type { Lesson } from "@/content/types";

export const part2bLessons: Lesson[] = [
  {
    slug: "couche-4-transport",
    number: "2.6",
    title: "Couche 4 — Transport : TCP, UDP et multiplexage par ports",
    subtitle:
      "Du flux applicatif aux segments fiables TCP (Three-Way Handshake, MSS, cwnd/rwnd) et aux datagrammes légers UDP.",
    durationMinutes: 16,
    level: "Intermédiaire",
    osiFocus: "Couche 4 · Transport",
    sceneKey: "p2-6",
    stepDurationMs: 6200,
    objectives: [
      "Distinguer le Segment (TCP) et le Datagramme (UDP) ainsi que l'adressage par ports 16 bits (éphémères vs bien connus)",
      "Dérouler intégralement le Three-Way Handshake TCP (SYN, SYN-ACK, ACK) et la synchronisation des numéros de séquence",
      "Lire dans l'ordre exact les champs d'un en-tête TCP (20 octets) et comprendre la segmentation au MSS (1460 octets)",
      "Expliquer la fenêtre glissante, le contrôle de flux (rwnd), le contrôle de congestion (cwnd, Slow Start / AIMD) et la comparaison avec UDP",
      "Valider la réception L4 : Checksum TCP, réordonnancement dans le tampon, ACK cumulatif et remise du flux au socket",
    ],
    steps: [
      {
        id: "p2-6-s1",
        badge: "ÉMISSION · MULTIPLEXAGE",
        title: "Adressage par ports (51422 → 443)",
        description:
          "Tandis que la couche 3 achemine les paquets d'une machine à une autre, la couche 4 (Transport) assure une communication logique de processus à processus. Lorsqu'un navigateur initie une requête HTTPS sur l'Hôte A, le noyau lui alloue dynamiquement un port source éphémère libre — ici 51422, puisé dans la plage officielle IANA 49152–65535 (RFC 6335) — et cible le port destination bien connu 443 (plage système 0–1023) du serveur distant.\n\nCe couple de ports sur 16 bits permet le multiplexage à l'émission et le démultiplexage à la réception : plusieurs applications (onglets HTTPS en TCP, client DNS en UDP sur le port éphémère 58310) partagent simultanément la même adresse IP sans jamais mélanger leurs octets, chaque connexion TCP étant identifiée de façon unique par le quadruplet (Src IP, Src Port, Dst IP, Dst Port).",
        tip:
          "Sous Linux, la commande « ss -tanp » affiche en temps réel ces quadruplets de sockets TCP ainsi que le descripteur de processus associé (PID).",
        operations: [
          "Allocation par le noyau de A du port éphémère source 51422 (plage IANA 49152–65535)",
          "Ciblage du port bien connu 443 (HTTPS) ouvert en écoute (LISTEN) sur le Serveur B",
          "Identification univoque du socket par le quadruplet (192.168.1.10:51422, 203.0.113.50:443)",
        ],
        active: [
          "host-a",
          "l4-a",
          "sock-https-a",
          "sock-dns-a",
          "host-b",
          "l4-b",
          "sock-https-b",
          "lbl-a-l4",
          "lbl-a-ip",
          "lbl-b-srv",
          "lbl-b-ip",
        ],
        metrics: [
          { label: "PDU Couche 4", value: "Segment (TCP) / Datagramme (UDP)" },
          { label: "Port Source", value: "51422 (éphémère)" },
          { label: "Port Destination", value: "443 (HTTPS)" },
        ],
        headers: [
          {
            layer: 7,
            name: "Flux TLS / HTTP",
            fields: ["Données applicatives à transmettre (4 000 octets)"],
            state: "active",
          },
          {
            layer: 4,
            name: "Socket TCP",
            fields: [
              "Src Port : 51422 (16b)",
              "Dst Port : 443 (16b)",
              "État : CLOSED → SYN_SENT",
            ],
            state: "added",
          },
        ],
      },
      {
        id: "p2-6-s2",
        badge: "HANDSHAKE 1/2",
        title: "Three-Way Handshake : SYN puis SYN-ACK",
        description:
          "TCP étant un protocole orienté connexion et bidirectionnel intégral (full-duplex), aucun octet applicatif ne part avant que les deux extrémités n'aient synchronisé leurs compteurs d'octets initiaux (ISN — Initial Sequence Number, tirés pseudo-aléatoirement sur 32 bits selon la RFC 6528 pour prévenir l'usurpation à l'aveugle et la confusion avec d'anciens segments retardés).\n\n1) L'Hôte A émet un segment de contrôle avec le drapeau SYN=1 et seq = x (ex. x = 1 040 200), tout en annonçant ses options TCP (MSS = 1460, Window Scale, SACK). 2) Le Serveur B alloue ses ressources, choisit son propre numéro initial y (ex. y = 8 910 500) et répond par un segment portant simultanément SYN=1 et ACK=1 : seq = y, ack = x + 1 (le drapeau SYN consomme virtuellement 1 numéro de séquence).",
        operations: [
          "Émission par A de SYN (seq = x, x = 1040200, option MSS = 1460)",
          "Réception sur B (état SYN_RCVD) et tirage de l'ISN serveur y = 8910500",
          "Réponse de B par SYN-ACK (seq = y, ack = x + 1 = 1040201)",
        ],
        active: [
          "l4-a",
          "tx-win-a",
          "ip-net",
          "ip-core",
          "l4-b",
          "rx-buf-b",
          "sock-https-b",
          "link-a-net",
          "link-net-b",
          "lbl-mtu",
        ],
        packet: {
          from: "port-b",
          to: "port-a",
          label: "SYN-ACK · seq=y, ack=x+1",
          tone: "response",
          shape: "dot",
          labelOffset: { x: 0, y: -26 },
        },
        metrics: [
          { label: "Pas 1 (A → B)", value: "SYN (seq = x)" },
          { label: "Pas 2 (B → A)", value: "SYN-ACK (seq = y, ack = x+1)" },
          { label: "Option négociée", value: "MSS = 1460 o" },
        ],
        headers: [
          {
            layer: 4,
            name: "TCP Handshake (SYN-ACK)",
            fields: [
              "Src Port : 443",
              "Dst Port : 51422",
              "Seq = y (8910500)",
              "Ack = x+1 (1040201)",
              "Flags : SYN=1, ACK=1",
              "Options : MSS=1460, WScale",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-6-s3",
        badge: "HANDSHAKE 2/2",
        title: "Validation ACK (ack = y+1) & état ESTABLISHED",
        description:
          "Dès réception du SYN-ACK, l'Hôte A vérifie que le champ Acknowledgment Number vaut bien x + 1, ce qui prouve que B a reçu sa demande et que le canal retour B → A est opérationnel. A clôture alors la poignée de main en trois temps en envoyant le troisième segment : ACK=1 avec seq = x + 1 et ack = y + 1 (8 910 501).\n\nLes deux automates TCP basculent dans l'état ESTABLISHED. Cette phase d'établissement a coûté exactement 1 RTT (Round-Trip Time) avant le premier octet utile, mais garantit désormais aux deux extrémités des compteurs d'octets synchronisés, des tailles de tampons négociées et une session fiable de bout en bout.",
        tip:
          "Wireshark affiche par défaut des numéros relatifs (seq=0 → ack=1) pour faciliter la lecture humaine, mais sur le câble circulent toujours les vrais entiers 32 bits x et y.",
        operations: [
          "Validation par A de ack == x + 1 et passage du socket client à ESTABLISHED",
          "Émission du 3e segment : ACK (seq = x + 1, ack = y + 1)",
          "Passage du socket serveur B (:443) à ESTABLISHED dès réception de l'ACK",
        ],
        active: [
          "sock-https-a",
          "tx-win-a",
          "ip-core",
          "rx-buf-b",
          "sock-https-b",
          "link-a-net",
          "link-net-b",
        ],
        packet: {
          from: "port-a",
          to: "port-b",
          label: "ACK · seq=x+1, ack=y+1",
          tone: "control",
          shape: "dot",
          labelOffset: { x: 0, y: -26 },
        },
        metrics: [
          { label: "Pas 3 (A → B)", value: "ACK (ack = y+1)" },
          { label: "État TCP", value: "ESTABLISHED (Full-Duplex)" },
          { label: "Coût d'ouverture", value: "1 RTT complet" },
        ],
        headers: [
          {
            layer: 4,
            name: "TCP (20 octets)",
            fields: [
              "Src Port : 51422 (16b)",
              "Dst Port : 443 (16b)",
              "Seq = x+1 (32b)",
              "Ack = y+1 (32b)",
              "Data Offset = 5 + Flag ACK=1",
              "Window Size = 64240 (16b)",
              "Checksum (16b)",
              "Urgent Pointer = 0 (16b)",
            ],
            state: "modified",
          },
        ],
      },
      {
        id: "p2-6-s4",
        badge: "ÉMISSION · SEGMENTATION",
        title: "Segmentation MSS (1460 o) & En-tête TCP exact",
        description:
          "Les couches supérieures confient à TCP un bloc applicatif de 4 000 octets (enregistrement TLS contenant la requête HTTP). Un lien Ethernet standard limitant la charge utile L2 (MTU) à 1 500 octets, TCP retranche les 20 octets d'IPv4 et ses propres 20 octets d'en-tête de base pour fixer le MSS (Maximum Segment Size) à 1 460 octets : le flux est découpé en deux segments de 1 460 octets et un troisième de 1 080 octets marqué PSH=1.\n\nDevant chaque bloc, TCP préfixe un en-tête de 20 octets (RFC 9293) dont l'ordre binaire est strict : Src Port (16b), Dst Port (16b), Sequence Number (32b, pointant sur le rang du premier octet de données du segment), Acknowledgment Number (32b), Data Offset (4b = 5 mots de 32 bits) + Flags (SYN/ACK/PSH/FIN...), Window Size (16b), Checksum (16b) et Urgent Pointer (16b).",
        operations: [
          "Calcul du MSS : 1500 (MTU Ethernet) − 20 (IPv4) − 20 (TCP) = 1460 octets",
          "Découpage des 4 000 octets en 3 segments : 1460 o, 1460 o et 1080 o (PSH,ACK)",
          "Construction de l'en-tête TCP de 20 octets avec calcul du Checksum 16 bits",
        ],
        active: [
          "sock-https-a",
          "l4-a",
          "tx-win-a",
          "lbl-a-l4",
          "lbl-mtu",
        ],
        metrics: [
          { label: "MTU / MSS", value: "1500 o / 1460 o" },
          { label: "Découpage", value: "1460 + 1460 + 1080 o" },
          { label: "En-tête TCP", value: "20 octets (Data Offset = 5)" },
        ],
        headers: [
          {
            layer: 4,
            name: "En-tête TCP (ordre RFC 9293)",
            fields: [
              "Src Port : 51422 (16b)",
              "Dst Port : 443 (16b)",
              "Sequence Number (32b)",
              "Acknowledgment Number (32b)",
              "Data Offset (4b) + Flags (SYN/ACK/PSH/FIN)",
              "Window Size (16b)",
              "Checksum (16b)",
              "Urgent Pointer (16b)",
            ],
            state: "added",
          },
          {
            layer: 7,
            name: "Charge utile Segment #1",
            fields: ["Octets [1 .. 1460] du flux TLS/HTTP (1460 o)"],
            state: "active",
          },
        ],
      },
      {
        id: "p2-6-s5",
        badge: "ÉMISSION · FENÊTRE",
        title: "Fenêtre glissante : flux (rwnd) & congestion (cwnd)",
        description:
          "Attendre un acquittement après chaque segment briderait dramatiquement le débit sur les liens à forte latence. TCP utilise une fenêtre glissante (sliding window) qui autorise l'émission en rafale de plusieurs segments en vol, bornée à chaque instant par min(rwnd, cwnd).\n\n• Contrôle de flux (rwnd — Receive Window) : valeur annoncée par le récepteur B dans chaque en-tête TCP pour empêcher A de faire déborder la RAM de son tampon de réception.\n• Contrôle de congestion (cwnd — Congestion Window) : variable interne estimée par A pour ne pas saturer les routeurs intermédiaires. En Slow Start, cwnd croît exponentiellement (+1 MSS par segment acquitté, doublant à chaque RTT jusqu'au seuil ssthresh), puis passe en régime AIMD (Additive Increase +1 MSS/RTT, Multiplicative Decrease sur perte détectée par 3 Duplicate ACKs ou expiration du RTO).",
        tip:
          "Les noyaux Linux modernes utilisent CUBIC par défaut (ou BBR de Google, basé sur la bande passante et le RTT minimal plutôt que sur la seule perte de paquets).",
        operations: [
          "Émission pipelinée des 3 segments sous la borne FlightSize ≤ min(cwnd, rwnd)",
          "Protection du tampon récepteur B grâce au champ Window Size (rwnd)",
          "Adaptation dynamique au réseau via Slow Start puis évitement de congestion AIMD",
        ],
        active: [
          "tx-win-a",
          "ip-core",
          "rx-buf-b",
          "link-a-net",
          "link-net-b",
        ],
        packet: {
          from: "port-a",
          to: "port-b",
          label: "Seg #1..#3 · Flight ≤ min(cwnd,rwnd)",
          tone: "request",
          shape: "cube",
          labelOffset: { x: 0, y: -28 },
        },
        metrics: [
          { label: "Borne d'émission", value: "min(cwnd, rwnd)" },
          { label: "Contrôle de flux", value: "rwnd = 65 535 o" },
          { label: "Congestion", value: "cwnd = 10 MSS (Slow Start → AIMD)" },
        ],
        headers: [
          {
            layer: 4,
            name: "Segment TCP en vol",
            fields: [
              "51422 → 443",
              "Seq = x+2921 (len=1080)",
              "Ack = y+1",
              "Flags : PSH=1, ACK=1",
              "Window : rwnd",
              "Checksum : 0x7c4a",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-6-s6",
        badge: "COMPARAISON · UDP",
        title: "L'alternative UDP : 8 octets sans connexion",
        description:
          "Tous les protocoles n'ont pas besoin de l'automate lourd de TCP. UDP (User Datagram Protocol, RFC 768) fonctionne en mode sans connexion (0 RTT préalable), sans état en mémoire noyau, sans numérotation d'octets, sans garantie d'ordre de livraison ni retransmission automatique. Son unité de données est le Datagramme, doté d'un en-tête fixe minimaliste de 8 octets seulement : Src Port (16b), Dst Port (16b), Length (16b) et Checksum (16b).\n\nCette sobriété élimine le blocage en tête de file (Head-of-Line blocking, où un seul segment TCP perdu fige tous les octets suivants dans le tampon) : UDP est donc le socle idéal pour DNS (:53, requête/réponse instantanée), la VoIP / WebRTC (où un échantillon audio réémis 150 ms plus tard est inutile), l'encapsulation cloud VXLAN (:4789) et QUIC / HTTP/3 (:443 UDP, qui réimplémente le multiplexage de flux indépendants et TLS 1.3 en espace utilisateur).",
        operations: [
          "Émission directe sans poignée de main (0 RTT) depuis le client DNS (:58310 → :53)",
          "Ajout de l'en-tête UDP fixe de 8 octets : Src Port, Dst Port, Length, Checksum",
          "Absence de tampon de retransmission et zéro blocage Head-of-Line entre flux",
        ],
        active: [
          "sock-dns-a",
          "l4-a",
          "l4-b",
          "sock-dns-b",
          "link-udp",
          "lbl-udp-fast",
        ],
        packet: {
          from: "port-udp-a",
          to: "port-udp-b",
          label: "UDP :58310 → :53 (8 o)",
          tone: "encap",
          shape: "dot",
          labelOffset: { x: 0, y: 24 },
        },
        metrics: [
          { label: "PDU UDP", value: "Datagramme" },
          { label: "En-tête UDP", value: "8 octets fixes (0 RTT)" },
          { label: "Cas d'usage", value: "DNS, QUIC/HTTP3, VoIP, VXLAN" },
        ],
        headers: [
          {
            layer: 4,
            name: "En-tête UDP (ordre RFC 768)",
            fields: [
              "Src Port : 58310 (16b)",
              "Dst Port : 53 (16b)",
              "Length : 44 octets (16b)",
              "Checksum : 0x91e2 (16b)",
            ],
            state: "added",
          },
          {
            layer: 7,
            name: "Charge utile DNS",
            fields: ["Query A example.edu (36 octets)"],
            state: "active",
          },
        ],
      },
      {
        id: "p2-6-s7",
        badge: "RÉCEPTION · CONTRÔLE L4",
        title: "Réception sur B : Checksum, réordonnancement & ACK",
        description:
          "Revenons à nos segments TCP arrivant de la couche 3 sur le Serveur B. Pour chaque segment reçu, la pile TCP exécute trois contrôles rigoureux avant d'accepter les octets :\n\n1) Vérification du Checksum TCP (somme en complément à 1 sur 16 bits couvrant un pseudo-en-tête IP, l'en-tête TCP et les données) : tout segment altéré est détruit silencieusement.\n2) Réordonnancement dans le tampon de réception (Recv Buffer) : si le segment #3 est arrivé avant le segment #2 via un chemin ECMP différent, B utilise leurs Sequence Numbers respectifs pour replacer chaque plage d'octets à son offset exact et éliminer tout doublon.\n3) Émission vers A d'un ACK cumulatif (ack = x + 4001, désignant le prochain octet attendu) accompagné de la nouvelle fenêtre disponible rwnd.",
        operations: [
          "Recalcul du Checksum TCP 16 bits (pseudo-en-tête IPv4 + TCP + charge utile) → valide",
          "Insertion et remise en ordre des segments #1, #2 et #3 dans le tampon RX grâce à Seq",
          "Envoi de l'acquittement cumulatif ACK (ack = x + 4001) mettant à jour rwnd",
        ],
        active: [
          "l4-b",
          "rx-buf-b",
          "ip-core",
          "tx-win-a",
          "link-net-b",
          "link-a-net",
          "lbl-rx-ack",
        ],
        packet: {
          from: "port-b",
          to: "port-a",
          label: "ACK cumulatif · ack=x+4001",
          tone: "response",
          shape: "dot",
          labelOffset: { x: 0, y: -26 },
        },
        metrics: [
          { label: "Checksum TCP", value: "Valide (somme = 0xFFFF)" },
          { label: "Tampon RX", value: "4 000 o réordonnés sans trou" },
          { label: "Acquittement", value: "ACK cumulatif (x + 4001)" },
        ],
        headers: [
          {
            layer: 4,
            name: "TCP ACK émis par B",
            fields: [
              "Src Port : 443",
              "Dst Port : 51422",
              "Seq = y+1",
              "Ack = x+4001 (cumulatif)",
              "Flags : ACK=1",
              "Window Size : rwnd actualisé",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-6-s8",
        badge: "RÉCEPTION · DÉSENCAPSULATION",
        title: "Retrait de l'en-tête TCP et remise au port 443",
        description:
          "Une fois la continuité des numéros de séquence confirmée dans le tampon de réception (et la remontée accélérée par le drapeau PSH du dernier segment), la couche 4 procède à la désencapsulation finale : les en-têtes TCP de 20 octets sont retirés de chaque segment.\n\nLes trois fragments sont fusionnés en un flux continu et ordonné de 4 000 octets — TCP étant un protocole orienté flux (byte-stream), le processus serveur qui appelle read() ou recv() sur le descripteur du socket :443 ne voit plus les frontières des segments MSS, mais retrouve exactement les enregistrements TLS 1.3 et la requête HTTP destinés aux couches 5 à 7.",
        operations: [
          "Retrait des en-têtes TCP de 20 octets (désencapsulation couche 4)",
          "Démultiplexage vers le descripteur de socket associé au port local 443",
          "Remise du flux continu et ordonné de 4 000 octets aux couches supérieures (TLS / HTTP)",
        ],
        active: [
          "host-b",
          "l4-b",
          "rx-buf-b",
          "sock-https-b",
          "link-demux-b",
          "lbl-b-srv",
        ],
        packet: {
          from: "port-rx-out",
          to: "port-app-b",
          label: "Flux ordonné → Socket :443",
          tone: "response",
          shape: "cube",
          labelOffset: { x: 8, y: -26 },
        },
        metrics: [
          { label: "Action L4", value: "Retrait en-tête TCP (−20 o/seg)" },
          { label: "Socket cible", value: "203.0.113.50:443 (Nginx)" },
          { label: "Flux livré L5–L7", value: "4 000 octets ordonnés" },
        ],
        headers: [
          {
            layer: 4,
            name: "TCP (20 octets)",
            fields: ["51422 → 443", "Seq / Ack vérifiés", "En-tête consommé"],
            state: "removed",
          },
          {
            layer: 7,
            name: "Flux remis aux couches 5–7",
            fields: ["Enregistrement TLS 1.3 + Requête HTTP intacte (4 000 o)"],
            state: "active",
          },
        ],
      },
    ],
  },
  {
    slug: "couche-3-reseau",
    number: "2.7",
    title: "Couche 3 — Réseau : IPv4, calcul CIDR, routage et fragmentation",
    subtitle:
      "Acheminer un paquet de sous-réseau en sous-réseau : masque binaire, Longest Prefix Match, décrémentation du TTL et MTU.",
    durationMinutes: 16,
    level: "Intermédiaire",
    osiFocus: "Couche 3 · Réseau",
    sceneKey: "p2-7",
    stepDurationMs: 6200,
    objectives: [
      "Identifier dans l'ordre exact tous les champs d'un en-tête IPv4 (RFC 791, 20 octets) et son PDU (Paquet)",
      "Exécuter le calcul booléen AND bit-à-bit avec le masque CIDR (/24) pour déterminer si une cible est locale ou distante",
      "Appliquer la règle du Longest Prefix Match dans une table de routage et distinguer IP destination et Next Hop",
      "Suivre le comportement des routeurs à chaque saut L3 : décrémentation du TTL, ICMP Time Exceeded et recalcul du Header Checksum",
      "Comprendre la fragmentation IPv4 (MF, Fragment Offset en blocs de 8 octets) face au MTU ainsi que la désencapsulation L3 finale",
    ],
    steps: [
      {
        id: "p2-7-s1",
        badge: "ÉMISSION · ENCAPSULATION L3",
        title: "Encapsulation en Paquet IPv4 (RFC 791)",
        description:
          "La couche 3 (Réseau) reçoit le segment TCP de la couche 4 et l'encapsule dans un Paquet IPv4 en préfixant un en-tête de 20 octets (sans options, soit IHL = 5 mots de 32 bits). Contrairement aux adresses MAC purement locales, les adresses IP source (192.168.1.10) et destination (203.0.113.50) identifient logiquement les extrémités de bout en bout à travers des réseaux hétérogènes (hors traversée de NAT).\n\nL'ordre binaire des champs définis par la RFC 791 est immuable : Version (4) + IHL (5 = 20 o), DSCP / ECN (qualité de service et notification de congestion), Total Length (taille totale en-tête + charge, ici 1 500 o), Identification (16b), Flags (DF/MF) + Fragment Offset (13b), TTL initialisé à 64 sous Linux, Protocol = 6 (désignant TCP comme protocole supérieur), Header Checksum (16b sur le seul en-tête IP), Source IP et Destination IP.",
        operations: [
          "Réception du segment TCP (1 480 octets) en provenance de la couche 4",
          "Ajout de l'en-tête IPv4 standard de 20 octets (Version = 4, IHL = 5, Total Length = 1500)",
          "Initialisation de TTL = 64, Protocol = 6 (TCP) et calcul du Header Checksum",
        ],
        active: ["lan-a", "host-a"],
        metrics: [
          { label: "PDU Couche 3", value: "Paquet IPv4 (1 500 o)" },
          { label: "IP Source", value: "192.168.1.10/24" },
          { label: "IP Destination", value: "203.0.113.50" },
        ],
        headers: [
          {
            layer: 3,
            name: "IPv4 (ordre RFC 791 · 20 o)",
            fields: [
              "Version (4) + IHL (5 = 20 o)",
              "DSCP / ECN",
              "Total Length : 1500",
              "Identification : 0x4a21",
              "Flags (DF/MF) + Fragment Offset",
              "TTL : 64",
              "Protocol : 6 (TCP)",
              "Header Checksum : 0xb861",
              "Source IP : 192.168.1.10",
              "Destination IP : 203.0.113.50",
            ],
            state: "added",
          },
          {
            layer: 4,
            name: "Segment TCP",
            fields: ["51422 → 443 · Données (1 480 o)"],
            state: "active",
          },
        ],
      },
      {
        id: "p2-7-s2",
        badge: "ÉMISSION · CALCUL CIDR",
        title: "Masque /24 et opération logique AND bit-à-bit",
        description:
          "Avant de transmettre le paquet à la couche 2, l'Hôte A doit répondre à une question fondamentale : la machine cible 203.0.113.50 se trouve-t-elle sur mon segment Ethernet local ou derrière un routeur ? Pour le savoir, le noyau effectue un ET logique (AND bit-à-bit) avec son masque de sous-réseau /24 (255.255.255.0, soit 24 bits à 1 suivis de 8 bits à 0) :\n\n• Réseau de A : 192.168.1.10 AND 255.255.255.0 = 192.168.1.0\n• Réseau de B : 203.0.113.50 AND 255.255.255.0 = 203.0.113.0\n\nLes deux préfixes réseau (192.168.1.0 ≠ 203.0.113.0) diffèrent : la cible est mathématiquement hors du sous-réseau local. Toute tentative d'envoi direct au niveau L2 échouerait ; A doit solliciter un routeur intermédiaire.",
        tip:
          "En notation CIDR (Classless Inter-Domain Routing, RFC 4632), un préfixe /24 offre 2^(32−24) = 256 adresses, dont 254 attribuables aux hôtes (hors adresse réseau .0 et broadcast dirigé .255).",
        operations: [
          "Application du masque /24 (255.255.255.0) à l'IP source → préfixe local 192.168.1.0/24",
          "Application du même masque à la destination 203.0.113.50 → 203.0.113.0",
          "Comparaison négative : détection que 203.0.113.50 est externe au LAN local",
        ],
        active: ["lan-a", "host-a", "lbl-cidr-a"],
        metrics: [
          { label: "Masque CIDR", value: "/24 (255.255.255.0)" },
          { label: "Src AND Masque", value: "192.168.1.0" },
          { label: "Dst AND Masque", value: "203.0.113.0 ≠ local" },
        ],
        headers: [
          {
            layer: 3,
            name: "Test d'appartenance CIDR",
            fields: [
              "192.168.1.10 & 255.255.255.0 = 192.168.1.0",
              "203.0.113.50 & 255.255.255.0 = 203.0.113.0",
              "Verdict : Cible distante (routage requis)",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-7-s3",
        badge: "ÉMISSION · TABLE DE ROUTAGE",
        title: "Longest Prefix Match & choix du Next Hop",
        description:
          "L'Hôte A consulte sa table de routage locale en appliquant l'algorithme universel d'IP : le Longest Prefix Match (correspondance du préfixe le plus long, donc le plus spécifique). Sa table comporte typiquement deux entrées principales :\n1) 192.168.1.0/24 dev eth0 scope link (longueur 24 — ne correspond pas à 203.0.113.50).\n2) 0.0.0.0/0 via 192.168.1.1 dev eth0 (route par défaut, longueur 0 — correspond à toute adresse IPv4).\n\nLa route par défaut l'emporte faute de préfixe plus précis et désigne le Next Hop (prochain saut) : 192.168.1.1 (Routeur R1). Point crucial : le champ Destination IP dans l'en-tête IPv4 reste 203.0.113.50 ! L'adresse du Next Hop 192.168.1.1 est uniquement transmise à la couche 2 pour déterminer à quelle adresse MAC locale confier la trame.",
        operations: [
          "Parcours de la table de routage locale par préfixe décroissant (Longest Prefix Match)",
          "Sélection de la route par défaut 0.0.0.0/0 → Next Hop = 192.168.1.1 (interface eth0)",
          "Conservation intacte de Destination IP = 203.0.113.50 dans le paquet émis vers R1",
        ],
        active: [
          "lan-a",
          "host-a",
          "r1-base",
          "router-r1",
          "link-a-r1",
          "lbl-route-a",
        ],
        packet: {
          from: "port-a-out",
          to: "port-r1-in",
          label: "IP Dst 203.0.113.50 · TTL=64",
          tone: "request",
          shape: "cube",
          labelOffset: { x: 0, y: -26 },
        },
        metrics: [
          { label: "Règle retenue", value: "0.0.0.0/0 (Default Route)" },
          { label: "Next Hop L3", value: "192.168.1.1 (Routeur R1)" },
          { label: "Dst IP paquet", value: "203.0.113.50 (inchangée)" },
        ],
        headers: [
          {
            layer: 3,
            name: "IPv4 en sortie de A",
            fields: [
              "TTL : 64",
              "Protocol : 6 (TCP)",
              "Header Checksum : 0xb861",
              "Src IP : 192.168.1.10",
              "Dst IP : 203.0.113.50",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-7-s4",
        badge: "TRANSIT L3 · SAUT #1",
        title: "Routeur R1 : FIB, TTL (64 → 63) & Checksum",
        description:
          "Le Routeur R1 désencapsule la trame Ethernet entrante et inspecte l'en-tête IPv4. Sa table de transfert matérielle (FIB, alimentée par OSPF/BGP ou routes statiques) contient par exemple 203.0.0.0/16 et 203.0.113.0/24 via R2 : grâce au Longest Prefix Match, le préfixe /24 (24 bits > 16 bits) est choisi.\n\nAvant de réémettre le paquet, R1 décrémente obligatoirement le champ TTL d'une unité : 64 → 63. Si une boucle de routage faisait tomber le TTL à 0, le routeur détruirait immédiatement le paquet et renverrait à 192.168.1.10 un paquet de diagnostic ICMP Time Exceeded (Type 11, Code 0) — empêchant les paquets errants de saturer Internet indéfiniment. Comme un octet de l'en-tête IPv4 (le TTL) a changé, R1 doit recalculer le Header Checksum (mise à jour incrémentale RFC 1624).",
        tip:
          "L'outil « traceroute » exploite précisément ce mécanisme en envoyant des sondes avec TTL = 1, 2, 3... pour récolter les messages ICMP Time Exceeded de chaque routeur successif !",
        operations: [
          "Recherche FIB en Longest Prefix Match : 203.0.113.0/24 l'emporte sur 203.0.0.0/16",
          "Décrémentation du compteur de sauts : TTL passe de 64 à 63 (non nul → autorisé)",
          "Recalcul incrémental du Header Checksum IPv4 (0xb861 → 0xb961)",
        ],
        active: ["r1-base", "router-r1", "link-a-r1", "lbl-r1-fib"],
        metrics: [
          { label: "FIB Match (R1)", value: "203.0.113.0/24 (/24 > /16)" },
          { label: "Champ TTL", value: "64 → 63 (−1 saut)" },
          { label: "Si TTL == 0", value: "Drop + ICMP Time Exceeded" },
        ],
        headers: [
          {
            layer: 3,
            name: "IPv4 modifié par R1",
            fields: [
              "Total Length : 1500",
              "TTL : 63 (−1)",
              "Protocol : 6 (TCP)",
              "Header Checksum : 0xb961 (recalculé)",
              "Src : 192.168.1.10",
              "Dst : 203.0.113.50",
            ],
            state: "modified",
          },
        ],
      },
      {
        id: "p2-7-s5",
        badge: "TRANSIT L3 · MTU & FRAGMENTATION",
        title: "Lien WAN MTU 1400 : Fragmentation IP vs PMTUD",
        description:
          "Le lien WAN reliant R1 à R2 est un tunnel chiffré dont le MTU vaut seulement 1 400 octets, alors que notre paquet IPv4 mesure 1 500 octets. Deux comportements protocolaires existent selon le drapeau DF (Don't Fragment) :\n\n• Si DF = 0 (fragmentation autorisée) : R1 découpe la charge utile de 1 480 octets en blocs multiples de 8 octets (unité du champ Fragment Offset sur 13 bits). Le Fragment #1 emporte 1 376 octets de données (172 × 8, Total Length = 1 396 o) avec MF = 1 (More Fragments) et Offset = 0 ; le Fragment #2 emporte les 104 octets restants (Total Length = 124 o) avec MF = 0 et Offset = 172 (172 × 8 = 1 376), tous deux partageant le même Identification 0x4a21.\n• En production moderne (DF = 1, Path MTU Discovery RFC 1191) : R1 refuse de fragmenter et renvoie un ICMP Fragmentation Needed (Type 3, Code 4, MTU = 1400) afin que l'Hôte A abaisse son MSS TCP à 1 360 octets dès la source (en IPv6, les routeurs ne fragmentent d'ailleurs plus jamais).",
        operations: [
          "Détection du dépassement : Total Length (1 500 o) > MTU sortant du tunnel (1 400 o)",
          "Mode DF=0 : découpage sur frontière de 8 octets → Frag #1 (MF=1, Off=0) + Frag #2 (MF=0, Off=172)",
          "Mode moderne DF=1 (PMTUD) : notification ICMP Type 3 Code 4 (MTU=1400) vers la source",
        ],
        active: [
          "router-r1",
          "r2-base",
          "router-r2",
          "link-r1-r2",
          "lbl-wan-frag",
        ],
        packet: {
          from: "port-r1-out",
          to: "port-r2-in",
          label: "Frag #1 (MF=1, Off=0) + Frag #2",
          tone: "encap",
          shape: "dot",
          labelOffset: { x: 0, y: -26 },
        },
        metrics: [
          { label: "MTU Lien WAN", value: "1 400 octets" },
          { label: "Fragment #1", value: "1396 o · MF=1 · Offset=0" },
          { label: "Fragment #2", value: "124 o · MF=0 · Offset=172 (×8 o)" },
        ],
        headers: [
          {
            layer: 3,
            name: "IPv4 Fragment #1",
            fields: [
              "Total Length : 1396",
              "Identification : 0x4a21",
              "Flags : MF=1 · Offset : 0",
              "TTL : 63",
              "Checksum recalculé",
            ],
            state: "modified",
          },
          {
            layer: 3,
            name: "IPv4 Fragment #2",
            fields: [
              "Total Length : 124",
              "Identification : 0x4a21",
              "Flags : MF=0 · Offset : 172",
              "TTL : 63",
              "Checksum recalculé",
            ],
            state: "added",
          },
        ],
      },
      {
        id: "p2-7-s6",
        badge: "TRANSIT L3 · SAUT #2",
        title: "Routeur R2 : second saut (TTL 63 → 62) vers le LAN cible",
        description:
          "Les paquets (ou fragments) atteignent le Routeur de bordure R2, qui ne réassemble pas les fragments en transit (dans IP, les fragments peuvent emprunter des routes distinctes et seul l'hôte final réassemble). Pour chaque paquet IPv4 reçu, R2 vérifie le Header Checksum, consulte sa FIB et constate que le réseau 203.0.113.0/24 est directement connecté sur son interface locale (203.0.113.1).\n\nR2 décrémente à nouveau le TTL d'une unité (63 → 62), met à jour le Header Checksum IPv4 en conséquence, résout l'adresse physique locale du Serveur B (203.0.113.50) et transmet chaque paquet sur le segment Ethernet de destination.",
        operations: [
          "Inspection indépendante de chaque paquet/fragment IPv4 sans réassemblage intermédiaire",
          "Correspondance FIB directe sur le sous-réseau connecté 203.0.113.0/24",
          "Décrémentation TTL : 63 → 62, recalcul du Header Checksum et livraison locale vers B",
        ],
        active: [
          "r2-base",
          "router-r2",
          "lan-b",
          "host-b",
          "link-r2-b",
          "lbl-r2-fib",
          "lbl-b-net",
        ],
        packet: {
          from: "port-r2-out",
          to: "port-b-in",
          label: "IPv4 → 203.0.113.50 · TTL=62",
          tone: "request",
          shape: "cube",
          labelOffset: { x: 0, y: -26 },
        },
        metrics: [
          { label: "Route sur R2", value: "203.0.113.0/24 (Connectée)" },
          { label: "Champ TTL", value: "63 → 62 (2 sauts traversés)" },
          { label: "Cible directe", value: "Serveur B (203.0.113.50)" },
        ],
        headers: [
          {
            layer: 3,
            name: "IPv4 en sortie de R2",
            fields: [
              "Identification : 0x4a21",
              "TTL : 62 (−1)",
              "Protocol : 6 (TCP)",
              "Header Checksum mis à jour",
              "Src : 192.168.1.10",
              "Dst : 203.0.113.50",
            ],
            state: "modified",
          },
        ],
      },
      {
        id: "p2-7-s7",
        badge: "RÉCEPTION · DÉSENCAPSULATION L3",
        title: "Réception sur B : réassemblage et remise à TCP (Proto 6)",
        description:
          "La pile IPv4 du Serveur B (203.0.113.50) réceptionne les paquets montés par sa carte réseau. Elle vérifie d'abord que Destination IP == 203.0.113.50 appartient bien à l'hôte local et recalcule le Header Checksum sur les 20 octets de l'en-tête IP (destruction immédiate si invalide).\n\nSi le paquet a été fragmenté en chemin, B rassemble dans un tampon temporaire tous les fragments partageant le quadruplet (Src IP, Dst IP, Protocol, Identification = 0x4a21) jusqu'à recevoir le dernier fragment (MF = 0), reconstituant les 1 480 octets exacts grâce aux Fragment Offsets. Enfin, B lit le champ Protocol = 6 (contre 1 pour ICMP ou 17 pour UDP), retire l'en-tête IPv4 de 20 octets et remet le segment intact à la couche 4 (TCP).",
        operations: [
          "Validation de Destination IP == 203.0.113.50 et vérification du Header Checksum IPv4",
          "Réassemblage complet des fragments éventuels (Id 0x4a21, Offset 0 + Offset 172, MF=0)",
          "Lecture de Protocol = 6, retrait de l'en-tête IPv4 et remise du segment à TCP (couche 4)",
        ],
        active: ["lan-b", "host-b", "lbl-b-deliver", "lbl-b-net"],
        metrics: [
          { label: "Vérification L3", value: "Dst IP == locale · Checksum OK" },
          { label: "Démultiplexage L3", value: "Protocol = 6 → TCP" },
          { label: "Action L3", value: "Retrait en-tête IPv4 (−20 o)" },
        ],
        headers: [
          {
            layer: 3,
            name: "IPv4 (20 octets)",
            fields: [
              "Dst IP : 203.0.113.50 vérifiée",
              "Fragments réassemblés",
              "Protocol = 6 → TCP",
            ],
            state: "removed",
          },
          {
            layer: 4,
            name: "Segment TCP remis à la Couche 4",
            fields: ["51422 → 443 · Charge utile reconstituée (1 480 o)"],
            state: "active",
          },
        ],
      },
    ],
  },
  {
    slug: "couche-2-liaison",
    number: "2.8",
    title: "Couche 2 — Liaison : Ethernet II, résolution ARP, Switch CAM et VLAN",
    subtitle:
      "Livrer une trame sur un lien local : découverte MAC par ARP, commutation matérielle L2, isolation 802.1Q et contrôle CRC-32.",
    durationMinutes: 16,
    level: "Intermédiaire",
    osiFocus: "Couche 2 · Liaison",
    sceneKey: "p2-8",
    stepDurationMs: 6000,
    objectives: [
      "Comprendre la portée locale d'une adresse MAC (48 bits) et dérouler une résolution ARP complète (Broadcast Request → Unicast Reply)",
      "Maîtriser dans l'ordre exact tous les champs d'une trame Ethernet II (IEEE 802.3), incluant le tag VLAN 802.1Q et la queue FCS / CRC-32",
      "Expliquer l'apprentissage dynamique de la table MAC (CAM) d'un Switch L2, le flooding et la commutation directe port-à-port",
      "Décrire la segmentation en domaines de diffusion virtuels via IEEE 802.1Q (TPID 0x8100, VID sur 12 bits)",
      "Dérouler la réception matérielle L2 par la NIC : filtrage MAC, vérification polynomiale CRC-32 / FCS et aiguillage par EtherType",
    ],
    steps: [
      {
        id: "p2-8-s1",
        badge: "ÉMISSION · CACHE ARP VIDE",
        title: "Besoin de l'adresse MAC du Next Hop (192.168.1.1)",
        description:
          "Sur le réseau local de l'Hôte A (192.168.1.10), la couche 3 vient de décider que le paquet destiné à 203.0.113.50 doit être remis au prochain saut IP : la passerelle R1 (192.168.1.1). Or, sur un lien Ethernet (couche 2), les cartes réseau (NIC) ne comprennent pas les adresses IP : elles s'adressent des Trames à l'aide d'adresses physiques MAC sur 48 bits (6 octets hexadécimaux : 24 bits d'identifiant constructeur OUI + 24 bits propres à l'interface, ici 52:54:00:a1:10:0a).\n\nL'Hôte A consulte donc son cache ARP (Address Resolution Protocol, RFC 826) pour traduire l'IP locale 192.168.1.1 en adresse MAC. À froid, le cache ARP est vide : le paquet IPv4 est mis en file d'attente pendant que la couche 2 déclenche une résolution ARP.",
        tip:
          "En IPv6, le protocole ARP disparaît au profit de NDP (Neighbor Discovery Protocol, RFC 4861), qui utilise des messages ICMPv6 et du multicast sollicité plutôt que du broadcast global.",
        operations: [
          "Réception de la consigne L3 : livrer le paquet au Next Hop local 192.168.1.1",
          "Consultation de la table ARP du noyau (« ip neigh ») pour 192.168.1.1 → entrée absente",
          "Mise en tampon temporaire du paquet IPv4 et préparation d'une requête ARP",
        ],
        active: ["nic-a-base", "host-a"],
        metrics: [
          { label: "PDU Couche 2", value: "Trame (Frame)" },
          { label: "MAC Source (A)", value: "52:54:00:a1:10:0a" },
          { label: "Cache ARP (.1.1)", value: "INCOMPLETE (vide)" },
        ],
        headers: [
          {
            layer: 3,
            name: "Paquet IPv4 en attente",
            fields: [
              "Src : 192.168.1.10",
              "Dst : 203.0.113.50",
              "Next Hop local : 192.168.1.1 (MAC ?)",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-8-s2",
        badge: "ARP 1/2 · BROADCAST L2",
        title: "ARP Request en Broadcast (ff:ff:ff:ff:ff:ff) & Flooding",
        description:
          "Ignorant où se trouve 192.168.1.1, l'Hôte A forge une requête ARP Request encapsulée dans une trame Ethernet portant l'EtherType 0x0806 et l'adresse MAC destination de diffusion générale (broadcast L2) : ff:ff:ff:ff:ff:ff (« Qui possède 192.168.1.1 ? Dites-le à 192.168.1.10 / 52:54:00:a1:10:0a »).\n\nLorsque cette trame entre par le Port 1 du Switch L2, son circuit ASIC effectue immédiatement deux opérations : 1) Apprentissage : il lit la MAC Source et inscrit « 52:54:00:a1:10:0a → Port 1 (VLAN 10) » dans sa table MAC (mémoire CAM — Content-Addressable Memory). 2) Inondation (Flooding) : la destination étant ff:ff:ff:ff:ff:ff, le switch duplique la trame sur tous les autres ports actifs du même VLAN (vers l'Hôte voisin C sur Port 2 et vers la Passerelle R1 sur Port 24).",
        operations: [
          "Émission d'une trame ARP Request (EtherType = 0x0806, Dst MAC = ff:ff:ff:ff:ff:ff)",
          "Apprentissage dynamique dans la table CAM du Switch : 52:54:00:a1:10:0a → Port 1",
          "Inondation (Flooding) sur tous les ports du VLAN 10 (Port 2 Hôte C + Port 24 R1)",
        ],
        active: [
          "nic-a-base",
          "host-a",
          "sw-base",
          "switch-l2",
          "host-c-base",
          "host-c",
          "gw-base",
          "gw-r1",
          "link-a-sw",
          "link-sw-c",
          "link-sw-gw",
          "lbl-host-c-flood",
        ],
        packet: {
          from: "port-nic-a",
          to: "port-nic-gw",
          label: "ARP Who-has .1.1 ? (ff:ff:ff:ff:ff:ff)",
          tone: "control",
          shape: "dot",
          labelOffset: { x: 0, y: -26 },
        },
        metrics: [
          { label: "Dst MAC", value: "ff:ff:ff:ff:ff:ff (Broadcast)" },
          { label: "EtherType", value: "0x0806 (ARP)" },
          { label: "Table CAM Switch", value: "Appris : MAC_A → Port 1" },
        ],
        headers: [
          {
            layer: 2,
            name: "Trame Ethernet II (ARP Request)",
            fields: [
              "Dst MAC : ff:ff:ff:ff:ff:ff",
              "Src MAC : 52:54:00:a1:10:0a",
              "EtherType : 0x0806 (ARP)",
              "ARP Opcode 1 : Who has 192.168.1.1 ?",
              "Queue FCS / CRC-32 (4 o)",
            ],
            state: "added",
          },
        ],
      },
      {
        id: "p2-8-s3",
        badge: "ARP 2/2 · UNICAST REPLY",
        title: "ARP Reply en Unicast & peuplement complet de la CAM",
        description:
          "L'Hôte C (192.168.1.25) reçoit la diffusion mais constate que l'IP demandée n'est pas la sienne : il jette silencieusement la requête ARP. Seule la Passerelle R1 (192.168.1.1) se reconnaît : elle enregistre au passage la MAC de A dans son propre cache ARP et répond par un ARP Reply (Opcode 2) adressé directement en unicast à 52:54:00:a1:10:0a en indiquant sa MAC 00:1a:2b:3c:4d:01.\n\nEn recevant cette réponse sur le Port 24, le Switch L2 apprend « 00:1a:2b:3c:4d:01 → Port 24 ». Comme la MAC destination (52:54:00:a1:10:0a) figure déjà dans sa table CAM sur le Port 1, le switch commute la réponse uniquement vers le Port 1 sans rien envoyer à l'Hôte C. L'Hôte A inscrit enfin « 192.168.1.1 → 00:1a:2b:3c:4d:01 (REACHABLE) » dans son cache ARP.",
        operations: [
          "Ignorance de la requête par Hôte C ; génération par R1 d'un ARP Reply unicast",
          "Apprentissage CAM sur le Switch : 00:1a:2b:3c:4d:01 → Port 24, transfert ciblé vers Port 1",
          "Enregistrement dans le cache ARP de A : 192.168.1.1 = 00:1a:2b:3c:4d:01",
        ],
        active: [
          "gw-r1",
          "switch-l2",
          "host-a",
          "link-sw-gw",
          "link-a-sw",
          "lbl-cam-table",
          "lbl-arp-cache",
        ],
        packet: {
          from: "port-nic-gw",
          to: "port-nic-a",
          label: "ARP Reply · .1.1 is 00:1a:2b:3c:4d:01",
          tone: "response",
          shape: "dot",
          labelOffset: { x: 0, y: -26 },
        },
        metrics: [
          { label: "Mode ARP Reply", value: "Unicast vers MAC_A" },
          { label: "Table CAM", value: "P1 = MAC_A · P24 = MAC_R1" },
          { label: "Cache ARP (A)", value: ".1.1 → 00:1a:2b:3c:4d:01" },
        ],
        headers: [
          {
            layer: 2,
            name: "Trame Ethernet II (ARP Reply)",
            fields: [
              "Dst MAC : 52:54:00:a1:10:0a",
              "Src MAC : 00:1a:2b:3c:4d:01",
              "EtherType : 0x0806 (ARP)",
              "ARP Opcode 2 : .1.1 = 00:1a:2b:3c:4d:01",
              "Queue FCS / CRC-32 (4 o)",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-8-s4",
        badge: "ÉMISSION · TRAME ETHERNET II",
        title: "Construction de la Trame Ethernet II et queue FCS",
        description:
          "L'adresse MAC du prochain saut étant résolue, le pilote réseau de l'Hôte A débloque le paquet IPv4 et l'encapsule dans une Trame Ethernet II (IEEE 802.3). Contrairement aux couches 3 et 4 qui n'ajoutent qu'un en-tête en tête, la couche 2 encadre la charge utile à la fois d'un en-tête (14 octets sans VLAN) et d'une queue de trame (trailer de 4 octets) :\n\n1) MAC Destination (6 octets : 00:1a:2b:3c:4d:01).\n2) MAC Source (6 octets : 52:54:00:a1:10:0a).\n3) EtherType (2 octets : 0x0800 identifiant un paquet IPv4).\n4) Charge utile (46 à 1 500 octets ; un bourrage de zéros est ajouté si le paquet fait moins de 46 octets afin d'atteindre le minimum légal de 64 octets).\n5) Queue FCS (Frame Check Sequence, 4 octets en fin de trame) contenant le reste de la division polynomiale CRC-32 calculée matériellement par la NIC.",
        operations: [
          "Préfixage de l'en-tête Ethernet II de 14 octets (Dst MAC 6 o, Src MAC 6 o, EtherType 0x0800 2 o)",
          "Insertion du paquet IPv4 (1 500 octets) dans la zone Payload (plage 46–1500 o)",
          "Calcul matériel du polynôme CRC-32 par la carte réseau et ajout du FCS (4 octets) en queue",
        ],
        active: ["nic-a-base", "host-a", "lbl-arp-cache", "lbl-fcs-tx"],
        metrics: [
          { label: "En-tête L2", value: "14 octets (6 + 6 + 2)" },
          { label: "Queue L2 (FCS)", value: "4 octets (CRC-32)" },
          { label: "Taille Trame", value: "1 518 octets sur le câble" },
        ],
        headers: [
          {
            layer: 2,
            name: "Trame Ethernet II (ordre IEEE 802.3)",
            fields: [
              "MAC Destination : 00:1a:2b:3c:4d:01 (6 o)",
              "MAC Source : 52:54:00:a1:10:0a (6 o)",
              "EtherType : 0x0800 IPv4 (2 o)",
              "Charge utile IPv4 (46–1500 o)",
              "Queue FCS / CRC-32 (4 o)",
            ],
            state: "added",
          },
          {
            layer: 3,
            name: "Paquet IPv4 encapsulé",
            fields: ["192.168.1.10 → 203.0.113.50 (1 500 o)"],
            state: "active",
          },
        ],
      },
      {
        id: "p2-8-s5",
        badge: "TRANSIT L2 · SWITCH & VLAN 802.1Q",
        title: "Commutation directe ASIC et tag VLAN 802.1Q",
        description:
          "La trame entre sur le Port 1 (configuré en port Access du VLAN 10). Le Switch L2 interroge sa table CAM en quelques nanosecondes pour le couple (VLAN 10, 00:1a:2b:3c:4d:01) : la correspondance pointe vers le Port 24. La trame est commutée exclusivement vers le Port 24 — l'Hôte C sur le Port 2 ne voit passer aucun trafic unicast qui ne lui est pas destiné.\n\nLe lien vers le routeur R1 (Port 24) étant un lien Trunk mutualisant plusieurs réseaux virtuels (« router-on-a-stick »), le switch insère entre MAC Source et EtherType une étiquette IEEE 802.1Q de 4 octets : TPID = 0x8100 (16 bits), suivie de PCP (3 bits de priorité QoS), DEI (1 bit) et VID (VLAN ID sur 12 bits, de 1 à 4094, ici VID = 10), puis recalcule le FCS de fin de trame (portant le total à 1 522 octets). Un port d'un autre VLAN (ex. VLAN 20) est totalement isolé au niveau L2.",
        tip:
          "Si la MAC destination d'une trame unicast a expiré de la table CAM (aging typique de 300 s), le switch procède temporairement à un « Unknown Unicast Flooding » sur le seul VLAN concerné.",
        operations: [
          "Lookup CAM (VLAN 10, 00:1a:2b:3c:4d:01) → commutation directe vers Port 24 uniquement",
          "Insertion du tag 802.1Q (4 o : TPID 0x8100 + PCP/DEI + VID = 10) sur le lien Trunk",
          "Recalcul du FCS (CRC-32) après insertion du tag VLAN et isolation stricte inter-VLAN",
        ],
        active: [
          "host-a",
          "sw-base",
          "switch-l2",
          "gw-base",
          "gw-r1",
          "link-a-sw",
          "link-sw-gw",
          "lbl-cam-table",
          "lbl-vlan-tag",
        ],
        packet: {
          from: "port-nic-a",
          to: "port-nic-gw",
          label: "Eth + 802.1Q (VID 10) → Port 24",
          tone: "request",
          shape: "cube",
          labelOffset: { x: 0, y: -28 },
        },
        metrics: [
          { label: "Décision Switch", value: "Unicast Forwarding → Port 24" },
          { label: "Tag IEEE 802.1Q", value: "TPID 0x8100 · VID 10 (12b)" },
          { label: "Hôte C (Port 2)", value: "Aucun trafic reçu (isolé)" },
        ],
        headers: [
          {
            layer: 2,
            name: "Ethernet II + 802.1Q (1 522 o)",
            fields: [
              "Dst MAC : 00:1a:2b:3c:4d:01 (6 o)",
              "Src MAC : 52:54:00:a1:10:0a (6 o)",
              "VLAN 802.1Q : TPID 0x8100 + PCP/DEI + VID 10 (4 o)",
              "EtherType : 0x0800 (2 o)",
              "Payload IPv4 (1 500 o)",
              "Queue FCS / CRC-32 recalculé (4 o)",
            ],
            state: "modified",
          },
        ],
      },
      {
        id: "p2-8-s6",
        badge: "RÉCEPTION · CONTRÔLE MATÉRIEL",
        title: "Filtrage MAC matériel et vérification CRC-32 / FCS",
        description:
          "À l'arrivée sur l'interface réseau de la Passerelle R1 (ou de tout hôte récepteur L2), la puce NIC traite la trame directement en matériel avant même d'interrompre le processeur principal :\n\n1) Filtrage d'adresse MAC : la carte compare MAC Destination (00:1a:2b:3c:4d:01) à sa propre adresse MAC, à ff:ff:ff:ff:ff:ff et à ses groupes multicast abonnés. Si elle ne correspond pas (et hors mode promiscuous utilisé par tcpdump/Wireshark), la trame est ignorée instantanément.\n2) Contrôle d'intégrité CRC-32 : la NIC divise le flux binaire reçu (de MAC Destination jusqu'à la fin de la charge utile) par le polynôme générateur IEEE 802.3 et compare le résultat aux 4 octets du champ FCS. Si un seul bit a été corrompu par un parasite sur le câble, la trame est détruite silencieusement (Ethernet n'envoie jamais d'acquittement négatif : la reprise sur erreur relève de TCP en couche 4).",
        operations: [
          "Validation matérielle de Dst MAC == 00:1a:2b:3c:4d:01 et de la sous-interface VLAN 10",
          "Calcul matériel du reste CRC-32 sur l'ensemble des octets reçus",
          "Comparaison exacte avec le champ FCS de 4 octets (aucune erreur bit détectée)",
        ],
        active: ["gw-base", "gw-r1", "link-sw-gw", "lbl-vlan-tag", "lbl-fcs-rx"],
        metrics: [
          { label: "Filtre NIC", value: "Dst MAC == locale (acceptée)" },
          { label: "Vérification FCS", value: "CRC-32 valide (0 erreur)" },
          { label: "Si CRC invalide", value: "Drop silencieux matériel" },
        ],
        headers: [
          {
            layer: 2,
            name: "Contrôle L2 sur la NIC",
            fields: [
              "Dst MAC : 00:1a:2b:3c:4d:01 [OK]",
              "802.1Q VID : 10 [OK]",
              "EtherType : 0x0800",
              "FCS / CRC-32 == Calculé [OK]",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-8-s7",
        badge: "RÉCEPTION · DÉSENCAPSULATION L2",
        title: "Retrait de l'en-tête Ethernet + FCS et remise à IPv4",
        description:
          "Une fois l'intégrité matérielle garantie par le FCS, le pilote réseau dépouille complètement l'enveloppe de couche 2 : il retire l'en-tête Ethernet (14 octets), le tag VLAN 802.1Q (4 octets, affectant le paquet à l'interface logique eth0.10) ainsi que les 4 octets de queue FCS (qui ne remontent donc généralement jamais jusqu'aux captures logicielles de l'OS).\n\nEn lisant le champ EtherType = 0x0800, le noyau aiguille la charge utile vers la file d'entrée du module IPv4 (couche 3). Note fondamentale d'architecture : la trame Ethernet de l'Hôte A meurt ici sur R1 ! Lorsque R1 routera ensuite le paquet IPv4 vers son prochain saut WAN, il fabriquera une trame L2 entièrement neuve avec de nouvelles adresses MAC source et destination.",
        operations: [
          "Suppression de l'en-tête Ethernet (14 o), du tag 802.1Q (4 o) et de la queue FCS (4 o)",
          "Inspection du champ de démultiplexage EtherType = 0x0800 → sélection de la pile IPv4",
          "Remise par DMA du paquet IPv4 intact (1 500 octets) à la couche 3",
        ],
        active: ["gw-base", "gw-r1", "lbl-fcs-rx"],
        metrics: [
          { label: "Action L2", value: "Retrait En-tête + 802.1Q + FCS" },
          { label: "Démultiplexage L2", value: "EtherType 0x0800 → IPv4" },
          { label: "Portée des MAC", value: "Locale au lien uniquement" },
        ],
        headers: [
          {
            layer: 2,
            name: "Ethernet II + 802.1Q + FCS",
            fields: [
              "MAC Dst/Src retirées",
              "Tag VLAN 10 traité",
              "Queue FCS retirée",
            ],
            state: "removed",
          },
          {
            layer: 3,
            name: "Paquet IPv4 remis à la Couche 3",
            fields: [
              "Src : 192.168.1.10",
              "Dst : 203.0.113.50",
              "Total Length : 1 500 octets",
            ],
            state: "active",
          },
        ],
      },
    ],
  },
  {
    slug: "couche-1-physique",
    number: "2.9",
    title: "Couche 1 — Physique : codage en ligne, signaux, débit et latence",
    subtitle:
      "Transformer la trame en impulsions électriques, optiques ou radio : Préambule/SFD, Manchester/PAM-4, propagation et PLL.",
    durationMinutes: 15,
    level: "Fondamental",
    osiFocus: "Couche 1 · Physique",
    sceneKey: "p2-9",
    stepDurationMs: 6000,
    objectives: [
      "Expliquer le rôle du Préambule Ethernet (7 octets 10101010), du SFD (10101011) et de la sérialisation parallèle → série",
      "Justifier l'encodage en ligne (dérive d'horloge, composante continue) et comparer NRZ, Manchester, 4B/5B–8b/10b et PAM-4",
      "Décrire la conversion physique sur paire torsadée cuivre (1000BASE-T), fibre optique (monomode/multimode) et onde radio (Wi-Fi OFDM/QAM)",
      "Calculer et distinguer rigoureusement temps de sérialisation (Taille / Débit) et délai de propagation (~200 000 km/s), atténuation et SNR",
      "Dérouler la réception PHY : photodétection / ADC, verrouillage de phase PLL sur le préambule, SFD et remise des octets à la couche 2",
    ],
    steps: [
      {
        id: "p2-9-s1",
        badge: "ÉMISSION · SYNCHRONISATION L1",
        title: "Préambule (7 × 10101010), SFD & sérialisation",
        description:
          "Au bas de la pile, le composant matériel PHY reçoit du contrôleur MAC les octets de la trame Ethernet (1 518 octets). Sur un lien physique, il n'existe pas de fil d'horloge séparé : le récepteur devra deviner le rythme exact des bits à partir du signal lui-même. Le PHY préfixe donc chaque trame de 8 octets physiques dédiés à la synchronisation :\n\n• Préambule (7 octets = 56 bits alternés 10101010...) créant une oscillation régulière pour caler l'horloge du récepteur.\n• SFD (Start Frame Delimiter, 1 octet = 10101011) dont les deux derniers bits « 11 » rompent l'alternance et annoncent que le bit suivant est le tout premier bit de MAC Destination.\n\nLe bloc SerDes (Serializer/Deserializer) convertit ensuite les octets parallèles du bus interne en un flux strictement série de bits (PDU de couche 1), suivi d'un silence inter-trame obligatoire (IPG — Interpacket Gap de 96 bit-times, soit 12 octets).",
        operations: [
          "Ajout en tête des 7 octets de Préambule (10101010 × 7) et de l'octet SFD (10101011)",
          "Conversion parallèle → série des octets de la trame par l'étage SerDes",
          "Respect de l'espacement minimal inter-trame (IPG = 12 octets) après la queue FCS",
        ],
        active: [
          "tx-board",
          "mac-tx",
          "phy-tx",
          "osc-pad",
          "link-mac-phy-tx",
          "lbl-sfd-tx",
        ],
        packet: {
          from: "port-mac-tx",
          to: "port-phy-tx-in",
          label: "Octets Trame → SerDes",
          tone: "request",
          shape: "dot",
          labelOffset: { x: 0, y: -24 },
        },
        metrics: [
          { label: "PDU Couche 1", value: "Bits (flux série)" },
          { label: "Préambule + SFD", value: "7 o (10101010) + 1 o (10101011)" },
          { label: "Total sur le fil", value: "1518 + 8 + 12 (IPG) = 1538 o" },
        ],
        headers: [
          {
            layer: 1,
            name: "Encadrement physique IEEE 802.3",
            fields: [
              "Préambule : 7 × 10101010 (56b)",
              "SFD : 10101011 (8b)",
              "Bits de la Trame Ethernet + FCS",
              "IPG : silence 96 bits (12 o)",
            ],
            state: "added",
          },
        ],
      },
      {
        id: "p2-9-s2",
        badge: "ÉMISSION · CODAGE EN LIGNE",
        title: "Encodage en ligne : NRZ, Manchester, 8b/10b et PAM-4",
        description:
          "Pourquoi ne pas traduire naïvement 1 par +V et 0 par 0 V ? Parce qu'une longue suite de zéros (ex. bourrage d'un paquet) priverait le récepteur de toute transition électrique, provoquant un glissement d'horloge (clock drift), tandis qu'une valeur moyenne non nulle crée une composante continue (DC wander) bloquée par les transformateurs d'isolement des ports Ethernet.\n\nL'encodage en ligne résout ces deux contraintes physiques :\n• NRZ (Non-Return-to-Zero) : 2 niveaux simples, nécessite un embrouilleur (scrambler, ex. 64b/66b en 10G) pour briser les suites monotones.\n• Manchester (10BASE-T) : transition garantie au milieu de chaque bit (horloge auto-portée, mais débit en Bauds double du débit binaire).\n• 4B/5B (100BASE-TX) et 8b/10b (1000BASE-X) : dictionnaires remplaçant 4 bits par 5 (ou 8 par 10) pour borner le nombre de zéros consécutifs et équilibrer les polarités.\n• PAM-4 (Pulse Amplitude Modulation à 4 niveaux : 00, 01, 10, 11, utilisé en 100G/400G) : code 2 bits par symbole pour doubler la capacité à bande passante égale.",
        tip:
          "Ne confondez pas débit binaire (en bit/s) et rapidité de modulation (en Bauds = symboles/s) : en PAM-4, un canal à 26,56 GBaud transporte 53,12 Gb/s !",
        operations: [
          "Suppression des longues suites sans transition pour maintenir la synchronisation d'horloge",
          "Équilibrage spectral sans composante continue (baseline wander nul)",
          "Traduction des bits en symboles codés (transitions Manchester, blocs 8b/10b ou 4 paliers PAM-4)",
        ],
        active: ["tx-board", "phy-tx", "osc-pad", "lbl-line-code"],
        metrics: [
          { label: "Manchester", value: "1 bit / 2 transitions (auto-horloge)" },
          { label: "4B/5B · 8b/10b", value: "Surcoût 20–25 % · DC équilibré" },
          { label: "PAM-4 (100G+)", value: "4 niveaux = 2 bits / symbole" },
        ],
        headers: [
          {
            layer: 1,
            name: "Étage PCS / Codage en ligne",
            fields: [
              "NRZ (2 niveaux + scrambler)",
              "Manchester (front par bit)",
              "4B/5B & 8b/10b (blocs équilibrés)",
              "PAM-4 (paliers −3, −1, +1, +3)",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-9-s3",
        badge: "MÉDIUM 1/2 · CUIVRE RJ45",
        title: "Paire torsadée cuivre (1000BASE-T) : signal différentiel",
        description:
          "Une fois les symboles formés, l'émetteur les adapte au médium physique choisi. Sur un câble cuivre à paires torsadées (Cat6 / RJ45 en 1000BASE-T, portée jusqu'à 100 m), le PHY injecte une tension électrique différentielle sur chaque paire de brins (+V sur le fil D+ et −V sur le fil D−).\n\nLe torsadage hélicoïdal des deux fils expose les deux conducteurs de façon quasi identique aux perturbations électromagnétiques externes : à l'arrivée, un amplificateur soustracteur calcule (V+ − V−), annulant le bruit de mode commun tout en doublant l'amplitude utile ! En Gigabit cuivre (1000BASE-T), les 4 paires transmettent simultanément en bidirectionnel (full-duplex avec annulation d'écho hybride) à 125 MBaud en modulation PAM-5 avec codage treillis.",
        operations: [
          "Génération de tensions opposées (+V / −V) sur chaque paire de cuivre torsadée",
          "Exploitation simultanée des 4 paires en full-duplex avec annulation d'écho (1000BASE-T)",
          "Immunité au bruit électromagnétique externe par soustraction différentielle",
        ],
        active: [
          "phy-tx",
          "med-copper",
          "phy-rx",
          "osc-pad",
          "link-tx-copper",
          "link-copper-rx",
        ],
        packet: {
          from: "port-phy-tx",
          to: "port-copper-mid",
          label: "Tension différentielle ±V (PAM-5)",
          tone: "request",
          shape: "dot",
          labelOffset: { x: -10, y: -24 },
        },
        metrics: [
          { label: "Standard Cuivre", value: "1000BASE-T (Cat5e/Cat6)" },
          { label: "Signal physique", value: "Électrique différentiel (±1 V)" },
          { label: "Portée nominale", value: "100 mètres max" },
        ],
        headers: [
          {
            layer: 1,
            name: "Médium Cuivre RJ45",
            fields: [
              "4 paires torsadées simultanées",
              "125 MBaud × 4 paires (PAM-5)",
              "Réjection du mode commun",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-9-s4",
        badge: "MÉDIUMS 2/2 · FIBRE & RADIO",
        title: "Fibre optique (silice) et ondes radio (Wi-Fi OFDM/QAM)",
        description:
          "Pour franchir des kilomètres ou s'affranchir de tout câble, la couche 1 dispose de deux autres grandes familles physiques :\n\n• Fibre optique (transceiver SFP+/QSFP) : une diode laser ou VCSEL convertit les symboles en impulsions lumineuses infrarouges guidées par réflexion totale interne dans un cœur en silice ultra-pure. La fibre multimode (OM3/OM4, cœur 50 µm, λ = 850 nm) couvre les salles serveurs (100–400 m), tandis que la fibre monomode (OS2, cœur 9 µm, λ = 1310 ou 1550 nm) élimine la dispersion modale et porte à 10–80 km sans sensibilité aux champs électromagnétiques.\n• Radio Wi-Fi (IEEE 802.11ax/be sur 2,4 / 5 / 6 GHz) : l'émetteur module simultanément la phase et l'amplitude d'ondes électromagnétiques en quadrature (QAM, jusqu'à 1024-QAM ou 4096-QAM) réparties sur des centaines de sous-porteuses orthogonales (OFDM / OFDMA) sur un canal hertzien partagé (half-duplex).",
        operations: [
          "Fibre optique : modulation laser (850 nm multimode / 1310–1550 nm monomode) dans la silice",
          "Radio Wi-Fi : modulation amplitude/phase QAM sur sous-porteuses orthogonales OFDM",
          "Adaptation automatique du schéma de modulation (MCS) selon la qualité radio",
        ],
        active: [
          "phy-tx",
          "med-fiber",
          "med-radio",
          "phy-rx",
          "osc-pad",
          "link-tx-fiber",
          "link-fiber-rx",
          "link-tx-radio",
          "link-radio-rx",
        ],
        packet: {
          from: "port-phy-tx",
          to: "port-phy-rx",
          label: "Impulsions λ 1310 nm / Porteuses OFDM",
          tone: "control",
          shape: "dot",
          labelOffset: { x: 0, y: -26 },
        },
        metrics: [
          { label: "Fibre Monomode", value: "OS2 · 9 µm · 1310/1550 nm (≥10 km)" },
          { label: "Fibre Multimode", value: "OM4 · 50 µm · 850 nm (datacenter)" },
          { label: "Wi-Fi (802.11)", value: "Ondes RF · OFDM + QAM" },
        ],
        headers: [
          {
            layer: 1,
            name: "Transceivers Optique & RF",
            fields: [
              "Optique : Laser VCSEL/DFB → Photons",
              "Radio : Constellation QAM + OFDM",
              "Zéro couplage électromagnétique sur fibre",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-9-s5",
        badge: "PHYSIQUE · DÉBIT VS LATENCE",
        title: "Sérialisation vs Propagation (~200 000 km/s) & SNR",
        description:
          "En ingénierie réseau, confondre débit (bande passante) et latence est une erreur classique. Le délai total sur un lien physique additionne deux grandeurs indépendantes :\n\n1) Temps de sérialisation (T_ser = Taille / Débit) : durée nécessaire pour pousser tous les bits sur le fil. Pour 1 538 octets (12 304 bits), T_ser vaut 12,3 µs à 1 Gb/s et tombe à 1,23 µs à 10 Gb/s.\n2) Délai de propagation (T_prop = Distance / v) : temps de parcours de l'onde d'un bout à l'autre du médium. Dans la silice (indice de réfraction n ≈ 1,47) comme dans le cuivre, le signal se propage à environ v ≈ 200 000 km/s (deux tiers de c dans le vide), soit 5 µs par kilomètre : sur une fibre transcontinentale de 1 000 km, T_prop vaut 5 ms incompressibles, même avec une interface à 400 Gb/s !\n\nEn chemin, le signal subit une atténuation (en dB/km) et du bruit thermique : la loi de Shannon-Hartley C = B · log₂(1 + SNR) borne physiquement le débit maximal extractible selon le rapport signal/bruit (SNR).",
        tip:
          "Un ping Paris–New York (~6 000 km de fibre sous-marine, soit 12 000 km aller-retour) ne pourra jamais descendre sous 12 000 / 200 000 = 60 ms en fibre silice, quelle que soit la montée en débit !",
        operations: [
          "Calcul de sérialisation : 12 304 bits / 10^9 b/s = 12,3 µs (inversement proportionnel au débit)",
          "Calcul de propagation : Distance / 200 000 km/s = 5 µs/km (borné par la physique du milieu)",
          "Évaluation du bilan de liaison optique/électrique (atténuation dB et marge SNR)",
        ],
        active: [
          "med-copper",
          "med-fiber",
          "med-radio",
          "osc-pad",
          "link-tx-fiber",
          "link-fiber-rx",
          "lbl-prop-delay",
        ],
        packet: {
          from: "port-fiber-mid",
          to: "port-phy-rx",
          label: "v ≈ 200 000 km/s (5 µs/km)",
          tone: "encap",
          shape: "dot",
          labelOffset: { x: 10, y: -24 },
        },
        metrics: [
          { label: "Sérialisation (1G)", value: "12 304 b / 1 Gb/s = 12,3 µs" },
          { label: "Propagation", value: "~200 000 km/s (5 µs / km)" },
          { label: "Limite théorique", value: "C = B · log₂(1 + SNR)" },
        ],
        headers: [
          {
            layer: 1,
            name: "Bilan temporel & énergétique",
            fields: [
              "T_ser = L / R (dépend du débit)",
              "T_prop = d / v (fixé par la physique)",
              "Atténuation (dB/km) & Rapport SNR",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-9-s6",
        badge: "RÉCEPTION · PLL & SFD",
        title: "Photodétection / ADC et verrouillage de phase (PLL)",
        description:
          "À l'extrémité réceptrice (Serveur ou Routeur distant), le composant PHY capte l'énergie physique incidente : une photodiode PIN/APD convertit les impulsions lumineuses en courant électrique (sur fibre), ou un convertisseur analogique-numérique rapide (ADC couplé à un égaliseur DSP) échantillonne la tension différentielle ou le signal radio démodulé.\n\nDès les premières alternances « 10101010 » du Préambule, le circuit CDR (Clock and Data Recovery) ajuste la fréquence et la phase de son oscillateur local via une boucle à verrouillage de phase (PLL — Phase-Locked Loop) pour échantillonner chaque symbole en son centre exact (ouverture maximale du « diagramme de l'œil »). Dès que le comparateur reconnaît le motif final « 10101011 » du SFD, le cadrage bit est verrouillé et le Préambule + SFD sont consommés par la couche 1.",
        operations: [
          "Conversion photonique/électrique et échantillonnage analogique-numérique (ADC + égalisation)",
          "Asservissement de l'horloge locale par boucle à verrouillage de phase (PLL) sur le Préambule",
          "Reconnaissance du délimiteur SFD (10101011) marquant la frontière exacte du premier octet L2",
        ],
        active: ["rx-board", "phy-rx", "osc-pad", "link-fiber-rx", "lbl-pll-rx"],
        metrics: [
          { label: "Étage d'entrée", value: "Photodiode / ADC + DSP" },
          { label: "Horloge RX", value: "PLL verrouillée sur 10101010" },
          { label: "Cadrage trame", value: "SFD 10101011 détecté & retiré" },
        ],
        headers: [
          {
            layer: 1,
            name: "Préambule + SFD (8 octets)",
            fields: [
              "56 bits d'asservissement PLL",
              "SFD 10101011 validé",
              "En-tête physique consommé",
            ],
            state: "removed",
          },
        ],
      },
      {
        id: "p2-9-s7",
        badge: "RÉCEPTION · REMISE COUCHE 2",
        title: "Décodage en ligne, désérialisation & remise à la Couche 2",
        description:
          "L'horloge étant verrouillée et le SFD franchi, le sous-étage PCS récepteur applique l'opération inverse du codage en ligne (décodage PAM-4 / 8b10b / Manchester ou désembrouillage) afin de restituer le flux binaire pur composé de 0 et de 1 logiques.\n\nLe désérialiseur regroupe ces bits série par paquets parallèles de 8 bits (octets alignés depuis la fin du SFD) jusqu'à la détection de la fin de porteuse / début de l'Interpacket Gap. Ce bloc d'octets reconstitué — de MAC Destination jusqu'aux 4 octets du FCS inclus — est immédiatement transféré au contrôleur MAC (couche 2), bouclant ainsi le voyage physique du signal.",
        operations: [
          "Décodage en ligne inverse (symboles physiques → flux binaire logique 0/1)",
          "Désérialisation série → parallèle en octets alignés à partir du SFD",
          "Remise intégrale des 1 518 octets de la trame au contrôleur MAC (couche 2) pour contrôle FCS",
        ],
        active: [
          "rx-board",
          "phy-rx",
          "mac-rx",
          "osc-pad",
          "link-phy-mac-rx",
          "lbl-l2-handoff",
        ],
        packet: {
          from: "port-phy-rx-out",
          to: "port-mac-rx",
          label: "Octets reconstitués → MAC L2",
          tone: "response",
          shape: "cube",
          labelOffset: { x: 0, y: -26 },
        },
        metrics: [
          { label: "Décodage PCS", value: "Symboles → Bits logiques" },
          { label: "SerDes RX", value: "Série → Octets parallèles (8b)" },
          { label: "Livraison L2", value: "Trame Ethernet (1 518 o) → MAC" },
        ],
        headers: [
          {
            layer: 2,
            name: "Trame Ethernet remise à la Couche 2",
            fields: [
              "Dst MAC (6 o)",
              "Src MAC (6 o)",
              "EtherType 0x0800 (2 o)",
              "Payload IPv4 (1 500 o)",
              "FCS à vérifier (4 o)",
            ],
            state: "active",
          },
        ],
      },
    ],
  },
  {
    slug: "recapitulatif-osi",
    number: "2.10",
    title: "Récapitulatif animé : synthèse intégrale des 7 couches OSI",
    subtitle:
      "Parcours synchronisé de la tour isométrique et du tableau synoptique : PDU, adressage, équipements et protocoles de L7 à L1.",
    durationMinutes: 12,
    level: "Fondamental",
    osiFocus: "Synthèse Couches 7 → 1",
    sceneKey: "p2-10",
    stepDurationMs: 5200,
    objectives: [
      "Relier instantanément chacune des 7 couches OSI à son unité de données (PDU) exacte",
      "Associer à chaque niveau son schéma d'adressage (URI, Ports 16b, IP CIDR, MAC 48b + VLAN, signal physique)",
      "Identifier jusqu'à quelle couche inspectent un Switch L2, un Routeur L3, un Pare-feu L4 ou un Reverse Proxy L7",
      "Synthétiser la correspondance entre le modèle de référence OSI (7 couches) et la pile réelle TCP/IP (4/5 couches)",
    ],
    steps: [
      {
        id: "p2-10-s0",
        badge: "VUE D'ENSEMBLE · 7 COUCHES",
        title: "Architecture complète : encapsulation L7 → L1",
        description:
          "Le modèle OSI (ISO/IEC 7498-1) découpe une communication réseau complexe en 7 couches indépendantes. À l'émission, chaque couche N offre un service à la couche N+1 en encapsulant ses données dans sa propre unité protocolaire (PDU) munie d'un en-tête (et d'une queue FCS en couche 2) ; à la réception, la pile adverse remonte de L1 à L7 en vérifiant et retirant chaque enveloppe dans l'ordre inverse.\n\nParcourez les étapes suivantes (ou cliquez directement sur une ligne du tableau synoptique sous la scène) pour inspecter couche par couche son PDU, son système d'adressage, ses équipements matériels/logiciels et ses protocoles phares. En production TCP/IP, les couches hautes 5–6–7 sont le plus souvent intégrées au sein des bibliothèques applicatives (TLS + HTTP), tandis que les couches basses 4–3–2–1 structurent le noyau de l'OS, les cartes réseau, les switches et les routeurs.",
        tip:
          "Cliquez sur n'importe quelle ligne du tableau récapitulatif sous le canevas pour isoler instantanément la couche correspondante dans la tour 3D !",
        operations: [
          "Encapsulation descendante côté émetteur : Données → Segment → Paquet → Trame → Bits",
          "Traversée des équipements intermédiaires selon leur hauteur maximale d'inspection (L1, L2, L3, L7)",
          "Désencapsulation montante côté récepteur avec validation d'intégrité et démultiplexage à chaque palier",
        ],
        active: [
          "tower-base",
          "osi-l7",
          "osi-l6",
          "osi-l5",
          "osi-l4",
          "osi-l3",
          "osi-l2",
          "osi-l1",
          "link-wire",
        ],
        packet: {
          from: "osi-l7",
          to: "osi-l1",
          label: "Encapsulation L7 → L1",
          tone: "encap",
          shape: "cube",
          labelOffset: { x: 0, y: -26 },
        },
        metrics: [
          { label: "Couches hautes (7–5)", value: "Application, Présentation, Session" },
          { label: "Couche charnière (4)", value: "Transport de bout en bout" },
          { label: "Couches basses (3–1)", value: "Réseau, Liaison, Physique" },
        ],
      },
      {
        id: "p2-10-s1",
        badge: "COUCHE 7 · APPLICATION",
        title: "Couche 7 — Application (Données / Message)",
        description:
          "Point d'entrée direct des processus logiciels (navigateur, client mail, API microservice), la couche 7 définit la sémantique métier des échanges : verbes de requête, codes de statut, résolution de noms et en-têtes applicatifs. Elle ne désigne pas l'application graphique elle-même, mais le protocole réseau qu'elle parle.\n\n• PDU : Données / Message applicatif.\n• Adressage : URI / URL, noms de domaine complets (FQDN), adresses de courriel.\n• Équipements : Reverse Proxy L7 (Nginx, Envoy, HAProxy), WAF (Web Application Firewall), Ingress Controller Kubernetes, passerelles API.\n• Protocoles : HTTP/1.1, HTTP/2, HTTP/3, DNS, DHCP, SMTP/IMAP, SSH, BGP (applicatif de routage).",
        operations: [
          "Formulation de la requête métier (ex. GET /cours HTTP/2, Host: cloud.example.edu)",
          "Résolution préalable du FQDN en adresse IP via DNS",
          "Inspection possible par les répartiteurs de charge et pare-feux applicatifs (L7)",
        ],
        active: ["osi-l7"],
        packet: {
          from: "osi-l7",
          to: "osi-l6",
          label: "Message HTTP / DNS",
          tone: "request",
          shape: "dot",
          labelOffset: { x: 18, y: -20 },
        },
        metrics: [
          { label: "PDU L7", value: "Données / Message" },
          { label: "Adressage", value: "URI · FQDN (Host)" },
          { label: "Équipements", value: "Reverse Proxy, WAF, Ingress" },
        ],
        headers: [
          {
            layer: 7,
            name: "Couche 7 · Application",
            fields: [
              "HTTP/1.1 · HTTP/2 · HTTP/3",
              "DNS · DHCP · SSH · SMTP",
              "GET /index.html · Status 200",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-10-s2",
        badge: "COUCHE 6 · PRÉSENTATION",
        title: "Couche 6 — Présentation (Syntaxe, Chiffrement & Compression)",
        description:
          "La couche 6 garantit que les octets émis par l'architecture d'un système soient interprétables de manière identique par l'autre extrémité, indépendamment de ses conventions internes (boutisme big-endian / little-endian, jeux de caractères). Dans les architectures modernes, elle concentre trois missions critiques : la sérialisation, la compression et le chiffrement cryptographique.\n\n• PDU : Données formatées / Enregistrement chiffré.\n• Adressage / Identifiants : Types MIME (application/json), identifiants ALPN (h2), certificats X.509 (SAN / CN).\n• Équipements : Terminateurs TLS / SSL Offloaders, modules matériels HSM.\n• Protocoles & formats : Chiffrement AEAD de TLS 1.3 (AES-GCM, ChaCha20-Poly1305), X.509, UTF-8, JSON, Protocol Buffers (Protobuf), ASN.1, gzip / Brotli.",
        operations: [
          "Sérialisation indépendante de la machine (UTF-8, JSON, Protobuf) et compression (Brotli/gzip)",
          "Authentification du serveur par chaîne de certificats X.509",
          "Chiffrement intègre AEAD (TLS 1.3 Record Layer) protégeant la confidentialité de bout en bout",
        ],
        active: ["osi-l6"],
        packet: {
          from: "osi-l6",
          to: "osi-l5",
          label: "TLS 1.3 AEAD · UTF-8 / gzip",
          tone: "encap",
          shape: "dot",
          labelOffset: { x: 18, y: -20 },
        },
        metrics: [
          { label: "PDU L6", value: "Données formatées / chiffrées" },
          { label: "Identifiants", value: "MIME · X.509 SAN · ALPN" },
          { label: "Équipements", value: "Terminaison TLS, HSM" },
        ],
        headers: [
          {
            layer: 6,
            name: "Couche 6 · Présentation",
            fields: [
              "TLS 1.3 (AES-GCM / ChaCha20)",
              "Certificats X.509",
              "UTF-8 · JSON · Protobuf · Brotli",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-10-s3",
        badge: "COUCHE 5 · SESSION",
        title: "Couche 5 — Session (Dialogue, Jetons & Reprise)",
        description:
          "La couche 5 orchestre l'ouverture, le maintien, la synchronisation par points de reprise et la fermeture ordonnée du dialogue logique entre deux processus distants, au-dessus d'une ou plusieurs connexions de transport sous-jacentes.\n\n• PDU : Données de session.\n• Adressage / Identifiants : Session ID, Session Tickets TLS (reprise PSK 0-RTT), identifiants d'appel RPC.\n• Équipements : Passerelles RPC, proxys SOCKS5, contrôleurs de session SIP (SBC).\n• Protocoles & mécanismes : Poignée de main et reprise de session TLS, RPC / gRPC sessions, SOCKS5, NetBIOS, SIP (signalisation d'appel).",
        operations: [
          "Établissement et suivi de l'état de dialogue inter-applicatif",
          "Reprise rapide de session (ex. TLS Session Ticket / PSK) évitant une renégociation complète",
          "Fermeture propre (ex. TLS close_notify) prévenant les attaques par troncature",
        ],
        active: ["osi-l5"],
        packet: {
          from: "osi-l5",
          to: "osi-l4",
          label: "Session TLS / Dialogue RPC",
          tone: "control",
          shape: "dot",
          labelOffset: { x: 18, y: -20 },
        },
        metrics: [
          { label: "PDU L5", value: "Données de session" },
          { label: "Identifiants", value: "Session ID · Ticket PSK · Call ID" },
          { label: "Protocoles", value: "TLS Session, RPC, SOCKS5, SIP" },
        ],
        headers: [
          {
            layer: 5,
            name: "Couche 5 · Session",
            fields: [
              "TLS Handshake / Resumption",
              "RPC · SOCKS5 · SIP",
              "Points de synchronisation",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-10-s4",
        badge: "COUCHE 4 · TRANSPORT",
        title: "Couche 4 — Transport (Segment TCP / Datagramme UDP)",
        description:
          "Charnière entre les couches applicatives et le réseau d'acheminement, la couche 4 assure le multiplexage de processus à processus via les numéros de ports sur 16 bits, ainsi que — selon le protocole retenu — la fiabilité de bout en bout, le réordonnancement et la régulation du débit.\n\n• PDU : Segment (TCP) ou Datagramme (UDP).\n• Adressage : Ports 16 bits (0–1023 bien connus, 1024–49151 enregistrés, 49152–65535 éphémères).\n• Équipements : Pare-feux à états (stateful firewalls L4), répartiteurs de charge L4 (IPVS, eBPF/Cilium, AWS NLB), traducteurs NAT/PAT.\n• Protocoles : TCP (Three-Way Handshake, MSS, fenêtre glissante rwnd/cwnd, Checksum), UDP (8 octets sans connexion), QUIC, SCTP.",
        operations: [
          "Multiplexage/démultiplexage par ports source et destination (ex. 51422 → 443)",
          "TCP : connexion 3-way handshake, segmentation MSS, contrôle de flux (rwnd) et congestion (cwnd)",
          "UDP : envoi direct sans état en 8 octets pour DNS, VoIP, VXLAN et QUIC/HTTP3",
        ],
        active: ["osi-l4"],
        packet: {
          from: "osi-l4",
          to: "osi-l3",
          label: "Segment TCP :51422 → :443",
          tone: "request",
          shape: "cube",
          labelOffset: { x: 20, y: -20 },
        },
        metrics: [
          { label: "PDU L4", value: "Segment (TCP) / Datagramme (UDP)" },
          { label: "Adressage", value: "Ports 16 bits (0–65535)" },
          { label: "Équipements", value: "Firewall L4, Load Balancer L4, PAT" },
        ],
        headers: [
          {
            layer: 4,
            name: "Couche 4 · Transport",
            fields: [
              "TCP (20 o : Ports, Seq, Ack, Flags, Win, Cksum)",
              "UDP (8 o : Src, Dst, Len, Cksum)",
              "QUIC · SCTP",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-10-s5",
        badge: "COUCHE 3 · RÉSEAU",
        title: "Couche 3 — Réseau (Paquet IP & Routage inter-réseaux)",
        description:
          "La couche 3 interconnecte des sous-réseaux distincts à l'échelle mondiale. Elle attribue un adressage logique hiérarchique et sélectionne à chaque nœud intermédiaire le meilleur prochain saut (Next Hop) par correspondance du préfixe le plus long (Longest Prefix Match).\n\n• PDU : Paquet (ou datagramme IP).\n• Adressage : Adresses logiques IPv4 sur 32 bits (masque CIDR, ex. /24) et IPv6 sur 128 bits (ex. /64).\n• Équipements : Routeurs L3, commutateurs de niveau 3 (Switch L3), pare-feux réseau, concentrateurs VPN IPsec.\n• Protocoles : IPv4 (TTL, Protocol, Header Checksum, DF/MF), IPv6, ICMP / ICMPv6, protocoles de routage OSPF, IS-IS et BGP, IPsec.",
        operations: [
          "Encapsulation IP de bout en bout (Source IP → Destination IP) et test de masque CIDR (AND)",
          "Consultation des tables de routage / FIB par Longest Prefix Match pour élire le Next Hop",
          "Décrémentation de TTL à chaque routeur traversé et gestion du MTU (PMTUD / fragmentation)",
        ],
        active: ["osi-l3"],
        packet: {
          from: "osi-l3",
          to: "osi-l2",
          label: "Paquet IPv4 · TTL & CIDR",
          tone: "request",
          shape: "cube",
          labelOffset: { x: 20, y: -20 },
        },
        metrics: [
          { label: "PDU L3", value: "Paquet" },
          { label: "Adressage", value: "IPv4 (32b CIDR) · IPv6 (128b)" },
          { label: "Équipements", value: "Routeur L3, Switch L3" },
        ],
        headers: [
          {
            layer: 3,
            name: "Couche 3 · Réseau",
            fields: [
              "IPv4 (20 o : IHL, Len, Flags, TTL, Proto, Cksum, IPs)",
              "IPv6 (40 o)",
              "ICMP · OSPF · BGP · IPsec",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-10-s6",
        badge: "COUCHE 2 · LIAISON",
        title: "Couche 2 — Liaison de données (Trame, MAC, VLAN & FCS)",
        description:
          "La couche 2 assure le transfert fiable d'un nœud au nœud immédiatement adjacent sur un même segment local (domaine de diffusion). Contrairement au paquet IP conservé de bout en bout, la trame L2 est détruite et recréée à chaque traversée de routeur L3.\n\n• PDU : Trame (Frame).\n• Adressage : Adresses physiques MAC / EUI-48 sur 48 bits (ex. 52:54:00:a1:10:0a) + identifiant VLAN 802.1Q sur 12 bits (VID).\n• Équipements : Switch Ethernet L2 (table CAM en ASIC), pont Linux (bridge), carte réseau (NIC), point d'accès Wi-Fi.\n• Protocoles : Ethernet II (IEEE 802.3), VLAN IEEE 802.1Q, ARP (résolution IPv4 → MAC), STP/RSTP, LACP, Wi-Fi 802.11 MAC.",
        operations: [
          "Découverte de la MAC du voisin par ARP (Broadcast Request → Unicast Reply)",
          "Commutation port-à-port via la table CAM du Switch et isolation par tag VLAN 802.1Q",
          "Détection matérielle des erreurs de transmission grâce à la queue FCS (polynôme CRC-32)",
        ],
        active: ["osi-l2"],
        packet: {
          from: "osi-l2",
          to: "osi-l1",
          label: "Trame Ethernet II + FCS",
          tone: "control",
          shape: "cube",
          labelOffset: { x: 20, y: -20 },
        },
        metrics: [
          { label: "PDU L2", value: "Trame (En-tête + Queue FCS)" },
          { label: "Adressage", value: "MAC 48 bits + VID 802.1Q (12b)" },
          { label: "Équipements", value: "Switch L2 (CAM), Bridge, NIC" },
        ],
        headers: [
          {
            layer: 2,
            name: "Couche 2 · Liaison",
            fields: [
              "Ethernet II (Dst MAC, Src MAC, 802.1Q, EtherType, FCS)",
              "ARP (0x0806) · STP · Wi-Fi 802.11",
            ],
            state: "active",
          },
        ],
      },
      {
        id: "p2-10-s7",
        badge: "COUCHE 1 · PHYSIQUE",
        title: "Couche 1 — Physique (Bits, Codage & Signaux sur le médium)",
        description:
          "Fondation matérielle de toute l'informatique distribuée, la couche 1 convertit la suite d'octets de la trame en grandeurs physiques mesurables (tensions différentielles, impulsions photoniques ou ondes électromagnétiques) et assure le verrouillage d'horloge bit-à-bit entre émetteur et récepteur.\n\n• PDU : Bits (et symboles modulés).\n• Adressage : Aucun adressage logique (port physique de brassage, paire de cuivre, longueur d'onde λ WDM, canal fréquentiel RF).\n• Équipements : Puce PHY/SerDes, transceivers optiques SFP+/QSFP28, fibre monomode/multimode, câble cuivre RJ45 Cat6A, répéteur, concentrateur (Hub), antennes radio.\n• Standards & codages : Préambule + SFD, NRZ, Manchester, 4B/5B, 8b/10b, 64b/66b, PAM-4, 1000BASE-T, 10GBASE-SR/LR, OFDM/QAM.",
        operations: [
          "Ajout du Préambule (7 × 10101010) + SFD (10101011) pour verrouiller la PLL du récepteur",
          "Codage en ligne équilibré (Manchester, 8b/10b, PAM-4) et modulation cuivre / fibre / radio",
          "Propagation physique (~200 000 km/s dans fibre/cuivre) soumise à l'atténuation et au SNR",
        ],
        active: ["osi-l1"],
        packet: {
          from: "osi-l1",
          to: "wire-out",
          label: "Flux binaire · Signaux L1",
          tone: "response",
          shape: "dot",
          labelOffset: { x: 18, y: 24 },
        },
        metrics: [
          { label: "PDU L1", value: "Bits / Symboles physiques" },
          { label: "Adressage", value: "Aucun (port, longueur d'onde λ, RF)" },
          { label: "Équipements", value: "PHY, SFP+, Fibre, RJ45, Hub" },
        ],
        headers: [
          {
            layer: 1,
            name: "Couche 1 · Physique",
            fields: [
              "Préambule + SFD (8 o)",
              "NRZ · Manchester · 8b/10b · PAM-4",
              "1000BASE-T · Fibre OS2/OM4 · OFDM/QAM",
            ],
            state: "active",
          },
        ],
      },
    ],
  },
];

