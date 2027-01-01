# Dashy, with its server's outbound endpoints held to the addresses its page names, its
# ping and its version checks removed, no theme of its page drawn from another host, and
# its system information answered as its widget reads it: dashy.patch, applied with patch
# --forward, and outside.sh, which edits the built page, fail this build wherever Dashy's
# code no longer fits them, and so does the grep where the widget reads something else.

FROM ghcr.io/lissy93/dashy:4.11.0@sha256:aa0fbcc63a3158f9a0ed52e312691e98f224d819312fe85637c1456a42c33100 AS upstream

FROM alpine:3.24.4@sha256:f59abe656b692d901e184be3445e084786602108599d2a51d229c0f5a48c71bf AS patched
RUN apk add --no-cache patch
COPY --from=upstream /app/server.js /app/server.js
COPY --from=upstream /app/services /app/services
COPY --from=upstream /app/dist /app/dist
COPY dashy.patch outside.sh /
WORKDIR /app
RUN patch -p1 --forward --no-backup-if-mismatch < /dashy.patch
RUN grep -rqF 'data.success||this.error(' dist/assets && grep -rqF 'parseInt(e.memory.freePercent,10)' dist/assets
RUN sh /outside.sh /app

FROM upstream AS checked
USER root
COPY --from=patched /app/services /app/services
COPY status-check.test.js /tmp/
RUN node --test /tmp/status-check.test.js

FROM ghcr.io/lissy93/dashy:4.11.0@sha256:aa0fbcc63a3158f9a0ed52e312691e98f224d819312fe85637c1456a42c33100
COPY --from=checked /app/services /app/services
COPY --from=patched /app/dist /app/dist
USER 1000:1000
