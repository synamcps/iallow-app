# Docker agent template

HTTP agent packaged as a **Docker image** (`package.kind: docker-image`). Runs on the Control Plane Docker pool; ui-host proxies UI/API to the container. No WASM / OCI UI layer.

Platform guide: [`icerberus/docs/agent-development/07-docker-agents.md`](../../../icerberus/docs/agent-development/07-docker-agents.md).

## Layout

```text
agent-docker/
  agent.manifest.yaml
  config.schema.json
  Dockerfile
  server.mjs              # /healthz, /, /api/*, /v1/invoke
  public/                 # static UI
  assets/icon.svg
  package.json
```

## Local check

```bash
cd templates/agent-docker
node server.mjs
# another terminal
curl -sf http://127.0.0.1:8080/healthz
curl -sf http://127.0.0.1:8080/api/session
```

With Docker:

```bash
docker build -t ghcr.io/example/docker-agent:0.1.0 .
docker run --rm -p 8080:8080 \
  -e ICERBERUS_INSTALLATION_ID=dev \
  -e ICERBERUS_AGENT_ID=local/docker-agent \
  -e ICERBERUS_ACCOUNT_ID=dev \
  -e ICERBERUS_GRANTS='[]' \
  ghcr.io/example/docker-agent:0.1.0
```

## Publish in Studio

1. Push the image and copy the immutable digest (`image@sha256:…`).
2. Studio → agent → Versions → **Docker image** → repository + digest + port → activate.

## Use this template

```bash
cd ~/Projects/iallow-app
cp -R agents/_docker-template agents/my-docker-agent
```

Canonical reference: `icerberus-agents/templates/agent-docker`.
