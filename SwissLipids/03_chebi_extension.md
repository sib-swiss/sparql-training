---
nav: Extending ChEBI
---

# SwissLipids: how lipids extend ChEBI

The [previous page](02_components.md) showed the parts of a lipid.
This page covers the rest of what SwissLipids adds on top of ChEBI: a **rank** that says how detailed a lipid description is, the naming rules that go with each rank, and how all of it hangs together with ChEBI.

SwissLipids builds its hierarchy with `rdfs:subClassOf`, just like ChEBI does.
Many SwissLipids classes are also linked to a ChEBI class with `owl:equivalentClass`.
For example, the SwissLipids class triacylglycerol, `SLM:000000400`, is equivalent to `CHEBI:17855`.
The extension is a few extra predicates in the `SLM:` namespace on top of that.

The data model used here is the one in the SwissLipids RDF conversion (`ontology.ttl` and `swisslipids-shapes.ttl`).
The `SLM:` prefix is `https://swisslipids.org/rdf/SLM_`.

## Rank: how detailed is the description?

A lipid can be described with more or less detail.
"Lysophosphatidylcholine" says very little.
"LPC(16:0)" says it has one chain of 16 carbons and no double bonds.
"PC(16:0/0:0)" also says the chain sits at sn1 and that sn2 is empty.
SwissLipids puts each lipid at one of six levels with `SLM:rank`.
From the most general to the most specific they are: category, class, species, molecular subspecies, structural subspecies and isomeric subspecies.

The ranks are classes in the ontology, and each one has a `SLM:rankPreference`.
The number orders the ranks from the most general (1) to the most specific (6).

The fixture below is a real piece of the SwissLipids hierarchy.
It starts at `SLM:000000556`, 1-hexadecanoyl-sn-glycero-3-phosphocholine, and goes all the way up to "Lipid".
There is a lipid at every rank on the way.

```turtle fixture=swisslipids-extension title="From PC(16:0/0:0) up to Lipid"
@prefix SLM: <https://swisslipids.org/rdf/SLM_> .
@prefix CHEBI: <http://purl.obolibrary.org/obo/CHEBI_> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix skos: <http://www.w3.org/2004/02/skos/core#> .

SLM:Category a owl:Class ; rdfs:subClassOf SLM:Rank ; SLM:rankPreference 1 ; rdfs:label "Category" .
SLM:Class a owl:Class ; rdfs:subClassOf SLM:Rank ; SLM:rankPreference 2 ; rdfs:label "Class" .
SLM:Species a owl:Class ; rdfs:subClassOf SLM:Rank ; SLM:rankPreference 3 ; rdfs:label "Species" .
SLM:Molecular_Subspecies a owl:Class ; rdfs:subClassOf SLM:Rank ; SLM:rankPreference 4 ; rdfs:label "Molecular subspecies" .
SLM:Structural_Subspecies a owl:Class ; rdfs:subClassOf SLM:Rank ; SLM:rankPreference 5 ; rdfs:label "Structural subspecies" .
SLM:Isomeric_Subspecies a owl:Class ; rdfs:subClassOf SLM:Rank ; SLM:rankPreference 6 ; rdfs:label "Isomeric subspecies" .

SLM:000000556 rdfs:label "1-hexadecanoyl-sn-glycero-3-phosphocholine" ;
  skos:altLabel "PC(16:0/0:0)" ;
  SLM:rank SLM:Isomeric_Subspecies ;
  owl:equivalentClass CHEBI:72998 ;
  rdfs:subClassOf SLM:000088136 , SLM:000000352 .

SLM:000088136 rdfs:label "Phosphatidylcholine (16:0/0:0)" ;
  skos:altLabel "LPC(16:0/0:0) | PC(16:0/0:0)" ;
  SLM:rank SLM:Structural_Subspecies ;
  rdfs:subClassOf SLM:000063723 , SLM:000001146 .

SLM:000063723 rdfs:label "Phosphatidylcholine (16:0_0:0)" ;
  skos:altLabel "LPC(16:0_0:0) | PC(16:0_0:0)" ;
  SLM:rank SLM:Molecular_Subspecies ;
  rdfs:subClassOf SLM:000055318 , SLM:000055200 .

SLM:000055318 rdfs:label "Lysophosphatidylcholine (16:0)" ;
  skos:altLabel "LPC(16:0)" ;
  SLM:rank SLM:Species ;
  owl:equivalentClass CHEBI:64563 ;
  rdfs:subClassOf SLM:000055200 .

SLM:000000352 rdfs:label "1-acyl-sn-glycero-3-phosphocholine" ;
  skos:altLabel "LPC" ;
  SLM:rank SLM:Class ;
  owl:equivalentClass CHEBI:58168 ;
  rdfs:subClassOf SLM:000001146 .

SLM:000001146 rdfs:label "1-acylglycero-3-phosphocholine" ;
  skos:altLabel "LPC" ;
  SLM:rank SLM:Class ;
  owl:equivalentClass CHEBI:78191 ;
  rdfs:subClassOf SLM:000055200 .

SLM:000055200 rdfs:label "Monoacylglycero-3-phosphocholine" ;
  skos:altLabel "LPC" ;
  SLM:rank SLM:Class ;
  owl:equivalentClass CHEBI:60479 ;
  rdfs:subClassOf SLM:000001188 .

SLM:000001188 rdfs:label "Glycerophosphocholines" ;
  skos:altLabel "GPC" ;
  SLM:rank SLM:Class ;
  owl:equivalentClass CHEBI:36313 ;
  rdfs:subClassOf SLM:000001193 .

SLM:000001193 rdfs:label "Glycerophospholipids" ;
  skos:altLabel "GP" ;
  SLM:rank SLM:Category ;
  owl:equivalentClass CHEBI:37739 ;
  rdfs:subClassOf SLM:000389145 .

SLM:000389145 rdfs:label "Lipid" ;
  SLM:rank SLM:Category ;
  owl:equivalentClass CHEBI:18059 .
```

