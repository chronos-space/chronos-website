# Four-program website organization

The current website structure supersedes the historical five-program brief:

| Current route  | Program                                                                                           |
| -------------- | ------------------------------------------------------------------------------------------------- |
| `#programs/01` | Pre-University Program — unchanged                                                                |
| `#programs/02` | Applied Skills Training — unchanged                                                               |
| `#programs/03` | Product Development — University Project Incubation and Development of New Productive Enterprises |
| `#programs/04` | Consulting and Engineering Services                                                               |

`#programs/05` is replaced in place with `#programs/04` using `history.replaceState`. It does not add a redirect entry or create a back-button loop. Refresh and hash navigation both apply the same mapping.

The old numeric `#programs/04` is ambiguous: it formerly meant Product Development and Enterprise Support, while the required new numbering assigns it to Consulting. The router cannot infer which meaning an external link intended. It therefore always renders the current Consulting page and displays an explicit numbering-update note linking the former program to Product Development at `#programs/03`. This avoids silently sending current Consulting links to the wrong program. Existing internal links are generated from the new shared program data.

Semantic aliases `#programs/product-development` and `#programs/product-development-and-enterprise-support` resolve in place to `#programs/03`. Existing `#programs/03` incubation links now open the merged page, where the student-initiated stream is prominent and directly reachable from its two-path navigation.

The original official content documents and the Pre-University program excerpt are historical sources and have not been rewritten. The current two-stream descriptions come from the subsequent restructuring brief supplied by Chronos.

## Project origin

University-Initiated Projects and Chronos-Initiated Projects are separate categories. A record can be placed in a category only when its origin is verified. The existing Sign Language Project remains under **Origin awaiting verification**; neither the project's name, its academic context nor the conceptual glove asset establishes an origin. No projects or companies have been fabricated to populate the two categories.

Future records should include name, description, verified origin, technical disciplines, development stage, approved media, technical challenges and production considerations. Public contact functionality remains a copy-only inquiry form; no application, booking or message backend is implied.
