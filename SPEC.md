# CrossPoint Notes Sync: specification

An Obsidian plugin that copies notes between one folder of an Obsidian vault
and one folder on a CrossPoint e-reader (Xteink X3/X4 and other FreeInk
devices), over Wi-Fi.

## Goal

Today, moving a note between Obsidian and the e-reader means opening the
device's web page and uploading or downloading files by hand. The plugin
replaces this with two commands in Obsidian.

## Scope of v1

- Two manual actions: **Copy to CrossPoint** and **Fetch from CrossPoint**.
- No firmware change. The plugin uses the WebDAV server that CrossPoint
  already starts in its file transfer mode.
- Works with any CrossPoint build that has WebDAV, with or without the
  writer feature.
- Platforms: Obsidian desktop (macOS first) and Obsidian mobile (iOS,
  iPadOS). `isDesktopOnly: false`, so no Node or Electron APIs.
- Interface languages: English (fallback), French, Latin American Spanish.
  Obsidian exposes a single `es` locale, so the Spanish text is shown to
  every Spanish-language Obsidian.

Out of scope for v1: automatic or background sync, deleting files on the
other side, attachments and images, hidden folders, any firmware change.

## Device connection

The user starts file transfer mode on the device, in one of two ways:

- **Join a network**: the device joins the user's Wi-Fi and answers at
  `crosspoint.local` (mDNS).
- **Create hotspot**: the device creates the `CrossPoint-Reader` network.
  The computer or phone joins it and reaches the device at `192.168.4.1`
  (ESP32 default soft-AP address).

The device does not sleep while the web server runs.

If the device cannot be reached, the plugin says so and tells the user to
start file transfer mode on the device.

## Settings

| Setting | Default | Notes |
| --- | --- | --- |
| Vault folder | none, required | Folder in the vault to sync |
| Device folder | none, required | Folder on the SD card, for example `/Ecriture` |
| Device address | `crosspoint.local` | A "Hotspot" button sets `192.168.4.1` |

## Files

- Only `.md` and `.txt` files.
- All subfolders are included. The plugin walks the tree on the device
  folder by folder.
- Missing folders are created on the target side before files are written.
- Folders and files whose name starts with `.` are skipped on both sides.
  The device rejects these paths anyway.

## Actions

### Copy to CrossPoint

For each file in the vault folder:

- New on the vault side, absent on the device: upload it.
- Changed in the vault since the last exchange, unchanged on the device:
  upload it.
- Unchanged on both sides: skip it.
- Changed on both sides, or different on both sides with no history:
  conflict (see below).

### Fetch from CrossPoint

The same rules, in the other direction.

### Deletions and renames

Never propagated. A file that exists on only one side because it was
deleted or renamed on the other is reported as an orphan. Nothing is
deleted.

### Result

A notice sums up the run: files sent, files received, orphans, conflicts.

## Change detection and conflicts

The device's WebDAV server reports the same fixed date for every file, so
dates cannot tell which side changed. The plugin keeps, in its plugin data,
a content hash for every file after each successful exchange. A side has
changed when its current content hash differs from the stored one.

When the run finds conflicts, the plugin shows one summary window that lists
them all. For each file the user chooses:

- keep the Obsidian version,
- keep the device version,
- keep both: the device version is saved next to the note as
  `name (crosspoint).md`.

The user then clicks **Apply**. Files without a conflict are written
normally.

On the first exchange there is no stored hash. Files with the same content
on both sides are recorded. Files with different content are conflicts.

## Commands and UI

- Two commands in the command palette. No default hotkeys.
- A ribbon icon that opens a menu with the two actions.
- A settings tab.

## Device WebDAV facts (CrossPoint firmware)

These come from the firmware source and limit what the plugin can do:

- WebDAV runs in both network modes and CORS headers are on
  (`src/network/CrossPointWebServer.cpp`).
- `PROPFIND` supports depth 0 and 1 only. `infinity` is treated as 1.
- Every entry reports a fixed `getlastmodified` date.
- Any path with a segment starting with `.` gets 403.
- `PUT` fails if the parent folder does not exist. Create it with `MKCOL`
  first.

## Technical choices

- TypeScript, built from the official `obsidian-sample-plugin` template with
  esbuild.
- Network calls through Obsidian `requestUrl`, which works on mobile and is
  not limited by CORS.
- The sync logic (comparison, conflict detection, plan of actions) is pure
  code, separated from Obsidian and network calls.
- Tests with vitest against a fake in-memory WebDAV server.

## Project

- Display name: CrossPoint Notes Sync. Plugin id: `crosspoint-notes-sync`.
- Public repository `yemM/crosspoint-notes-sync`, MIT license.
- The maintainer creates the GitHub repository, tests on a real device, and
  opens the submission PR to `obsidianmd/obsidian-releases`.
