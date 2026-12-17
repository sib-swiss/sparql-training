---
nav: Linking to ChEBI
---

# SwissLipids and ChEBI

SwissLipids is built as an extension of ChEBI.
The [previous page](03_hierarchy.md) showed the SwissLipids hierarchy and its ranks.
This page shows where that hierarchy meets ChEBI.

Many SwissLipids classes are linked to a ChEBI class with `owl:equivalentClass`.
For example, the SwissLipids class triacylglycerol, `SLM:000000400`, is equivalent to `CHEBI:17855`.

The fixture below is the same piece of the hierarchy as on the previous page, from `SLM:000000556` up to "Lipid", now with the ChEBI links.

```turtle fixture=swisslipids-chebi title="From PC(16:0/0:0) up to Lipid, with ChEBI links"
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

## Which classes have a ChEBI partner

Not every SwissLipids class has a ChEBI partner.
In the fixture, the isomeric subspecies, the species and every class and category do, but the molecular and structural subspecies do not.
Those in-between levels are what SwissLipids adds: it can say "an LPC with one 16:0 chain" at several levels of detail, and link each level to ChEBI only where ChEBI has a matching class.

The query below lists the ancestors of `SLM:000000556`, with their ChEBI class where there is one.

```sparql fixture=swisslipids-chebi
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

This query runs live against the public SwissLipids endpoint, and does the same walk up from `SLM:000000556`.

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

The [next page](05_MetaNetX.md) connects these lipids to other databases through MetaNetX.
