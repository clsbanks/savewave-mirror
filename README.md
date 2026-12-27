# SaveWave file mirror

This repository holds stored copies of the SaveWave download files (Save Garage releases) for https://savewavegames.com.

The store links the official release files on GitHub first. It uses these copies only when the original GitHub release is not available. File names and SHA-256 fingerprints match the original release.

## Licence, credit and source

Based on Save Garage by NotHGM (https://github.com/NotHGM/save-garage)

Save Garage is free software under the GNU General Public License version 3 (GPL-3.0), with the extra terms in its NOTICE file. See `LICENSE` and `NOTICE` in this repository.

- Source code: https://github.com/NotHGM/save-garage
- Licence: https://github.com/NotHGM/save-garage/blob/main/LICENSE
- Notice: https://github.com/NotHGM/save-garage/blob/main/NOTICE

This mirror does not modify the files. It is an independent copy, is not the official Save Garage, and is not made, checked or supported by NotHGM. Every release carries `LICENSE`, `NOTICE` and `SOURCE.txt` as extra files, and its notes give the credit and source link.

## Automatic copies

A scheduled GitHub Actions workflow (`.github/workflows/mirror-latest-release.yml`) runs once an hour and can also be run by hand from the Actions tab. It checks the latest release of `NotHGM/save-garage`. When a newer version appears, it downloads the five release files, checks each SHA-256 fingerprint against the upstream release, and publishes them here as a release tagged `mirror-v<version>` with the `LICENSE`, `NOTICE` and `SOURCE.txt` files. The SaveWave store finds that release by its tag.

If a copy fails partway, run the workflow again. It finishes the earlier draft release instead of starting over.
