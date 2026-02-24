Format Markdown — Éditeur critique
Structure générale
---
(métadonnées YAML)
---
## §1 — Titre du paragraphe
### 1.1
Texte source de la phrase.
#### notes
> "segment" — commentaire
#### traductions
##### Nom de la traduction
Texte traduit.
1. Métadonnées (en-tête YAML)
---
title: Titre de l'œuvre
annotator: Votre nom
translations:
  - name: Trad. Dupont 1850
    lang: fr
---
Champ	Description
title	Titre du projet
annotator	Nom de l'annotateur
translations	Liste des versions (nom + langue)
2. Paragraphes
## §1 — Titre du paragraphe
Commence par ## — format libre (§1, Chapitre 1, I., etc.)
3. Phrases
### 1.1
Texte source original.
Commence par ### + numéro/identifiant. Texte source sur la ligne suivante.
4. Annotations
#### notes
> "segment exact" — votre commentaire
> "autre segment" — autre commentaire
Le segment doit correspondre exactement au texte source (pour le soulignement automatique).
5. Traductions
#### traductions
##### Trad. Dupont 1850
Texte de cette traduction.
##### Ma traduction
Mon texte traduit.
Récapitulatif des niveaux
Niveau	Syntaxe	Usage
##	## §1 — Titre	Paragraphe
###	### 1.1	Phrase
####	#### notes	Section annotations
####	#### traductions	Section traductions
#####	##### Nom trad	Une traduction
Note importante
Les segments entre guillemets dans #### notes doivent correspondre exactement au texte source pour que le soulignement automatique fonctionne dans le viewer.
