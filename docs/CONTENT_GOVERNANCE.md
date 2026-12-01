# Content governance

An editor registers the original source and drafts a version. A rights owner or authorized representative supplies evidence for the proposed uses. A designated lineage-qualified teacher reviews practice guidance and a fluent reviewer checks every translated version. A publisher releases only versions with the relevant approvals recorded. Reviewer and publisher assignments are pending.

| Stage | Record required to advance |
|---|---|
| Intake | Stable ID, source URL or archive reference, edition or recording date, speaker, publisher, language, translator or interpreter when known, page or timestamp, and verification evidence |
| Rights | Rights holder, evidence location, approved uses and territories, attribution, expiry and contact. Track links, embeds, excerpts, translation and adaptation, hosting, and offline distribution individually. |
| Editorial review | Exact version, attribution, citations, and labels for quotation, translation or editorial guidance. An original-language reviewer checks Burmese wording and a teacher signs off on practice instructions. |
| Publication | Publisher records the approved version, dated reviewer decisions, publication date and any expiry. Public queries serve published, currently cleared versions. Changes to the text, source or scope of use reopen affected reviews. |
| Correction or withdrawal | Record the report and decision, unpublish the affected version, invalidate public caches and issue an offline manifest removal so reconnecting devices remove affected copies. |

Store rights evidence and private reviewer details outside the public API. Show citations and credits on published items. Use official YouTube embeds only after confirming the source and that embedding is available. Load the player after the reader chooses to play. Acquired media goes into R2 only for the uses the rights holder authorized. An item licensed for online access can enter an offline pack only with separate offline clearance.

AI-generated prose cannot be attributed to Sayadaw, and synthetic audio cannot impersonate his voice. The internal preview uses a transparent emblem, Sayadaw U Pandita’s portrait and a contribution credit. Record provenance and obtain sign-off for the public use of each asset and credit before release.


## Current catalog controls

The bundled teaching search validates explicit review and permission fields. Local SQLite book records begin as `preview`. An editor checks the rights record before publishing in the Worker admin. The admin checks that the named R2 object exists. It does not validate rights evidence or teacher approval. Setting a row to draft removes it from the public catalog and prevents subsequent Worker PDF requests for that book. The YouTube migration seeds entries with `published` visibility, so confirm source and embed clearance before exposing the migration’s rows on a public Worker. Keep acquisition PDFs and permission records in authorized storage. The current service worker caches the app shell and reader assets. The proposed withdrawal manifest for offline content remains a release gate. See the [project handoff](HANDOFF.md).
