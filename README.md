# CrossPoint Notes Sync

Copy notes between a folder of your Obsidian vault and a
[CrossPoint](https://github.com/crosspoint-reader/crosspoint-reader) e-reader
(Xteink X3, X4 and other FreeInk devices) over Wi-Fi.

The plugin talks to the WebDAV server that CrossPoint starts in file transfer
mode. It needs no change to the device firmware.

## Use

1. On the device, open file transfer mode. Either join your Wi-Fi network, or
   create the device hotspot and connect your computer or phone to
   `CrossPoint-Reader`.
2. In the plugin settings, set:
   - the vault folder to sync;
   - the device folder, for example `/Ecriture`;
   - the device address: `crosspoint.local` on a shared Wi-Fi network, or
     `192.168.4.1` on the device hotspot.
3. Run **Copy to CrossPoint** or **Fetch from CrossPoint** from the command
   palette or the ribbon icon.

## What gets synced

- `.md` and `.txt` files in the folder and all its subfolders.
- Hidden folders and files (names starting with `.`) are skipped.

## How changes are handled

The device reports the same date for every file, so the plugin compares
content instead. After each exchange it stores a hash of every file. On the
next run:

- a file changed only on the source side is copied;
- a file changed only on the other side is left alone and listed, so you can
  run the other action;
- a file changed on both sides is a conflict. A window lists all conflicts
  and lets you keep the vault version, the device version, or both. "Keep
  both" saves the device version next to the note as `name (crosspoint).md`.

Deletions and renames are never copied. A file that exists on one side only
after being deleted or renamed on the other is listed in the result.

## Network use

The plugin needs network access to reach your CrossPoint device. It only
connects to the device address set in the plugin settings (by default
`crosspoint.local`, or `192.168.4.1` on the device hotspot), and only when you
run one of the two commands.

It reads and writes the synced notes through the device's WebDAV file
transfer server, over plain HTTP on your local network. It does not contact
any internet service, needs no account, and collects no telemetry.

## Mobile

The plugin works on Obsidian for iOS and iPadOS. iOS asks for permission to
access devices on the local network the first time; allow it for Obsidian.

## Development

```bash
npm install
npm run dev     # rebuild on change
npm test        # unit tests against a fake CrossPoint WebDAV server
npm run lint
npm run build
```

## License

MIT
