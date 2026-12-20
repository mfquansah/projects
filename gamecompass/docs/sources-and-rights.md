# Sources and rights

| Source | Used for | Terms found | Status |
|---|---|---|---|
| UCSD Steam Video Game and Bundle Data v2 (reviews 1.34 GB, game metadata 2.7 MB), https://cseweb.ucsd.edu/~jmcauley/datasets.html#steam_data | Offline training and evaluation; the local demo catalog | The dataset page and the BERD record (https://berd-platform.de/records/6a6ct-e0t27) state **no license**. Citation requested (Kang & McAuley 2018; Wan & McAuley 2018; Pathak et al. 2017). | Private, local processing only. Raw files, review text, usernames and trained artifacts are **not published** (`data/raw/`, `data/processed/`, `web/public/data/` are gitignored). Only aggregate metrics are public. |
| Kaggle "Game Recommendations on Steam" (A. Kozyriev), https://www.kaggle.com/datasets/antonkozyriev/game-recommendations-on-steam | Not used | Dataset card lists CC0. Download needs credentials not available here. | Not downloaded; license not independently verified beyond the card. |
| Wikidata, https://www.wikidata.org/wiki/Wikidata:Licensing | Not yet used | Structured facts CC0; images and article text are not. | Candidate for a **public** catalog; coverage for play modes unverified. |

## Privacy
Usernames are replaced by a salted-hash pseudonymous integer in preprocessing; review text is dropped; no re-identification attempted. The demo stores a local anonymous profile in the browser only; nothing is sent anywhere.

## Catalog truth
This is a historical Steam research snapshot (2010 to Jan 2018), not a Luna catalog. The prototype makes no claim about availability, prices, devices or streaming. Store-page links are the URLs recorded in the dataset and may have changed.

## Artwork
Original generated abstract tiles. No publisher art, logos or imitation cover art.

## What blocks a public deployment
A public site needs a catalog and any model artifacts whose redistribution is permitted. Until the UCSD authors or another licensed source clears that, the web app runs locally only.