This query walks up from `SLM:000000556` with `rdfs:subClassOf*` and lists every ancestor with its rank, the most specific first.

```sparql fixture=swisslipids-extension
PREFIX SLM: <https://swisslipids.org/rdf/SLM_>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>

SELECT DISTINCT ?ancestor ?name ?rank ?preference
WHERE {
  SLM:000000556 rdfs:subClassOf* ?ancestor .
  ?ancestor rdfs:label ?name ;
    SLM:rank ?rank .
  ?rank SLM:rankPreference ?preference .
}
ORDER BY DESC(?preference) ?name
```

Two things stand out in the result.
First, the hierarchy is not a single line.
`SLM:000000556` has two direct parents, a structural subspecies and a class, so there is more than one path up.
`rdfs:subClassOf*` follows all of them, and `DISTINCT` makes sure each ancestor shows up once.
Second, four ancestors have the rank Class.
A rank is a level of detail, not one step in the tree, so a branch can pass through several classes before it reaches a category.

## Naming conventions

The `skos:altLabel` of a lipid is its abbreviation, the short name that papers and databases use.
The `rdfs:label` and `skos:prefLabel` hold the full name.
The abbreviation gets more detailed as the rank goes down:

- **Category** and **Class**: a family name, like `GP` (glycerophospholipids), `LPC`, `TG`, `PA`, `CL` or `Cer`.
- **Species**: the total number of carbons and double bonds over all chains, written as `carbons:double bonds` in brackets.
  For example `LPC(16:0)` or `CL (76:10)`.
- **Molecular subspecies**: each chain as `carbons:double bonds`, with the chains joined by an underscore.
  The underscore means the order is not known, so `LPC(16:0_0:0)` only says which chains there are.
- **Structural subspecies**: the chains are joined by a slash, and their order follows the glycerol backbone.
  An empty slot is written as `0:0`, so `LPC(16:0/0:0)` has its chain at sn1 and nothing at sn2.
  For a triacylglycerol, the chain in the middle is at sn2, but the two ends are not told apart, so `TG(12:0/16:0/18:1)` covers both TG(12:0/16:0/18:1(9Z)) and TG(18:1(9Z)/16:0/12:0).
  The [previous page](02_components.md) shows this with the parts.
