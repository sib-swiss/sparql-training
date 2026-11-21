---
nav: Names, structures & images
---

# SwissLipids: names, structures and images

[SwissLipids](https://www.swisslipids.org/) describes lipids as RDF. Each lipid is a class, and every lipid gets a few things that any chemical compound in [ChEBI](https://www.ebi.ac.uk/chebi/) also has: a name, a structure written as SMILES and InChI, and a picture of the structure. This page goes through those basic parts. The [next page](02_components.md) covers the chains a lipid is made of, and the page after that covers what SwissLipids adds on top of ChEBI.

We use one lipid throughout, `SLM:000117151`, which is 1-dodecanoyl-sn-glycerol (also written MG(12:0/0:0/0:0)). Its record is copied below, trimmed to the chemistry. The picture here is a 4 by 4 pixel PNG, so it is only a few coloured squares. Real depictions are larger, and the graph view below shows this one as a small thumbnail.

## The lipid as a class

Every SwissLipids entry is an `owl:Class`. The identifier is part of the IRI, so `SLM:000117151` is the same as `https://swisslipids.org/rdf/SLM_000117151`. The `SLM:` prefix in this page is set to `https://swisslipids.org/rdf/SLM_`, the same as the SwissLipids shapes file uses.

The first fixture below holds the record. Run it once to see the data, then go on to the queries.

```turtle fixture=swisslipids-chemistry title="SwissLipids record for 1-dodecanoyl-sn-glycerol"
@prefix SLM: <https://swisslipids.org/rdf/SLM_> .
@prefix CHEBI: <http://purl.obolibrary.org/obo/CHEBI_> .
@prefix chebi: <http://purl.obolibrary.org/obo/chebi/> .
@prefix chemrof: <https://w3id.org/chemrof/> .
@prefix CHEMINF: <http://semanticscience.org/resource/> .
@prefix foaf: <http://xmlns.com/foaf/0.1/> .
@prefix owl: <http://www.w3.org/2002/07/owl#> .
@prefix rdfs: <http://www.w3.org/2000/01/rdf-schema#> .
@prefix skos: <http://www.w3.org/2004/02/skos/core#> .

SLM:000117151 a owl:Class ;
  rdfs:label "1-dodecanoyl-sn-glycerol" ;
  skos:prefLabel "1-dodecanoyl-sn-glycerol" ;
  skos:altLabel "MG(12:0/0:0/0:0)" ;
  CHEMINF:CHEMINF_000570 "SLM:000117151" ;
  owl:equivalentClass CHEBI:75529 ;
  chebi:formula "C15H30O4" ;
  chebi:charge "0" ;
  chebi:smiles "CCCCCCCCCCCC(=O)OC[C@@H](O)CO" ;
  chebi:inchi "InChI=1S/C15H30O4/c1-2-3-4-5-6-7-8-9-10-11-15(18)19-13-14(17)12-16/h14,16-17H,2-13H2,1H3/t14-/m0/s1" ;
  chebi:inchikey "ARIWANIATODDMH-AWEZNQCLSA-N" ;
  chemrof:smiles_string "CCCCCCCCCCCC(=O)OC[C@@H](O)CO" ;
  chemrof:inchi_string "InChI=1S/C15H30O4/c1-2-3-4-5-6-7-8-9-10-11-15(18)19-13-14(17)12-16/h14,16-17H,2-13H2,1H3/t14-/m0/s1" ;
  chemrof:inchi_key_string "ARIWANIATODDMH-AWEZNQCLSA-N" ;
  chemrof:charge "0" ;
  foaf:depiction <data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAJ0lEQVR42mN4pqHxHww0op4xACkgH8gCMhggYhoLbEAciBhIaIENAHiVIf3n66JBAAAAAElFTkSuQmCC> .
```

## Names

A lipid has more than one name. `rdfs:label` and `skos:prefLabel` hold the full chemical name. `skos:altLabel` holds the short abbreviation that lipidomics papers use. You can ask for both in one go, so the query below lists every lipid with its name and abbreviation.

```sparql fixture=swisslipids-chemistry
PREFIX owl: <http://www.w3.org/2002/07/owl#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>
PREFIX skos: <http://www.w3.org/2004/02/skos/core#>

SELECT ?lipid ?name ?abbreviation
WHERE {
  ?lipid a owl:Class ;
    skos:prefLabel ?name ;
    skos:altLabel ?abbreviation .
}
```

Here the `rdfs:label` and the `skos:prefLabel` hold the same text. Use `skos:altLabel` when you want the abbreviation that papers use, like `PA` or `CL`.

## InChI and InChIKey

ChEBI stores the structure of a compound as an InChI. An InChI is a long string, but it is a standard. Two tools that agree on the molecule will write the same InChI. The InChIKey is a short fixed-length hash of the InChI. Its first 14 characters describe the connectivity of the atoms, and the rest describe stereochemistry and protonation. The first block is handy when you only want to match the bare skeleton of a molecule, and the full key is good for exact matches.

Searching by the first block of the InChIKey finds the lipid, even if you do not know its SwissLipids identifier.

```sparql fixture=swisslipids-chemistry
PREFIX chebi: <http://purl.obolibrary.org/obo/chebi/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>

SELECT ?lipid ?name ?inchikey
WHERE {
  ?lipid chebi:inchikey ?inchikey ;
    rdfs:label ?name .
  # The first 14 characters are the connectivity block of the InChIKey
  FILTER (STRSTARTS(?inchikey, "ARIWANIATODDMH-"))
}
```

The same check works against the public SwissLipids endpoint. The query runs live, so the result is what SwissLipids publishes today.

```sparql live="https://sparql.swisslipids.org/sparql/"
PREFIX chebi: <http://purl.obolibrary.org/obo/chebi/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>

SELECT ?lipid ?name
WHERE {
  ?lipid chebi:inchikey "ARIWANIATODDMH-AWEZNQCLSA-N" ;
    rdfs:label ?name .
}
```

## Two copies of the structure

You may have noticed that the same SMILES and InChI appear twice in the record, once under `chebi:` and once under `chemrof:`. The `chebi:` predicates come from the ChEBI vocabulary. The `chemrof:` predicates come from the [ChemROF](https://w3id.org/chemrof/) vocabulary. SwissLipids writes both, so a query written for either vocabulary finds the structure.

The query below checks that the two copies agree.

```sparql fixture=swisslipids-chemistry
PREFIX chebi: <http://purl.obolibrary.org/obo/chebi/>
PREFIX chemrof: <https://w3id.org/chemrof/>

SELECT ?lipid ?inchi
WHERE {
  ?lipid chebi:inchi ?inchi ;
    chemrof:inchi_string ?chemrofInchi .
  FILTER (?inchi = ?chemrofInchi)
}
```

If a row comes back, the two values match. Leave out the `FILTER` to see every lipid that has both.

## The link to ChEBI

The lipid is also linked to ChEBI with `owl:equivalentClass`. This says that SwissLipids and ChEBI describe the same compound. Here, `SLM:000117151` is the same as `CHEBI:75529`. A plain SPARQL query does not treat the two as one by itself, so to go from a ChEBI identifier to the lipid, or back, you follow the `owl:equivalentClass` link in the query. The [third page](03_chebi_extension.md) shows how SwissLipids classes fit with ChEBI.

```sparql fixture=swisslipids-chemistry
PREFIX owl: <http://www.w3.org/2002/07/owl#>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>

SELECT ?lipid ?chebi ?name
WHERE {
  ?lipid owl:equivalentClass ?chebi ;
    rdfs:label ?name .
}
```

## Pictures of the structure

Each lipid has a `foaf:depiction`, which is a picture of its structure. The picture is not stored in a file somewhere else. It is a PNG that is written right into the record as a `data:` IRI. That means the link works without a web server, and you can copy it straight into the address bar of your browser to see the picture.

The query below checks that the depiction is a PNG and returns the first few characters of it.

```sparql fixture=swisslipids-chemistry
PREFIX foaf: <http://xmlns.com/foaf/0.1/>
PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>

SELECT ?lipid ?name (SUBSTR(STR(?picture), 1, 30) AS ?start)
WHERE {
  ?lipid foaf:depiction ?picture ;
    rdfs:label ?name .
  FILTER (STRSTARTS(STR(?picture), "data:image/png;base64,"))
}
```

Copy the full value of `?picture` into a browser address bar, and the browser shows the drawing. Open the graph view of the record above to see the picture as a node. Here the value is short enough to show in full, but a real depiction runs to many kilobytes, so the query only shows the start.

## Summary

- A lipid is an `owl:Class` with a name in `rdfs:label` and `skos:prefLabel`, and an abbreviation in `skos:altLabel`.
- The structure is stored as SMILES and InChI, with the InChIKey as a short hash. Each value is written under the `chebi:` and the `chemrof:` predicates.
- `owl:equivalentClass` links the lipid to its ChEBI compound.
- `foaf:depiction` holds a PNG picture of the structure inside the record.
