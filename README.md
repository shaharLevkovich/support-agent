# Customer Support Agent (Claude Tool Use)

A customer support agent for an imaginary outdoor store. Claude decides on its own which tool to use: look up an order, search the store's policy (RAG), or open a ticket for a human agent. The agent stays within clear boundaries: it answers only from what the tools return, politely declines out-of-scope questions, hands off to a human when it can't help, and keeps running even when a tool fails.

## How It Works

The agent is a loop. Claude decides, and the code executes:

1. The customer's question is sent to Claude together with the system prompt and the tool definitions.
2. Claude either answers (`end_turn`) or asks to use a tool (`tool_use`).
3. If it asks for a tool, the code runs the matching function and sends the result back to Claude.
4. The loop repeats until Claude gives a final answer, up to a maximum of 8 rounds.

**Who does what**

| Claude (decides) | The code (executes and controls) |
|---|---|
| Chooses which tool to use, if any | Runs the tool function Claude asked for |
| Writes the tool's input | Validates the input and filters the output |
| Writes the final answer to the customer | Limits rounds and catches tool errors |

### Tools

| Tool | Purpose |
|---|---|
| `get_order_status` | Looks up an order by number. Returns only the fields the agent needs, with no name, email, phone or address. |
| `search_policy` | Semantic search (RAG with local embeddings) over the store's return policy. |
| `create_ticket` | Opens a ticket for a human agent, with a short handoff summary. |

## Safeguards

- **No invented answers:** the agent answers only from tool results. If a tool returns nothing, it says it doesn't have the information instead of guessing.
- **Minimal data:** `get_order_status` returns an explicit list of fields, so personal details (name, email, phone, address) never reach the model.
- **Human handoff:** if the customer asks for a person, the agent opens a ticket right away. For other unresolved questions, it first tries the relevant tools, and only then offers or opens a ticket.
- **Scope limit:** unrelated questions are politely declined, without opening a ticket.
- **Round limit:** the loop stops after 8 rounds.
- **Resilient tools:** each tool call is wrapped in `try/catch`, so a failing tool does not crash the agent. Tools validate their input and handle a corrupted tickets file.

## Example

**Customer:** Order 124536 arrived. Can I still return the bottle?

The agent called two tools on its own:
1. `get_order_status("124536")`: delivered on 2026-12-15
2. `search_policy("Can I return an item after delivery?")`: items can be returned within 30 days of delivery

**Agent:** Your order 124536 includes the Farm bottle. It was delivered on 15 December 2026. Our policy lets you return most items within 30 days of the delivery date, so the window ends on 14 January 2027. I couldn't find anything in the policy about special conditions for bottles. If you'd like, I can open a ticket so a team member can confirm that for you.

## How to Run

Requires Node.js 22 or newer and an Anthropic API key (console.anthropic.com).

```bash
git clone https://github.com/shaharLevkovich/support-agent
cd support-agent
npm install
export ANTHROPIC_API_KEY="your-key-here"
node ask.js "Where is order 124536?"
```

The first run downloads a small embeddings model (about 25 to 90 MB) and caches it locally. No second API key is needed.

Try also: `node ask.js "I want to talk to a person"` (creates a ticket in `tickets.json`) and `node ask.js "What is the weather today?"` (politely declined).