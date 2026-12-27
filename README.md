# SaveWave file mirror

This repository holds stored copies of the SaveWave download files (Save Garage releases) for https://savewavegames.com.

The store links the official release files on GitHub first. It uses these copies only when the original GitHub release is not available. File names and SHA-256 fingerprints match the original release.

## Automatic copies

A scheduled GitHub Actions workflow (`.github/workflows/mirror-latest-release.yml`) runs once an hour and can also be run by hand from the Actions tab. It checks the latest release of `NotHGM/save-garage`. When a newer version appears, it downloads the five release files, checks each SHA-256 fingerprint against the upstream release, and publishes them here as a release tagged `mirror-v<version>`. The SaveWave store finds that release by its tag.

If a copy fails partway, run the workflow again. It finishes the earlier draft release instead of starting over.
