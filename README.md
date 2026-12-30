# SaveWave file mirror

This repository holds stored copies of the SaveWave Editor download files for https://savewavegames.com.

The store links the official SaveWave Editor release files on GitHub first. It uses these copies only when the GitHub release is not available. File names and SHA-256 fingerprints match the release.

## Licence, credit and source

Based on Save Garage by NotHGM (https://github.com/NotHGM/save-garage)

SaveWave Editor is free software under the GNU General Public License version 3 (GPL-3.0), with the extra terms in its NOTICE file. See `LICENSE` and `NOTICE` in this repository.

- Source code: https://github.com/clsbanks/savewave-editor
- Licence: https://github.com/clsbanks/savewave-editor/blob/main/LICENSE
- Notice: https://github.com/clsbanks/savewave-editor/blob/main/NOTICE
- Upstream Save Garage: https://github.com/NotHGM/save-garage

This mirror does not modify the files. It is an independent copy, is not the official Save Garage, and is not made, checked or supported by NotHGM. Every release carries `LICENSE`, `NOTICE` and `SOURCE.txt` as extra files, and its notes give the credit and source link.

## Automatic copies

A scheduled GitHub Actions workflow (`.github/workflows/mirror-latest-release.yml`) runs once an hour and can also be run by hand from the Actions tab. It checks the latest release of `clsbanks/savewave-editor`. When a newer version appears, it downloads the three release files, checks each SHA-256 fingerprint against the release, and publishes them here as a release tagged `mirror-v<version>` with the `LICENSE`, `NOTICE` and `SOURCE.txt` files. The SaveWave store finds that release by its tag.

If a copy fails partway, run the workflow again. It finishes the earlier draft release instead of starting over.
