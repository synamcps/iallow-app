# Agent UI template

Copy of the **CV Tailor** project shape (manifest + `src/` + `ui/` + OCI pack), stripped to a chat shell.

## Layout

```text
agent-ui/
  agent.manifest.yaml   # id, world agent-ui, ui.static
  config.schema.json
  assets/icon.svg
  src/main.ts           # host.state / host.llm handlers
  ui/                   # index.html, app.js, styles.css → ui/dist on build
  package.json          # check / build / pack via sibling SDK CLI
```

## Create your agent in iallow-app

```bash
# from Projects/
cp -R icerberus-agents/templates/agent-ui iallow-app/agents/my-agent
cd iallow-app/agents/my-agent

# edit agent.manifest.yaml → id: your-org/my-agent, name, version, description
# edit src/main.ts and ui/*

# SDK must be built in sibling icerberus (or set ICERBERUS_ROOT / ICERBERUS_SDK)
pnpm run check
pnpm run release
# → dist/<id>-<version>.oci.tar  → upload in Studio
```

Full guide: [docs/creating-an-agent.md](../../docs/creating-an-agent.md) and [iallow-app/docs/creating-an-agent.md](../../../iallow-app/docs/creating-an-agent.md).

Reference implementation: [`market-agents/cv-tailor`](../../market-agents/cv-tailor).
