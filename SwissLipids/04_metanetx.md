---
nav: Across databases with MetaNetX
---

# SwissLipids and MetaNetX: lipids across databases

A lipidomics dataset rarely uses SwissLipids identifiers.
More often it has HMDB, KEGG or ChEBI identifiers, sometimes mixed in one table.
The [MetaNetX tutorial](../MetaNetX/00_introduction.md) shows how MetaNetX groups identifiers from many databases into sets.
This page uses those sets to get from an HMDB or KEGG identifier to a SwissLipids lipid, and then uses the SwissLipids ranks from the [previous page](03_chebi_extension.md) to see how detailed that identifier really is.

MetaNetX lists SwissLipids as one of its sources.
A MetaNetX set links to a SwissLipids lipid with `mnx:chemXref`, and the object of that link is the SwissLipids IRI itself, like `https://swisslipids.org/rdf/SLM_000117151`.
So the two datasets join on the same IRI, with no string handling needed.
We always start from the MetaNetX side.
The MetaNetX tutorial explains why: a `MNXM` identifier can change between MetaNetX releases, so it should be looked up each time, not stored.

## The data

The fixture below is a small extract of both datasets.
The top half is from MetaNetX: three sets, each with a few of its cross-references.
The bottom half is from SwissLipids: the lipids those sets point to, and part of the hierarchy above them.

```turtle fixture=swisslipids-metanetx title="MetaNetX sets and SwissLipids lipids (real data extract)"
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix skos: <http://www.w3.org/2004/02/skos/core#> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix mnx: <https://rdf.metanetx.org/schema/> .
@prefix chem: <https://rdf.metanetx.org/chem/> .
@prefix obo: <http://purl.obolibrary.org/obo/> .
@prefix hmdb: <https://identifiers.org/hmdb:> .
@prefix keggc: <https://www.genome.jp/kegg/> .
@prefix SLM: <https://swisslipids.org/rdf/SLM_> .

# MetaNetX
chem:MNXM1105688 rdfs:label "MNXM1105688" ;
  rdfs:comment "1-dodecanoyl-sn-glycerol" ;
  mnx:inchikey "ARIWANIATODDMH-AWEZNQCLSA-N" ;
  mnx:chemXref SLM:000117151 , obo:CHEBI_75529 , keggc:C13854 .

chem:MNXM1107742 rdfs:label "MNXM1107742" ;
  rdfs:comment "1-hexadecanoyl-sn-glycero-3-phosphocholine" ;
  mnx:inchikey "ASWBNKHCZGQVJV-HSZRJFAPSA-N" ;
  mnx:chemXref SLM:000000556 , obo:CHEBI_72998 , hmdb:HMDB0010382 .

chem:MNXM1107998 rdfs:label "MNXM1107998" ;
  rdfs:comment "1-Acyl-sn-glycero-3-phosphocholine" ;
  mnx:chemXref keggc:C04230 .

SLM:000117151 rdfs:label "slm:000117151" .
SLM:000000556 rdfs:label "slm:000000556" .
obo:CHEBI_75529 rdfs:label "chebi:75529" .
obo:CHEBI_72998 rdfs:label "chebi:72998" .
keggc:C13854 rdfs:label "keggC:C13854" .
keggc:C04230 rdfs:label "keggC:C04230" .
hmdb:HMDB0010382 rdfs:label "hmdb:HMDB0010382" .

# SwissLipids
SLM:Category SLM:rankPreference 1 .
SLM:Class SLM:rankPreference 2 .
SLM:Species SLM:rankPreference 3 .
SLM:Molecular_Subspecies SLM:rankPreference 4 .
SLM:Structural_Subspecies SLM:rankPreference 5 .
SLM:Isomeric_Subspecies SLM:rankPreference 6 .

SLM:000117151 skos:prefLabel "1-dodecanoyl-sn-glycerol" ;
  skos:altLabel "MG(12:0/0:0/0:0)" ;
  SLM:rank SLM:Isomeric_Subspecies .

SLM:000000556 skos:prefLabel "1-hexadecanoyl-sn-glycero-3-phosphocholine" ;
  skos:altLabel "PC(16:0/0:0)" ;
  SLM:rank SLM:Isomeric_Subspecies ;
  rdfs:subClassOf SLM:000088136 , SLM:000000352 .

SLM:000088136 skos:altLabel "LPC(16:0/0:0) | PC(16:0/0:0)" ;
  SLM:rank SLM:Structural_Subspecies ;
  rdfs:subClassOf SLM:000063723 .

SLM:000063723 skos:altLabel "LPC(16:0_0:0) | PC(16:0_0:0)" ;
  SLM:rank SLM:Molecular_Subspecies ;
  rdfs:subClassOf SLM:000055318 .

SLM:000055318 skos:altLabel "LPC(16:0)" ;
  SLM:rank SLM:Species .

SLM:000000352 skos:prefLabel "1-acyl-sn-glycero-3-phosphocholine" ;
  skos:altLabel "LPC" ;
  SLM:rank SLM:Class ;
  owl:equivalentClass obo:CHEBI_58168 .
```

The `rdfs:label` values like `"slm:000117151"` are how MetaNetX names the identifiers it collects, and the queries below use them the same way the MetaNetX tutorial does.

