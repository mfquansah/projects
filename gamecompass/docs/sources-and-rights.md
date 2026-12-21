# Sources and rights

| Source | Used for | Terms found | Status |
|---|---|---|---|
| UCSD Steam Video Game and Bundle Data v2 (reviews 1.34 GB, game metadata 2.7 MB), https://cseweb.ucsd.edu/~jmcauley/datasets.html#steam_data | Offline training and evaluation; the local demo catalog | The dataset page and the BERD record (https://berd-platform.de/records/6a6ct-e0t27) state **no license**. Citation requested (Kang & McAuley 2018; Wan & McAuley 2018; Pathak et al. 2017). | Private, local processing only. Raw files, review text, usernames and trained artifacts are **not published** (`data/raw/`, `data/processed/`, `web/public/data/` are gitignored). Only aggregate metrics are public. |
| Kaggle "Game Recommendations on Steam" (A. Kozyriev), https://www.kaggle.com/datasets/antonkozyriev/game-recommendations-on-steam | Not used | Dataset card lists CC0. Download needs credentials not available here. | Not downloaded; license not independently verified beyond the card. |
| Wikidata, https://www.wikidata.org/wiki/Wikidata:Licensing | **Used** for the public catalog | Structured facts CC0; images and article text are not (none are used). | 1,214 games with a Steam ID and English label, by Wikipedia sitelinks. Coverage: genre and release date 100%, any mode 99.7%, ESRB 78%, same-room 8 games, online 2 games. Details: `data/manifests/wikidata_coverage.json`. |

## Privacy
Usernames are replaced by a salted-hash pseudonymous integer in preprocessing; review text is dropped; no re-identification attempted. The demo stores a local anonymous profile in the browser only; nothing is sent anywhere.

## Catalog truth
This is a historical Steam research snapshot (2010 to Jan 2018), not a Luna catalog. The prototype makes no claim about availability, prices, devices or streaming. Store-page links are the URLs recorded in the dataset and may have changed.

## Artwork
Default: original generated abstract tiles. No publisher art or imitation cover art.

Where Wikidata links a **free-licensed** file on Wikimedia Commons (image P18 or logo P154), the public build shows it, hotlinked from Wikimedia (no copies stored here), with author and license on the card and a link to the file page. Only Public domain, CC0, CC BY and CC BY-SA files are used (`recommender/build_media.py`; list in `data/catalog_public/media.json`). 477 of 1,214 games have one (100 images, 377 logos); the rest keep the generated tile. Files under other licenses and anything marked non-free are dropped.
Caveats: a Public domain or CC license covers copyright, not trademark. Logos are shown only as identifiers and the card tooltip notes when Commons flags a trademark. The uploader's license claim on Commons is relied on, not independently verified. Steam store art is not used: it is publisher copyright and the Steam terms do not grant reuse, and "educational" or "demo" use does not change that for a public site.

## What blocks a public deployment
The Steam-derived data and model stay private. The public build (`NEXT_PUBLIC_DATASET` unset) uses only the Wikidata catalog in `data/catalog_public/` and `web/public/data-public/`. A public site needs a catalog and any model artifacts whose redistribution is permitted. Until the UCSD authors or another licensed source clears that, the web app runs locally only.
