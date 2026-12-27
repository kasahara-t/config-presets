#!/usr/bin/env bash
set -euo pipefail

verify_files() {
  local package_dir=$1 archive=$2
  jq -r '"package/package.json", (.exports[] | sub("^\\./"; "package/"))' "$package_dir/package.json" |
    sort > "$archive.expected"
  tar -tzf "$archive" | sort | diff -u "$archive.expected" -
  tar -xOzf "$archive" | betterleaks stdin --redact --analyze=false --validate=false
}

verify_manifest() {
  local package_dir=$1 archive=$2
  tar -xOzf "$archive" package/package.json |
    jq -e --arg dir "$package_dir" --slurpfile source "$package_dir/package.json" '
      def check(condition; field):
        if condition then . else error("\($dir)/package.json: invalid \(field)") end;
      check(.name == $source[0].name; "name")
      | check(.version == $source[0].version; "version")
      | check(.publishConfig.registry == "https://registry.npmjs.org/"; "publishConfig.registry")
      | check(.publishConfig.access == "public"; "publishConfig.access")
      | check(.scripts.preinstall == null; "scripts.preinstall")
      | check(.scripts.install == null; "scripts.install")
      | check(.scripts.postinstall == null; "scripts.postinstall")
    ' > /dev/null
}

verify_integrity() {
  local archive=$1 integrity
  integrity=$(openssl dgst -sha512 -binary "$archive" | openssl base64 -A)
  npm publish "$archive" --access public --ignore-scripts --offline --dry-run --json |
    jq -e --arg archive "$archive" --arg integrity "sha512-$integrity" '
      (length == 1 and .[].integrity == $integrity) or error("\($archive): npm dry-run integrity mismatch")
    ' > /dev/null
}

mkdir "$ARCHIVE_DIR"
for package_dir in "$@"; do
  archive="$ARCHIVE_DIR/${package_dir##*/}.tgz"
  pnpm --dir "$package_dir" pack --out "$PWD/$archive"

  verify_files "$package_dir" "$archive"
  verify_manifest "$package_dir" "$archive"
  verify_integrity "$archive"
done
