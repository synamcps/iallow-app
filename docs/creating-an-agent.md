# Creating an agent (iallow-app)

Save new agents under **`iallow-app/agents/<name>`**. Do not put them in the `icerberus` platform monorepo.

## Repos

| Path | Role |
| --- | --- |
| `iallow-app/agents/` | Your product agents |
| `iallow-app/agents/_template/` | Starter chat UI (from CV Tailor layout) |
| `icerberus-agents/` | Platform reference agents (CV Tailor, hello, assistants) |
| `icerberus/` | Platform, WIT, SDK, runtime |

## Steps

### 1. Copy the template

```bash
cd ~/Projects/iallow-app
cp -R agents/_template agents/my-agent
cd agents/my-agent
```

For advanced patterns (storage, interview flow, PDF), start from CV Tailor instead:

```bash
cp -R ../icerberus-agents/market-agents/cv-tailor agents/my-agent
# then point package.json scripts at ../../scripts/sdk-cli.mjs (this repo)
```

### 2. Rename the agent

Edit `agent.manifest.yaml`:

- `id: your-org/my-agent`
- `name`, `version`, `description`
- Keep `package.world: icerberus:agent/agent-ui@0.1.0` if you ship UI
- Keep `ui.static: ui/dist`

### 3. Implement

- `src/main.ts` — `host.state` / `host.llm` / `host.data.call`
- `ui/` — static chat UI (`index.html`, `app.js`, `styles.css`)
- `config.schema.json` — install settings
- `assets/icon.svg` — catalog icon

Platform docs (in `icerberus`):

- `docs/agent-development/03-manifest.md`
- `docs/agent-development/04-agent-ui.md`
- `docs/agent-development/05-host-api.md`
- `docs/agent-development/06-publish.md`

### 4. Build the SDK once, then check/pack

```bash
cd ~/Projects/icerberus && pnpm --filter @icerberus/sdk build

cd ~/Projects/iallow-app/agents/my-agent
pnpm run check
pnpm run release
# → dist/<id>-<version>.oci.tar
```

Override SDK location with `ICERBERUS_ROOT` or `ICERBERUS_SDK` if the checkout is not `../icerberus`.

### 5. Upload in Studio

Studio → company → agent → Versions → upload the `.oci.tar` → activate → publish.

## When the platform changes

If `icerberus` changes how agents work (WIT, manifest schema, OCI UI layer, Host API, pack format), update:

1. Reference agents in `icerberus-agents`
2. Template + agents in `iallow-app`

See the Cursor skill **icerberus-agents-sync**.
