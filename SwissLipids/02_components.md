---
nav: Components & parts
---

# SwissLipids: the components of a lipid

The [previous page](01_chemistry.md) covered the basics of the SwissLipids entry: names, structures and pictures.

A lipid like a [triacylglycerol](https://swisslipids.org/#/entity/SLM:000000400/) is more than its name, though.
It is made of parts.
Each fatty acid chain is one part, and SwissLipids records each one as a node of its own.

A lipid links to its parts with `SLM:hasPart`.
Each part says:

- `SLM:position`, where it sits on the lipid.
  For a triacylglycerol that is `SLM:sn1`, `SLM:sn2` or `SLM:sn3`.
  When the position is not fully known, it is one of the `SLM:could_be_at_...` classes.
  For example `SLM:could_be_at_sn1_sn3` means the chain is at sn1 or sn3.
- `SLM:chainId`, the slot of this chain in the abbreviation.
  The chain written first is number 1.
- `SLM:carbons` and `SLM:doubleBonds`, the size and unsaturation of the chain.
- `SLM:doubleBondAt`, the position and cis (Z) or trans (E) form of a double bond, when it is known.
- `SLM:derivedFrom`, the fatty acid the chain comes from, as a ChEBI class.
  When a fatty acid has no ChEBI class yet, it points to the SwissLipids entry of that fatty acid instead.
- `rdfs:subClassOf`, the chain class that matches the carbons and double bonds, like `SLM:16C0DB` for 16:0.

## One structural subspecies and two of its isomers

The example below holds three real triacylglycerols.
[SLM:000361187](https://swisslipids.org/#/entity/SLM:000361187) is TG(12:0/16:0/18:1), a structural subspecies.
The other two are isomeric subspecies under it: [TG(12:0/16:0/18:1(9Z))](https://swisslipids.org/#/entity/SLM:000131695/) and [TG(18:1(9Z)/16:0/12:0)](https://swisslipids.org/#/entity/SLM:000131756/).
The chain classes they use are in the same fixture.

```turtle fixture=swisslipids-parts title="Parts of TG(12:0/16:0/18:1) and two of its isomers"
@base <https://swisslipids.org/rdf/> .
@prefix SLM: <https://swisslipids.org/rdf/SLM_> .
@prefix CHEBI: <http://purl.obolibrary.org/obo/CHEBI_> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix skos: <http://www.w3.org/2004/02/skos/core#> .

SLM:000361187 rdfs:label "Triacylglycerol (12:0/16:0/18:1)" ;
  skos:altLabel "TG(12:0/16:0/18:1)" ;
  SLM:rank SLM:Structural_Subspecies ;
  SLM:hasPart <SLM_000361187#chebi78119_at_could_be_at_sn1_sn3> , <SLM_000361187#chebi78123_at_sn2> , <SLM_000361187#chebi78049_at_could_be_at_sn1_sn3> .

<SLM_000361187#chebi78119_at_could_be_at_sn1_sn3> a SLM:Part ;
  SLM:derivedFrom CHEBI:78119 ;
  SLM:position SLM:could_be_at_sn1_sn3 ;
  SLM:chainId 1 ;
  SLM:carbons 12 ;
  SLM:doubleBonds 0 ;
  rdfs:subClassOf SLM:12C0DB .

<SLM_000361187#chebi78123_at_sn2> a SLM:Part ;
  SLM:derivedFrom CHEBI:78123 ;
  SLM:position SLM:sn2 ;
  SLM:chainId 2 ;
  SLM:carbons 16 ;
  SLM:doubleBonds 0 ;
  rdfs:subClassOf SLM:16C0DB .

<SLM_000361187#chebi78049_at_could_be_at_sn1_sn3> a SLM:Part ;
  SLM:derivedFrom CHEBI:78049 ;
  SLM:position SLM:could_be_at_sn1_sn3 ;
  SLM:chainId 3 ;
  SLM:carbons 18 ;
  SLM:doubleBonds 1 ;
  rdfs:subClassOf SLM:18C1DB .

SLM:000131695 rdfs:subClassOf SLM:000361187 ;
  rdfs:label "1-dodecanoyl-2-hexadecanoyl-3-(9Z-octadecenoyl)-sn-glycerol" ;
  skos:altLabel "TG(12:0/16:0/18:1(9Z))" ;
  SLM:rank SLM:Isomeric_Subspecies ;
  SLM:hasPart <SLM_000131695#chebi18262_at_sn1> , <SLM_000131695#chebi7896_at_sn2> , <SLM_000131695#chebi30823_at_sn3> .

<SLM_000131695#chebi18262_at_sn1> a SLM:Part ;
  SLM:derivedFrom CHEBI:18262 ;
  SLM:position SLM:sn1 ;
  SLM:chainId 1 ;
  SLM:carbons 12 ;
  SLM:doubleBonds 0 ;
  rdfs:subClassOf SLM:12C0DB .

<SLM_000131695#chebi7896_at_sn2> a SLM:Part ;
  SLM:derivedFrom CHEBI:7896 ;
  SLM:position SLM:sn2 ;
  SLM:chainId 2 ;
  SLM:carbons 16 ;
  SLM:doubleBonds 0 ;
  rdfs:subClassOf SLM:16C0DB .

<SLM_000131695#chebi30823_at_sn3> a SLM:Part ;
  SLM:derivedFrom CHEBI:30823 ;
  SLM:position SLM:sn3 ;
  SLM:chainId 3 ;
  SLM:carbons 18 ;
  SLM:doubleBonds 1 ;
  SLM:doubleBondAt "9Z" ;
  rdfs:subClassOf SLM:18C1DB_9Z .

SLM:000131756 rdfs:subClassOf SLM:000361187 ;
  rdfs:label "1-(9Z-octadecenoyl)-2-hexadecanoyl-3-dodecanoyl-sn-glycerol" ;
  skos:altLabel "TG(18:1(9Z)/16:0/12:0)" ;
  SLM:rank SLM:Isomeric_Subspecies ;
  SLM:hasPart <SLM_000131756#chebi30823_at_sn1> , <SLM_000131756#chebi7896_at_sn2> , <SLM_000131756#chebi18262_at_sn3> .

<SLM_000131756#chebi30823_at_sn1> a SLM:Part ;
  SLM:derivedFrom CHEBI:30823 ;
  SLM:position SLM:sn1 ;
  SLM:chainId 1 ;
  SLM:carbons 18 ;
  SLM:doubleBonds 1 ;
  SLM:doubleBondAt "9Z" ;
  rdfs:subClassOf SLM:18C1DB_9Z .

<SLM_000131756#chebi7896_at_sn2> a SLM:Part ;
  SLM:derivedFrom CHEBI:7896 ;
  SLM:position SLM:sn2 ;
  SLM:chainId 2 ;
  SLM:carbons 16 ;
  SLM:doubleBonds 0 ;
  rdfs:subClassOf SLM:16C0DB .

<SLM_000131756#chebi18262_at_sn3> a SLM:Part ;
  SLM:derivedFrom CHEBI:18262 ;
  SLM:position SLM:sn3 ;
  SLM:chainId 3 ;
  SLM:carbons 12 ;
  SLM:doubleBonds 0 ;
  rdfs:subClassOf SLM:12C0DB .

SLM:12C0DB a owl:Class ;
  rdfs:label "12 Carbons with 0 double bonds" ;
  skos:altLabel "12:0" ;
  SLM:carbons 12 ;
  SLM:doubleBonds 0 .

SLM:16C0DB a owl:Class ;
  rdfs:label "16 Carbons with 0 double bonds" ;
  skos:altLabel "16:0" ;
  SLM:carbons 16 ;
  SLM:doubleBonds 0 .

SLM:18C1DB a owl:Class ;
  rdfs:label "18 Carbons with 1 double bonds" ;
  skos:altLabel "18:1" ;
  SLM:carbons 18 ;
  SLM:doubleBonds 1 .

SLM:18C1DB_9Z a owl:Class ;
  rdfs:subClassOf SLM:18C1DB ;
  rdfs:label "18 Carbons with 1 double bonds with the following specificity cis at position 9" ;
  skos:altLabel "18:1(9Z)" .
```

A part IRI is the lipid IRI with a fragment made of the ChEBI identifier of the fatty acid and the position, like `<SLM_000361187#chebi78119_at_could_be_at_sn1_sn3>`.
That keeps the parts of one lipid apart, but you do not need to build these IRIs yourself.
The queries below find the parts through `SLM:hasPart`.

## The chains of one lipid

The part is a node of its own, so you can ask about it.
This query lists the chains of the structural subspecies in the order they appear in its abbreviation.

```sparql fixture=swisslipids-parts
PREFIX SLM: <https://swisslipids.org/rdf/SLM_>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>

SELECT ?chainId ?position ?chain
WHERE {
  SLM:000361187 SLM:hasPart ?part .
  ?part SLM:position ?position ;
    SLM:chainId ?chainId ;
    rdfs:subClassOf ?chainClass .
  ?chainClass skos:altLabel ?chain .
}
ORDER BY ?chainId
```

The 16:0 chain is at `SLM:sn2`, but the 12:0 and 18:1 chains are at `SLM:could_be_at_sn1_sn3`.
A structural subspecies of a triacylglycerol knows which chain is in the middle, but it does not tell the two ends apart.

## Where did the 12:0 chain go?

The two isomeric subspecies answer that question, each in a different way.
In TG(12:0/16:0/18:1(9Z)) the 12:0 chain is at sn1.
In TG(18:1(9Z)/16:0/12:0) it is at sn3.
Both are subclasses of the same structural subspecies, because at that level they look the same.
The query below follows the 12:0 chain through all three lipids.

```sparql fixture=swisslipids-parts
PREFIX SLM: <https://swisslipids.org/rdf/SLM_>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>

SELECT ?abbreviation ?rank ?position
WHERE {
  ?lipid skos:altLabel ?abbreviation ;
    SLM:rank ?rank ;
    SLM:hasPart ?part .
  ?part rdfs:subClassOf SLM:12C0DB ;
    SLM:position ?position .
}
ORDER BY ?abbreviation
```

## Chain classes have a hierarchy too

The 18:1 chain of the structural subspecies is a `SLM:18C1DB`, and it does not say where the double bond is.
The isomeric subspecies know it is at position 9 in the cis form, so their chains are a `SLM:18C1DB_9Z`.
That class is a subclass of `SLM:18C1DB`.

This means one query can find every lipid with an 18:1 chain, whether or not the double bond position is known.
The `rdfs:subClassOf*` path goes up from each part's chain class, so it also matches `SLM:18C1DB_9Z`.

```sparql fixture=swisslipids-parts
PREFIX SLM: <https://swisslipids.org/rdf/SLM_>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>

SELECT ?abbreviation ?chain
WHERE {
  ?lipid skos:altLabel ?abbreviation ;
    SLM:hasPart ?part .
  ?part rdfs:subClassOf ?chainClass .
  ?chainClass rdfs:subClassOf* SLM:18C1DB ;
    skos:altLabel ?chain .
}
ORDER BY ?abbreviation
```

The same is true for `SLM:derivedFrom`.
The structural subspecies points to a ChEBI class for "an octadecenoate", while the isomeric subspecies point to the exact one, (9Z)-octadecenoate (`CHEBI:30823`).

The [next page](03_chebi_extension.md) adds the rank, which says how detailed the lipid's description is, and shows how ranks, names and ChEBI fit together.
