# Homepage keyword scope correction — 16 December 2026

The reported zero was reproduced with the installed, unmodified SAGE 2.2.4
content-analysis engine against the actual public homepage. Its keyword extractor
chooses the first `article` before `main`. That article was a single Time Me
product card: 66 words, including the model name repeated in six finish options.
Seven occurrences divided by 66 gave the reported 10.61%. The full homepage had
more than 1,400 words and a different subject. Earlier checks verified content
but did not execute this extractor; they did not close this issue.

## Correction

- Product cards and short buying-guide previews use neutral card containers.
  Collection campaign panels use labelled sections. These linked previews are
  not the primary articles on the landing page. Full buying-guide pages retain
  their actual article element. The extractor now reaches the homepage's main
  content. There is no crawler/tool detection or alternate text response.
- Finish options show edition, colour and SKU; their select already names the
  watch. The redundant repeated model prefix is removed. Exact product names,
  IDs, stock, prices, photos, links and functional labels are preserved.
- The visible H1 identifies watches in Kuwait and Diamond Milano. The concise
  description accurately identifies Diamond Milano and Time Me, KWD prices and
  free Kuwait delivery. It does not insert competing manufacturers or colours
  simply because those words appear in a card.
- Five existing original guide previews now show their actual store authorship
  and publication date, with author links and localized time elements. An
  ItemList describes those exact linked BlogPostings, including their real
  publication/edit dates. Their actual article pages have matching edit dates.
  The WebPage names the store as the responsible organizational author. It has
  no invented personal author or homepage datePublished.

The guides were published and edited on 16 December 2026. These are fixed content
dates, not request/build times; change the edit date only when content changes.
The publication date has moved to a small shared metadata module, so the client
card component does not import the complete article text.

## Measured acceptance

The unchanged SAGE content engine is read locally from the installed extension
and evaluated in a controlled Chrome page. No extension files, license, browser
profile settings or score formula are modified. Its diagnostic scripts and full
outputs stay outside Git; no proprietary extension code is shipped in the site.

Private preview results:

| Check | Before | After |
| --- | --- | --- |
| Primary sample | One product article, 66 words | Main content, 1,381 words |
| Keyword Density | 0/100 | 100/100 |
| Entity & Authority | 30/100 | 100/100 |
| Highest keyword density | 10.61% in the card | 2.83% across main content |

Full outputs and post-release live results belong in
`output/playwright/keyword-scope/`. Overall/pillar scores are separate from these
two categories; they must not be described as 100 unless separately measured.
The engine's English-only keyword normalization is not an Arabic language audit.

Browser regression covers English/Arabic, desktop/narrow mobile, light/dark,
real finish selection, selected photo/link, wishlist, compare, product price and
bag. API order submissions, WhatsApp and Google collection requests are blocked.
The broader regression checks every active EN/AR finish and all existing guides.

The current public catalogue contains an active finish DM-027-01 with price and
physical stock unset. Those existing values are preserved. Its Product schema
correctly omits an Offer rather than advertising zero. The old HTTP test wrongly
coerced null to zero; it now checks this genuine unpriced state explicitly.
This release does not write to the catalogue or backend.

The prior Cloudflare resource issue during a sustained crawl remains a separate
open verification item. A successful category score does not establish Google
ranking, indexing or sustained server capacity.
