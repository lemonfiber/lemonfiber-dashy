#!/bin/sh
# Takes out of Dashy's built page each request to a host outside the stack that its
# configuration does not ask for, and fails where Dashy's code no longer has the one it
# takes out, or its server or page has another.
set -eu
cd "$1"

fail() {
  echo "outside.sh: $1" >&2
  exit 1
}

# swap <what> <basic regular expression> <replacement>, found once in the page's scripts
swap() {
  what=$1
  pattern=$2
  replacement=$3
  found=$(find dist/assets -name '*.js' -exec grep -oh -- "$pattern" {} + | wc -l)
  [ "$found" -eq 1 ] || fail "$what is in the page $found times, not once"
  find dist/assets -name '*.js' -exec sed -i "s~$pattern~$replacement~" {} +
}

swap 'the version check of the debug panel' \
  'doUpdateCheck:{type:Boolean,required:!1,default:!0}' \
  'doUpdateCheck:{type:Boolean,required:!1,default:!1}'
swap 'the Font Awesome script of the material themes' \
  '\[`material`,`material-dark`\]\.includes(' \
  '[].includes('

# The pictures five themes draw behind the page, and the one Font Awesome glyph the
# material themes draw, as the character it looks like.
glyph=$(printf '\357\201\224')
find dist -name '*.css' -exec sed -i -e 's~url(https\{0,1\}:[^)]*)~none~g' -e "s~$glyph~›~g" {} +
styles=$(find dist -name '*.css' -exec grep -lE "(url\(|@import )[\"']?(https?:)?//" {} +) || true
[ -z "$styles" ] || fail "a stylesheet still asks a host outside: $styles"

# The version check's address, in the one component whose check is off.
checks=$(find dist -name '*.js' -exec grep -oh 'dashy/master/package\.json' {} + | wc -l)
[ "$checks" -eq 1 ] || fail "the page names Dashy's released version $checks times, not once"
if find dist/assets -name '*.js' -exec grep -h 'doUpdateCheck:!0' {} + | grep . >/dev/null; then
  fail 'the page turns a version check on'
fi

# The server's files that name a host outside. None asks it: an XML namespace, an address
# written into a saved page, one printed in an error, and the version check nothing loads.
named=$(find server.js services -name '*.js' -exec grep -lE 'https?://[a-z0-9-]+\.[a-z]' {} + | sort)
known='services/endpoints/opensearch.js
services/endpoints/save-config.js
services/utils/config-validator.js
services/utils/update-checker.js'
[ "$named" = "$known" ] || fail "the server's files naming a host outside are not the known ones: $named"
loads=$(find server.js services -name '*.js' -exec grep -l "/update-checker" {} +) || true
[ -z "$loads" ] || fail "the server still loads its version check: $loads"
