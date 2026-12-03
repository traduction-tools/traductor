# Éditeur critique 

Ce petit outil javascript vanille est né d'une sympathique rencontre entre Simon Apartis, responsable d'accompagnement informatique au CIS, philosophe de formation, et Valentin Kretz, professeur de philosophie et doctorant en littérature, études germaniques et philosophie (voir plus [ci-dessous](#%F0%9F%91%A5-Cr%C3%A9dits-amp-attribution)) à l'occasion des [rencontres interdisciplinaires de la jeune recherche franco-allemande](https://ifra-francfort.fr/fr/fr/rencontre-interdisciplinaire-de-la-jeune-recherche-franco-allemande) qui se sont tenues à Paris les 22 et 23 janvier 2026. 

Dans le cadre d'un travail doctoral sur l'épistémologie de la traduction de textes des sciences humaines et sociales, Valentin traduit un texte majeur de Benjamin, *Die Aufgabe des Übersetzers*, initialement publié par Benjamin comme "Vor-wort" de sa traduction des *Tableaux Parisiens* de Baudelaire. Texte canonique s'il en est, que nombre traducteurs ont tâché de traduire... Il fallait donc pouvoir comparer plusieurs dizaines de traductions d'un seul coup d'oeil.

En recourant intelligemment à l'IA et ses compétences de développeur web, Simon lui a proposé de développer une interface pour comparer plusieurs traductions d'un même texte source, phrase par phrase, généré en parsant un fichier markdown qui suive la micro-syntaxe la plus simple possible.

La logique de parsing et d'affichage ont été concues selon le même principe de simplicité et de rapidité : une page web statique, écrite en javascript vanille seulement, sans dépendance, ni build, ni framework; et donc faciles à moduler et à faire évoluer. 

## ✨ Fonctionnalités

- **Vue côte à côte** : texte source à gauche, traductions regroupées par traducteur à droite
- **Navigation par segment** : avancer de 1, 2, 3 phrases ou paragraphe entier
- **Filtrage des traductions** : sélectionner certains traducteurs
- **Redimensionnement des volets** : séparateur draggable entre source et traductions
- **Taille de police ajustable** : de 50 % à 200 %
- **100 % vanilla JS** : aucune dépendance, aucune build step

## 🧰 Tech stack

| Couche | Technologie |
|--------|-------------|
| Front | HTML5 + CSS3 + JavaScript (ES6+) vanilla |
| Parsing | Markdown maison (parser custom léger) |
| Stockage | Fichiers `.md` locaux (FileReader API) |
| Déploiement | Statique (hébergement web simple) |

## 📁 Structure du projet

```
traductor/
├── index.html      # Point d'entrée (structure des panneaux + contrôles)
├── styles.css      # Styles (variables CSS : --split, --font-scale, --space-scale)
├── app.js          # Toute la logique (voir ci-dessous)
├── readme.md
├── LICENCE-EUPL    # Licence du code source (EUPL 1.2)
└── LICENCE-CC      # Licence de l'interface (CC BY-NC-SA 4.0)
```

## 🧠 Architecture du code (`app.js`)

Un seul fichier JS organisé en sections clairement délimitées :

| Section | Rôle |
|---------|------|
| **État** | `doc`, `sentences`, `idx`, `state` (split, fontScale, segments visibles, traductions masquées) |
| **Parsing** | `parse(md)` transforme le Markdown en objet structuré ; `flattenSentences()` aplati les paragraphes en liste de phrases |
| **Sélection** | `visibleRange()` / `visibleSentences()` déterminent quelles phrases afficher selon le mode (1/2/3/para) |
| **Navigation** | `prev()` / `next()` / `goToPara()` + raccourcis clavier (← →) |
| **Filtres** | `buildTransFilters()` génère les checkboxes de traductions ; `setAllTrans()` pour tout cocher/décocher |
| **Rendu** | `render()` construit le HTML des deux panneaux : source à gauche (par segment), traductions à droite (groupées par traducteur) |
| **Chargement** | `loadFile()` lit un `.md` via FileReader et appelle `loadMarkdown()` |
| **Resizer** | `bindResizer()` gère le séparateur draggable (pointer events + clavier) |
| **Contrôles** | `bindControls()` branche tous les boutons, selects et raccourcis |

**Flux de données** : `fichier .md → parse() → doc → flattenSentences() → sentences → render() → panneaux HTML`

## 📄 Formattage du document source

### Métadonnées (en-tête YAML)

```yaml
---
title: Titre de l'œuvre
annotator: Votre nom
translations:
  - name: Trad. Dupont 1850
    lang: fr
---
```

### Corps du document

| Niveau | Syntaxe | Usage |
|--------|---------|-------|
| `##` | `## §1 — Titre` | Paragraphe |
| `###` | `### 1.1` | Phrase (texte source) |
| `####` | `#### traductions` | Section traductions |
| `#####` | `##### Nom de la trad` | Une traduction |

### Exemple complet

```markdown
---
title: De la tâche du traducteur
annotator: Valentin Kretz
translations:
  - name: Gandillac 1959
    lang: fr
  - name: Berman 2008
    lang: fr
---

## §1 — Introduction

### 1.1
Die Aufgabe des Übersetzers.

#### traductions
##### Gandillac 1959
La tâche du traducteur.

##### Berman 2008
La tâche du traducteur (commentaire sur l'original).
```

## 🚀 Utilisation

1. Rédiger ou importer un fichier `.md` au format ci-dessus
2. Ouvrir `index.html` dans un navigateur
3. Cliquer sur **Ouvrir** pour charger le fichier
4. Naviguer avec les flèches ou le sélecteur de paragraphe, filtrer les traductions, ajuster la taille de police

Aucun serveur, aucune installation.

## 📜 Licences

- **Code source** : [EUPL 1.2](https://github.com/traduction-tools/traductor/blob/main/LICENCE-EUPL)
- **Interface & design** : [CC BY-NC-SA 4.0](https://github.com/traduction-tools/traductor/blob/main/LICENCE-CC)

## 👥 Crédits & attribution

| Rôle | Nom |
|------|-----|
| Conception, développement & architecture | **Simon Apartis** (CIS, CNRS) — [cis.cnrs.fr/simon-apartis](https://cis.cnrs.fr/simon-apartis/) |
| Traduction, validation, co-conception | **Valentin Kretz** (Université de Lorraine) — [https://ecritures.univ-lorraine.fr/membres/doctorants/kretz](https://ecritures.univ-lorraine.fr/membres/doctorants/kretz)|

## 🔗 En savoir plus

- [Code source](https://github.com/traduction-tools/traductor)
- [EUPL 1.2](https://eupl.eu/)
- [Licence CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/)
