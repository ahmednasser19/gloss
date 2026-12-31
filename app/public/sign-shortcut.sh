# Signs the iPhone shortcut on a Mac, so that Apple accepts it. See "The iPhone shortcut" in README.md.
set -e
folder=$(mktemp -d)
cd "$folder"
curl -fsS -o unsigned.shortcut "${GLOSS:-https://gloss-eight-taupe.vercel.app}/save-to-gloss.shortcut"
plutil -convert binary1 unsigned.shortcut
shortcuts sign --mode anyone --input unsigned.shortcut --output "Save to Gloss.shortcut"
open "Save to Gloss.shortcut"
echo "Done. In the Shortcuts app: leave the code empty, and click Add Shortcut."
echo "Then right-click Save to Gloss, and choose Share > Copy iCloud Link."
