# Owner audience assignments

Saved from the initial 26 browser comments, two follow-up comments and the Ovale chat confirmation on the private 28-model review page, 12 December 2026. Every active finish in a marked family received the owner's assignment.

| Model | Name used during review | Audience |
| --- | --- | --- |
| DM-001 | Waypoint | Men |
| DM-002 | Portico / Serena | Existing exact-SKU Men and Women assignments retained |
| DM-003 | Curva | Women |
| DM-004 | Linea | Men |
| DM-005 | Fiore | Women |
| DM-006 | Calma | Men |
| DM-007 | Metro | Men |
| DM-008 | Arco | Women |
| DM-009 | Contour / Contour Open | DM-009-01 Pink and DM-009-04 White are Women. The other 17 finishes are Men and also Unisex. |
| DM-010 | Riva | Women |
| DM-011 | Sole | Women |
| DM-012 | Quadra | Men |
| DM-013 | Spira | Women |
| DM-014 | Goccia | Women |
| DM-015 | Luce | Women |
| DM-016 | Alto | Men, all six finishes |
| DM-017 | Ovale | Women, all four finishes |
| DM-018 | Vela | Men, all three finishes |
| DM-019 | Sinuosa | Women |
| DM-020 | Aurea | Women |
| DM-021 | Gemma | Women |
| DM-022 | Strada | Men |
| DM-023 | Palette | Women and also Unisex |
| DM-024 | Piazza | Women |
| DM-025 | Unison | Women |
| DM-026 | Octa | Men |
| DM-027 | Tratto | Men |
| DM-028 | Capitolo | Men |

## Counts

There are 172 active finishes. Their primary audiences are 82 Men, 90 Women and zero REVIEW. Twenty of the assigned finishes also appear in the Unisex filter. The Unisex figure overlaps the primary audience counts.

The owner said the remaining DM-009 watches were men’s and could also be Unisex, and described Palette as women/unisex. These comments are implemented as primary Men or Women plus an explicit additional Unisex listing. The two selected DM-009 women’s photos were mapped by their positions and visible SKU captions to DM-009-01 and DM-009-04.

Both previously inactive SKUs remain inactive. Images, model and variant identities, price states, quantities, brands and old links retain their existing bindings.

The approvals are recorded per SKU in [the source roster](../config/catalogue-audience-roster.json). The model and finish decisions with comment numbers are in [catalogue-client-audiences.json](../config/catalogue-client-audiences.json). Regression expectations are retained separately in [approved-sku-roster.json](../tests/fixtures/approved-sku-roster.json).

The admin editor now provides both the primary Gender for this colour field and an Also show in Unisex checkbox. These stored choices drive the shared frontend filtering and search. Saving a different primary audience keeps the model name tied to its original design edition.
