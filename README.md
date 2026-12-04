# Abricot — Front-end du SaaS de gestion de projets boosté à l'IA

Interface Next.js (TypeScript) de l'application **Abricot** : gestion de projets et de tâches
collaboratives, avec génération automatique de tâches par IA (RAG LlamaIndex.TS + Google Gemini).

> Projet OpenClassrooms — Option B : « Développez un SaaS de gestion de tâches boosté à l'IA ».

## Fonctionnalités

- **Authentification** : inscription, connexion, déconnexion, routes protégées.
- **Mon compte** : modification du nom, du prénom, de l'email et du mot de passe.
- **Projets** : création (le créateur devient administrateur), liste avec progression,
  modification et gestion des contributeurs (administrateurs), suppression (propriétaire).
- **Tâches** : création, modification, suppression, statut, échéance, personnes assignées,
  commentaires ; vue Liste et vue Calendrier, filtre par statut et recherche.
- **Tableau de bord** : tâches assignées (les plus urgentes d'abord) en vue Liste ou Kanban
  (tâches du mois par statut).
- **IA** : à partir d'une description libre, l'IA propose des tâches en s'appuyant sur les
  tâches déjà présentes dans le projet (RAG). Elles peuvent être modifiées ou supprimées
  avant d'être ajoutées au projet.

## Prérequis

- Node.js 20.9 ou plus récent
- Le [backend Abricot](https://github.com/OpenClassrooms-Student-Center/dev-react-P10) lancé
  sur `http://localhost:8000`
- Une clé API [Google Gemini](https://aistudio.google.com/apikey), gratuite et sans carte
  bancaire (ou une clé [Mistral](https://console.mistral.ai) avec du crédit prépayé, voir plus bas)

## Installation

### 1. Backend

```bash
git clone https://github.com/OpenClassrooms-Student-Center/dev-react-P10.git abricot-backend
cd abricot-backend
cp .env.example .env        # puis changer la valeur de JWT_SECRET
npm install
npx prisma generate
npx prisma migrate deploy
npm run seed                # comptes de test, mot de passe : P@ssword123
npm run dev                 # http://localhost:8000
```

### 2. Front-end

```bash
git clone <url-de-ce-depot> abricot-frontend
cd abricot-frontend
cp .env.example .env.local  # puis renseigner GEMINI_API_KEY
npm install
```

Le front-end tourne sur le **port 8001**, l'une des origines autorisées par le backend.

| Commande         | Rôle                                             |
| ---------------- | ------------------------------------------------ |
| `npm run dev`    | serveur de développement (http://localhost:8001) |
| `npm run build`  | build de production                              |
| `npm start`      | serveur de production (http://localhost:8001)    |
| `npm run lint`   | ESLint                                           |
| `npm run format` | Prettier                                         |

Compte de démonstration : `alice@example.com` / `P@ssword123`.

## Architecture

```
src/
├── pages/                 Routes (Pages Router, comme dans la documentation fournie)
│   ├── api/
│   │   ├── auth/          login, register, logout : posent / suppriment le cookie de session
│   │   ├── backend/       passerelle vers le backend (ajoute le JWT lu dans le cookie)
│   │   └── ai/            génération de tâches par IA (côté serveur uniquement)
│   ├── login, signup, dashboard, account, 404
│   └── projects/          liste et page d'un projet
├── proxy.ts               protection des routes (anciennement « middleware »)
├── components/            ui/ (briques réutilisables), layout/, auth/, projects/, tasks/
├── hooks/                 utilisateur connecté (contexte React)
├── lib/                   client HTTP, session, fonctions métier, pipeline IA
├── styles/                variables de la maquette + styles des pages
└── types/                 types TypeScript des données du backend
```

### Authentification et sécurité

- Le JWT renvoyé par le backend est stocké dans un **cookie httpOnly** (`SameSite=Lax`,
  `Secure` en production) : il n'est jamais lisible par le JavaScript du navigateur
  (pas de `localStorage`), ce qui le protège du vol par XSS.
- Le navigateur ne parle jamais directement au backend : il passe par `/api/backend/*`,
  qui ajoute l'en-tête `Authorization`. Si le backend répond 401, le cookie est effacé.
- `src/proxy.ts` redirige vers `/login` toute visite d'une page protégée sans session valide
  (vérification « optimiste » de la présence et de l'expiration du JWT). La vérification de
  la signature reste faite par le backend à chaque requête.
- Mauvais identifiants et compte inexistant renvoient volontairement le même message.

### Génération de tâches par IA (RAG)

Le pipeline (`src/lib/ai/task-generator.ts`) s'exécute **uniquement côté serveur**, dans
l'API route `/api/ai/generate-tasks` : la clé API n'est jamais envoyée au navigateur.

1. **Chargement** : les tâches existantes du projet deviennent des `Document` LlamaIndex.
2. **Indexation** : elles sont vectorisées (`gemini-embedding-001`) dans un `VectorStoreIndex`
   en mémoire.
3. **Récupération** : les 5 tâches les plus proches du prompt sont retrouvées.
4. **Génération** : `gemini-3.5-flash-lite` reçoit le prompt et ce contexte, et répond en JSON,
   validé et nettoyé avant d'être renvoyé.

Gestion des erreurs : clé absente, quota dépassé (402/429), clé invalide, service indisponible
(une relance automatique en cas d'erreur passagère), délai dépassé (45 s), réponse inexploitable.
La cause d'origine est journalisée côté serveur, jamais renvoyée au navigateur.

#### Choix du fournisseur d'IA

Le cours recommande Mistral, « mais libre à vous d'utiliser le LLM de votre choix ».
Depuis novembre 2026, l'API Mistral n'est plus incluse dans le plan gratuit : elle demande
un crédit prépayé (sinon erreur 402 `billing_no_api_budget_configured`). Le projet utilise
donc **Google Gemini**, qui propose une offre gratuite officielle, via le client LlamaIndex.TS.

Le fournisseur se choisit avec la variable `AI_PROVIDER` (`src/lib/ai/providers.ts`) :
`gemini` (par défaut) ou `mistral` (`mistral-small-latest` + `mistral-embed`, avec
`MISTRAL_API_KEY`). Le reste de la RAG est identique.

Avec l'offre gratuite, Google peut utiliser les requêtes pour améliorer ses modèles :
à réserver à des données de démonstration.

### Accessibilité (WCAG 2.1 AA)

- Navigation complète au clavier, focus visible, lien d'évitement « Aller au contenu ».
- Modales : `role="dialog"`, focus piégé (Tab / Maj+Tab bouclent), Échap pour fermer,
  focus rendu au bouton d'origine.
- Champs étiquetés, erreurs reliées par `aria-describedby`, messages dynamiques via `aria-live`.
- Audit axe-core : 0 violation sur toutes les pages et toutes les modales.
- Couleurs de la maquette légèrement assombries là où le contraste était inférieur à 4,5:1
  (orange des petits textes, gris secondaire, couleurs des statuts).

## Librairies utilisées

| Librairie             | Pourquoi                                                                  |
| --------------------- | ------------------------------------------------------------------------- |
| `next`, `react`       | framework imposé par les spécifications                                   |
| `llamaindex`          | framework de RAG imposé (Document, VectorStoreIndex, retriever)           |
| `@llamaindex/google`  | client Gemini (LLM + embeddings) de LlamaIndex.TS, fournisseur par défaut |
| `@llamaindex/mistral` | client Mistral de LlamaIndex.TS, utilisable avec `AI_PROVIDER=mistral`    |
| `cookie`              | sérialiser le cookie httpOnly (exemple de la doc d'authentification Next) |
| `eslint`, `prettier`  | qualité et formatage du code                                              |

Pas de librairie de composants : la modale, les notifications et la liste de sélection
multiple sont écrites à la main pour maîtriser leur accessibilité.
Les styles utilisent des **CSS Modules** et des variables CSS reprises de la maquette.

Versions épinglées : `cookie@1.1.1` (la v2 a renommé `serialize`/`parse` utilisés par la
documentation Next), `llamaindex@0.12.1`, `@llamaindex/google@0.4.1` et
`@llamaindex/mistral@0.1.23` (ces deux clients sont marqués « deprecated » sur npm depuis
mars 2026, mais restent ceux documentés par LlamaIndex.TS et compatibles avec cette version).
La liste de modèles intégrée à `@llamaindex/google` date de mars 2026 : les modèles récents
(`gemini-3.5-flash-lite`, `gemini-embedding-001`) sont donc indiqués explicitement.

## Écarts avec les spécifications ou la maquette

- **Tableau de bord** : la maquette propose deux vues (Liste, Kanban) ; la troisième vue des
  spécifications (projets ayant des tâches assignées) n'y figure pas. J'ai suivi la maquette.
- **Mon compte** : le backend ne stocke qu'un champ « nom ». Il est découpé en Prénom / Nom
  à l'affichage. Changer de mot de passe demande le mot de passe actuel (règle du backend) :
  ce champ apparaît dès qu'un nouveau mot de passe est saisi. Un bouton « Se déconnecter »
  a été ajouté (absent de la maquette).
- **Mot de passe oublié** : le backend ne propose pas de réinitialisation ; le lien affiche
  un message d'aide.
- **Vue Calendrier** (page projet) : pas de maquette détaillée ; les tâches sont regroupées
  par jour d'échéance.
- **Suppression de projet** : absente de la maquette, ajoutée dans la modale de modification
  (propriétaire uniquement).
- **Page 404** : pas de maquette ; elle reprend le style des écrans de connexion.
