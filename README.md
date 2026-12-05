# iallow-app

Product / user agents for the iCerberus platform (iallow).

Platform code lives in [`../icerberus`](../icerberus).  
Reference agents and the authoring template live in [`../icerberus-agents`](../icerberus-agents).

## Create an agent

```bash
cp -R agents/_template agents/my-agent
# edit agents/my-agent/agent.manifest.yaml and src/main.ts
cd agents/my-agent
pnpm run check && pnpm run release
```

Guide: [docs/creating-an-agent.md](docs/creating-an-agent.md).

Template source of truth for the starter shell: `icerberus-agents/templates/agent-ui`  
(kept in sync with `agents/_template` here). Full reference agent: CV Tailor in `icerberus-agents/market-agents/cv-tailor`.