- **Isomeric subspecies**: everything is fixed.
  Each double bond gets its position and cis (Z) or trans (E) form in brackets, like `18:1(9Z)` or `20:4(5Z,8Z,11Z,14Z)`.
  A chain with no double bonds has nothing to add, so `PC(16:0/0:0)` looks just like a structural abbreviation.
  Only its rank tells them apart.

Some extra marks can appear on a chain, at any rank:

- `d`, `t` or `m` before a sphingoid base gives its number of hydroxyl groups: 2, 3 or 1.
  Ceramides are written like `Cer(d18:1(4E)/16:0)`.
- `O-` marks an alkyl ether bond and `P-` marks an alkenyl ether bond, which is the plasmalogen form.
- `iso` marks an iso-branched chain, and a number with `me` marks a methyl branch, like `13:0-11me`.
- A hydroxyl group on a chain is written with its position, like `24:0(2OH)`.

One more thing to know: an `skos:altLabel` can hold more than one abbreviation in a single string, split by ` | `, like `"LPC(16:0/0:0) | PC(16:0/0:0)"`.
So when you look up a lipid by its abbreviation, use `CONTAINS` instead of `=`.

The query below uses the slash rule.
It finds every lipid whose abbreviation has a slash, which means the chain order is known.
That is the structural subspecies and the isomeric subspecies.

```sparql fixture=swisslipids-extension
PREFIX SLM: <https://swisslipids.org/rdf/SLM_>
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>

SELECT ?lipid ?abbreviation ?rank
WHERE {
  ?lipid skos:altLabel ?abbreviation ;
    SLM:rank ?rank .
  ?rank SLM:rankPreference ?preference .
  FILTER (CONTAINS(?abbreviation, "/"))
}
ORDER BY ?preference
```

## How it ties together with ChEBI

Not every SwissLipids class has a ChEBI partner.
In the fixture, the isomeric subspecies, the species and every class and category do, but the molecular and structural subspecies do not.
Those in-between levels are what SwissLipids adds: it can say "an LPC with one 16:0 chain" at several levels of detail, and link each level to ChEBI only where ChEBI has a matching class.

The query below lists the ancestors again, with their ChEBI class where there is one.

```sparql fixture=swisslipids-extension
PREFIX SLM: <https://swisslipids.org/rdf/SLM_>
PREFIX owl: <http://www.w3.org/2002/07/owl#>
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>

SELECT DISTINCT ?ancestor ?abbreviation ?rank ?chebi
WHERE {
  SLM:000000556 rdfs:subClassOf* ?ancestor .
  ?ancestor SLM:rank ?rank .
  ?rank SLM:rankPreference ?preference .
  OPTIONAL { ?ancestor skos:altLabel ?abbreviation }
  OPTIONAL { ?ancestor owl:equivalentClass ?chebi }
}
ORDER BY DESC(?preference)
```

`owl:equivalentClass` says the two classes mean the same thing, but a plain SPARQL query does not act on it.
If you start from a ChEBI identifier, follow the link yourself, as in `?lipid owl:equivalentClass CHEBI:58168`.

Put together:

- `rdfs:subClassOf` builds the hierarchy, from an exact molecule up to "Lipid".
- `SLM:rank` says how detailed each class in that hierarchy is, and the abbreviation follows the rank.
- `owl:equivalentClass` links a SwissLipids class to ChEBI where ChEBI has the same class.
- `SLM:hasPart` lists the chains of a lipid, and each chain's own `rdfs:subClassOf` says what the chain is.

## The live data

The public SwissLipids endpoint uses the same model.
This query runs live against it, and does the same walk up from `SLM:000000556`.

```sparql live="https://sparql.swisslipids.org/sparql/"
PREFIX SLM: <https://swisslipids.org/rdf/SLM_>
PREFIX owl: <http://www.w3.org/2002/07/owl#>
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>

SELECT DISTINCT ?ancestor ?abbreviation ?rank ?chebi
WHERE {
  SLM:000000556 rdfs:subClassOf* ?ancestor .
  ?ancestor SLM:rank ?rank .
  OPTIONAL { ?ancestor skos:altLabel ?abbreviation }
  OPTIONAL { ?ancestor owl:equivalentClass ?chebi }
}
```

The [next page](04_metanetx.md) connects these lipids to other databases through MetaNetX.