## From a SwissLipids lipid to the other databases

Start with the lipid from the [first page](01_chemistry.md), `SLM:000117151`.
Which MetaNetX set holds it, and which other identifiers are in that set?

```sparql fixture=swisslipids-metanetx
PREFIX mnx: <https://rdf.metanetx.org/schema/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX SLM: <https://swisslipids.org/rdf/SLM_>

SELECT ?set ?name ?identifier
WHERE {
  ?set mnx:chemXref SLM:000117151 ;
    rdfs:comment ?name ;
    mnx:chemXref ?xref .
  ?xref rdfs:label ?identifier .
}
ORDER BY ?identifier
```

The set also holds the ChEBI and KEGG identifiers for the same molecule.
In the real MetaNetX data it holds more, from LIPID MAPS, MetaCyc and SEED as well.
If you have a SwissLipids identifier and need a KEGG one for a pathway tool, this is how you get it.

## How detailed is an HMDB identifier?

Now go the other way.
Your dataset has `hmdb:HMDB0010382`.
MetaNetX maps it to a set that also holds a SwissLipids lipid.
From there, the SwissLipids hierarchy shows the rank of that lipid, and every less detailed lipid above it.

```sparql fixture=swisslipids-metanetx
PREFIX mnx: <https://rdf.metanetx.org/schema/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
PREFIX SLM: <https://swisslipids.org/rdf/SLM_>

SELECT DISTINCT ?ancestor ?abbreviation ?rank
WHERE {
  ?xref rdfs:label "hmdb:HMDB0010382" .
  ?set mnx:chemXref ?xref ;
    mnx:chemXref ?lipid .
  FILTER (STRSTARTS(STR(?lipid), "https://swisslipids.org/rdf/SLM_"))
  ?lipid rdfs:subClassOf* ?ancestor .
  ?ancestor skos:altLabel ?abbreviation ;
    SLM:rank ?rank .
  ?rank SLM:rankPreference ?preference .
}
ORDER BY DESC(?preference)
```

The first row is the lipid itself.
HMDB0010382 is an isomeric subspecies: one exact molecule, PC(16:0/0:0).

## Where does a KEGG identifier sit?

The [MetaNetX tutorial](../MetaNetX/03_application_to_real_data.md) has a TYPE 3 problem: several lysophosphatidylcholines in a dataset share the KEGG identifier `C04230`, and the tutorial asks which database is better for complex lipids.
SwissLipids can answer that.

The MetaNetX set for `keggC:C04230` has no SwissLipids identifier in it.
Its name, though, is "1-Acyl-sn-glycero-3-phosphocholine", and SwissLipids has a class with the same name.
A name match is a weak link, so we only use it here to place the KEGG identifier, not to map data.

```sparql fixture=swisslipids-metanetx
PREFIX mnx: <https://rdf.metanetx.org/schema/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
PREFIX SLM: <https://swisslipids.org/rdf/SLM_>

SELECT ?keggName ?lipid ?abbreviation ?rank
WHERE {
  ?xref rdfs:label "keggC:C04230" .
  ?set mnx:chemXref ?xref ;
    rdfs:comment ?keggName .
  ?lipid skos:prefLabel ?name ;
    skos:altLabel ?abbreviation ;
    SLM:rank ?rank .
  FILTER (LCASE(?name) = LCASE(?keggName))
}
```

The KEGG identifier is at the rank Class.
It means "any LPC with one acyl chain at sn1", whatever that chain is.
The HMDB identifier from before is at the rank Isomeric subspecies, one exact molecule.
In SwissLipids it is a direct subclass of that same class, but four ranks more detailed.
That is why the lysoPCs in the MetaNetX exercise all share `C04230`: KEGG has one identifier for the whole class.
For complex lipids, an identifier at the isomeric or structural level, from HMDB or SwissLipids, keeps the detail that KEGG throws away.

## Generic and specific, in both databases

MetaNetX links a generic set to its specific isomers with `mnx:chemIsom`, as shown in the [isomer page](../MetaNetX/02_isomer_relationships.md) of the MetaNetX tutorial.
SwissLipids does the same job with `rdfs:subClassOf`, and adds a rank to every level.
Both are followed with a property path: `mnx:chemIsom+` in MetaNetX, `rdfs:subClassOf+` in SwissLipids.

## The live data

The query below runs on the SwissLipids endpoint and asks MetaNetX for the HMDB mapping with a `SERVICE` call.
The join is the same as above: from the MetaNetX set, through `mnx:chemXref`, to the SwissLipids IRI.

```sparql live="https://sparql.swisslipids.org/sparql/"
PREFIX mnx: <https://rdf.metanetx.org/schema/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>
PREFIX SLM: <https://swisslipids.org/rdf/SLM_>

SELECT ?set ?name ?lipid ?abbreviation ?rank
WHERE {
  SERVICE <https://rdf.metanetx.org/sparql/> {
    ?xref rdfs:label "hmdb:HMDB0010382" .
    ?set mnx:chemXref ?xref ;
      mnx:chemXref ?lipid ;
      rdfs:comment ?name .
    FILTER (STRSTARTS(STR(?lipid), "https://swisslipids.org/rdf/SLM_"))
  }
  ?lipid skos:altLabel ?abbreviation ;
    SLM:rank ?rank .
}
```
