# Signs the iPhone shortcut on a Mac, so that Apple accepts it. See "iPhone and iPad" in README.md.
set -e
address=${1:?"Add your web address at the end of the command."}
folder=$(mktemp -d)
cd "$folder"
curl -fsS -o unsigned.shortcut "${address%/}/save-to-gloss.shortcut"
plutil -convert binary1 unsigned.shortcut
shortcuts sign --mode anyone --input unsigned.shortcut --output "Save to Gloss.shortcut"
open "Save to Gloss.shortcut"
echo "Done. In the Shortcuts app: leave the code empty, and click Add Shortcut."
echo "Then right-click Save to Gloss, and choose Share > Copy iCloud Link."
