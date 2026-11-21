---
nav: Basics
order: 1
---

This directory holds the basics: what RDF and linked data are, how RDF is written down, how to query it with SPARQL, and how to publish your own. The pages are read in the order of their file names.

1. [01_rdf.md](01_rdf.md) - a short introduction to RDF and linked data for anyone who has never seen a triple. It is built around the "I ❤️ ELIXIR" example from Jerven Bolleman's talk *"Bottom up interoperability using semantics in ELIXIR resources"*, given in the ELIXIR track at ECCB (see [`4_Tuesday_1145_Bolleman.pdf`](../4_Tuesday_1145_Bolleman.pdf) in the repository root).
2. [02_formats.md](02_formats.md) - the same triples in Turtle, N-Triples, RDF/XML and JSON-LD.
3. [03_sparql.md](03_sparql.md) - the classic introductory SPARQL tutorial, originally from [SPARQL playground](https://github.com/calipho-sib/sparql-playground) (SIB's earlier standalone training tool). It uses a simple people-and-pets dataset to teach basic triple patterns, property paths, `OPTIONAL`/`FILTER`, aggregation, and a few federated (DBpedia) examples.
4. [04_schema_org.md](04_schema_org.md) - schema.org and Bioschemas.
5. [05_tools.md](05_tools.md) - SPARQL and RDF tools.
6. [06_tips_and_tricks.md](06_tips_and_tricks.md) - publishing your own RDF.

[ontology.ttl](./ontology.ttl) and [resource.ttl](./resource.ttl) are the same dataset shown in the embedded, editable fixture of `03_sparql.md`, split back out into the two plain files the original [SPARQL playground](https://github.com/calipho-sib/sparql-playground) source had. They're dereferenceable at `https://purl.expasy.org/sparql-examples/training/ontology` and `.../resource` (content-negotiated: `Accept: text/turtle` gets you these files directly; anything else redirects to the tutorial page).

[shapes.ttl](./shapes.ttl) is a [SHACL](https://www.w3.org/TR/shacl/) shape describing that same dataset's class hierarchy and properties, validated clean against the real data with Apache Jena's `shacl` CLI:

```sh
shacl validate --shapes basic/shapes.ttl --data basic/ontology.ttl --data basic/resource.ttl
```
