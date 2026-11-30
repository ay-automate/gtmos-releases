# Images and architectures

> The GTM OS images for linux/amd64 and linux/arm64: what is published, how to check a tag's platforms, and upgrading on an arm64 host.
> Written for GTM OS 0.3.2. Updated 2026-11-30. Web page: https://ay-automate.github.io/gtmos-releases/operate/images-and-architectures.html

From 0.3.2, the four GTM OS images (`gtmos-api`, `gtmos-worker`, `gtmos-mcp` and `gtmos-console`) are built for linux/amd64 and linux/arm64 and published as one multi-architecture tag each. A host with an Intel or AMD processor, or an Apple Silicon or Linux arm64 host, pulls the matching build from the same tag. 0.3.1 and older images are amd64 only.

One thing is not confirmed yet: arm64 has not been run on real arm64 hardware. It was proven under emulation on the mcp image only. Treat arm64 as built and checked, not yet confirmed in daily use. 0.3.2 is not released yet, so the tags below do not exist until the release date is announced.

## What is published

Images are at `ghcr.io/ay-automate/gtmos-api`, `gtmos-worker`, `gtmos-mcp` and `gtmos-console`, one tag per release (`0.3.2`, and `stable` once the stable channel moves). Each tag is a manifest list that carries both platforms. The database image is `pgvector/pgvector:pg16`.

How each image becomes two:

- **api, worker and mcp.** The whole build runs once per platform, so the native parts (the Prisma query engine and schema engine) are installed for that platform. Each image carries one engine for its own architecture.
- **console.** The Next.js bundle is plain JavaScript and is built once. The same bundle goes into both images. During each platform's build, every native `.node` file that is not built for that platform is removed. The arm64 console shares the amd64 build's JavaScript bundle.

Before a release is cut, a check (`release:verify --multiarch`) must pass for every image on both platforms. It fails if an image is not a manifest list with both platforms, if a native addon in the image is for the wrong architecture, or if the image holds source code, source maps, local paths or keys.

## Check which platforms a tag has

1. **Inspect the tag.** Run this once the release is published.

   ```bash
   docker buildx imagetools inspect ghcr.io/ay-automate/gtmos-api:0.3.2
   ```

   Done when: the output lists both `linux/amd64` and `linux/arm64`. Repeat for `worker`, `mcp` and `console`.

2. **Check what architecture a container runs.**

   ```bash
   docker run --rm ghcr.io/ay-automate/gtmos-api:0.3.2 node -e "console.log(process.arch)"
   ```

   Done when: it prints `x64` on an Intel or AMD host and `arm64` on an arm64 host. If it prints `x64` on an arm64 host, Docker is running the amd64 image under emulation. Add `--platform linux/arm64` to force the native one.

## Upgrading on an arm64 host

- An upgrade from 0.3.1 pulls the new arm64 images for 0.3.2. Your 0.3.1 images were amd64 only, so on an arm64 host they ran under emulation.
- A proof of an arm64 upgrade needs 0.3.2 as the starting release, because both the old and the new release must ship arm64. The first arm64 upgrade hop that can be proven is 0.3.2 to the next release.
- Use the normal steps in [Upgrade and rollback](https://ay-automate.github.io/gtmos-releases/operate/upgrade-and-rollback.html). Nothing about the commands changes.

## Known limits

- arm64 on real hardware is not confirmed. Please report a problem with the output of the `process.arch` command above.
- The emulation proof was done on the mcp image. No arm64 image has been run on real hardware.
- If a future console feature needs a native Linux library, it will be installed per platform. None is needed today.

## If something goes wrong

- **"no matching manifest for linux/arm64".** The tag you pulled is from 0.3.1 or older, which is amd64 only. Use a 0.3.2 tag.
- **A container exits at once with "exec format error".** Docker started an image built for the other architecture. Pull again with `--platform` set to your host's platform.
- **The console fails on arm64.** Collect `docker compose logs console` and report it. This is the first run on real hardware that nobody has confirmed.
- **`imagetools inspect` shows only one platform.** The tag is not the published release tag. Do not run it. Wait for the announcement.
