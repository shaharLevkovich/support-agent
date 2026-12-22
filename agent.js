import Anthropic from "@anthropic-ai/sdk";
import { getOrderStatus } from "./getOrderStatus.js";
import { searchPolicy } from "./searchPolicy.js";
import { createTicket } from "./createTicket.js";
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
      type: "object",
      properties: {
        question: {
          type: "string",
          description: "The customer's question about store policy, written as a full, self-contained question, e.g. 'Can I return an opened tent?",
        },
      },
      required: ["question"],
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