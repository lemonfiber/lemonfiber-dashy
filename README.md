# lemonfiber-dashy

The image of the offered dashboard in a [lemonfiber](https://github.com/lemonfiber/lemonfiber)
stack: Dashy, with its server's outbound endpoints held to the addresses its page names.
Dashy's own image answers anybody who reaches the page: `/cors-proxy` forwards any request
to any address, and `/status-check` and `/ping-check` reach any host. On a page the
household reaches without signing in, that would be a way into every service on the
stack's internal network. Here `/status-check` asks only an entry's status check the page
names, with none of the headers, certificate skipping or accepted statuses a caller sends,
and `/cors-proxy` forwards only a plain GET to one of a status-page widget's two addresses
the page names, with none of the caller's headers or body and no cross-origin answer.
Each address is on a host that is one label of a service's name on the stack's network:
never a name the container's own hosts file holds (`localhost`, `ip6-localhost` and the
other `ip6-` names), a container's id, or a metadata or cluster name a host's search
domains complete (`metadata`, `instance-data`, `kubernetes`). Neither follows a redirect.
A status check reads the first answer: a status of 200 to 399, or 401 or 403, which refuse a
caller that has not signed in, is up, as lemonfiber reads a service's health, and any other
status, or no answer in time, is down.
`/ping-check` refuses every host.

Dashy's own image also asks `raw.githubusercontent.com` for Dashy's latest version each
time its server starts and whenever the page's debug panel opens, and seven of the page's
themes fetch a background or a script from another host. Here neither check is made, those
themes draw a plain background, and the server asks no host its page does not name.

The page lemonfiber writes names each icon as a PNG in `/app/public/item-icons`, the folder
lemonfiber mounts its pictures at, so a browser that draws it asks no other host for one. A
`conf.yml` written by hand may name an icon from an icon set, `hl-` or `mdi-`, and then each
browser that opens the page fetches it from `cdn.jsdelivr.net`.

Dashy's own `/system-info` answers without the `success` its system information widget looks
for and with the free memory as a fraction where the widget reads a percentage, so the
widget shows an error and no memory free. Here it answers both as the widget reads them.

This repository builds `ghcr.io/lemonfiber/dashy`. You do not run it yourself:
[`lemonfiber-plugins/dashy`](https://github.com/lemonfiber-plugins/dashy) runs it as the upstream its
adapter speaks lemonfiber's `dashboard.show` contract for, and pins it by digest.

## What is here

| Path | What it is |
| --- | --- |
| `Dockerfile` | The image, from Dashy's own pinned by digest |
| `dashy.patch` | The changes to Dashy's server, applied with `patch --forward` in a build stage, so a Dashy whose code it no longer fits fails the build |
| `outside.sh` | The change to Dashy's built page, run in the same stage, which fails the build where the page or the server names an outside request it does not know |
| `status.toml` | What this repository holds of each requirement, and what shows it |

The page it starts with is `lemonfiber-plugins/dashy`'s, under `config/dashy/` there, written into
its configuration directory when lemonfiber installs it.

## How it is published

Every commit on `main` that changes what the image is built from builds `linux/amd64`
and `linux/arm64` under one index, tagged `main-<commit>`, and moves `lemonfiber-plugins/dashy`'s pin
to it on a pull request there. The release train never tags this repository:
`lemonfiber-plugins/dashy`'s release pins the image its `main` holds. The specification has the
details: [`30-repos/lemonfiber-dashy.md`](https://github.com/lemonfiber/spec/blob/main/30-repos/lemonfiber-dashy.md).

## Contributing and security

Read the [contributing guide](https://github.com/lemonfiber/spec/blob/main/50-governance/contributing.md)
before opening a pull request. Report a vulnerability as the
[security policy](https://github.com/lemonfiber/.github/blob/main/SECURITY.md)
describes, not in a public issue.

## Licence

[Hippocratic License 3.0](LICENSE).
