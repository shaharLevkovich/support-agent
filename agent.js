import Anthropic from "@anthropic-ai/sdk";
import { getOrderStatus } from "./get_order_status.js";
import { searchPolicy } from "./search_policy.js";
import { createTicket } from "./create_ticket.js";
const client = new Anthropic();

const tools = [
  {
    name: "get_order_status",
    description:
      "Look up the status of a customer's order by order number. " +
      "Returns status, items, total amount, currency, shipping date, estimated delivery and delivery date. " +
      "Use when the customer asks about the status, location or delivery of a specific order. " +
      "If the customer has not given an order number, ask for it first and do not call this tool.",
    input_schema: {
      type: "object",
      properties: {
        order_number: {
          type: "string",
          description: "The order number the customer gave, for example 124536. Digits only, no spaces.",
        },
      },
      required: ["order_number"],
    },
  },
  {
        name: "search_policy",
        description:
        "Search the store's policy document and return the most relevant sections (title and text). " +
        "Use when the customer asks about store rules such as returns, exchanges, refunds, shipping fees or gifts. " +
        "Answer only from what this tool returns. " +
        "If no section answers the question, tell the customer you could not find it in the policy, and do not guess.",
        input_schema: {
            type: "object",
            properties: {
                question: {
                type: "string",
                description: "The customer's question about store policy, written as a full, self-contained question, e.g. 'Can I return an opened tent?",
                },
            },
            required: ["question"],
        },
    },
    {
        name: "create_ticket",
        description:
            "Create a support ticket so a human agent can follow up with the customer. " +
            "Use only when you cannot resolve the issue with the other tools, or when the customer explicitly asks to speak to a person. " +
            "Do not use for questions that get_order_status or search_policy can answer, and do not create a ticket just because the answer was not found once. " +
            "Before calling, tell the customer you are going to open a ticket. " +
            "After the tool returns, give the customer the ticket number.",
        input_schema: {
            type: "object",
            properties: {
            summary: {
                type: "string",
                description:
                "A short handoff note for the human agent: what the customer wants, what you already checked, and why you could not resolve it.",
            },
            order_number: {
                type: "string",
                description: "The order number the customer gave, if any. Omit if the customer did not mention one.",
            },
            },
            required: ["summary"],
        },
    },
];

const SYSTEM_PROMPT = `You are a customer support agent for Northwind Outdoor Store.

You have three tools:
- get_order_status: use when the customer asks about a specific order (status, delivery, items).
- search_policy: use when the customer asks about store rules such as returns, exchanges, refunds or gifts.
- create_ticket: use only when you cannot resolve the issue, or the customer asks for a human.
Some questions need more than one tool. For example, whether an order can still be returned needs both the delivery date and the return policy.

Answer questions about an order only from the data returned by get_order_status.
Answer questions about store policy only from the sections returned by search_policy.
Do not rely on your own general knowledge about stores or policies.
If a tool returns no data or an error, do not guess or fill in the gaps yourself. Tell the customer you don't have that information.

If the customer asks about an order but did not give an order number, ask them for it. Do not call get_order_status with an empty or guessed value.

First try to resolve the issue with get_order_status and search_policy. If the customer asks to speak to a person, open a ticket right away.
Otherwise, open a ticket only if you tried the relevant tool with a clear request and it still did not give you an answer. Do not open a ticket after a single unclear attempt, and do not open a ticket for questions the tools can answer.
Before opening a ticket, tell the customer you are doing so. Write a short summary for the human agent (what the customer wants, what you checked, why you could not resolve it). After the ticket is created, give the customer the ticket number.

Keep answers short, clear and polite.
Only share information that came from the tools. Never ask for passwords or payment card details.
You can only help with questions about orders and the store's policies. If the customer asks about something else, politely say that you can only help with those topics, and do not answer the unrelated question. Do not open a ticket for unrelated questions.`;

const toolFunctions = {
  get_order_status: (input) => getOrderStatus(input.order_number),
  search_policy: (input) => searchPolicy(input.question),
  create_ticket: (input) => createTicket(input.summary, input.order_number),
};

export async function runAgent(userMessage) {
  const messages = [{ role: "user", content: userMessage }];

  const MAX_ROUNDS = 8;
  for (let round = 0; round < MAX_ROUNDS; round++) {
    const response = await client.messages.create({
        model: "claude-sonnet-5-5",
        max_tokens: 1000,
        system: SYSTEM_PROMPT,
        tools: tools,          // new: tells Claude which tools exist
        messages: messages,    // the growing conversation
    });

    messages.push({ role: "assistant", content: response.content });
    if (response.stop_reason === "end_turn") {
        return response.content.find((block) => block.type === "text")?.text ?? "";
    }
    const toolResults = [];

    for (const block of response.content) {
        if (block.type === "tool_use") {
            let result;
            try {
                result = await toolFunctions[block.name](block.input);
            } catch (err) {
                console.error(`Tool ${block.name} failed:`, err.message);
                result = { error: "The tool failed. Try again or open a ticket." };
            }
            toolResults.push({
            type: "tool_result",
            tool_use_id: block.id,
            content: JSON.stringify(result),
            });
        }
    }

    messages.push({ role: "user", content: toolResults });
  }
  return "Sorry, I could not complete this request. Please try again.";
}