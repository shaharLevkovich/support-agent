import { writeFileSync, readFileSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));

export function createTicket(summary, orderNumber){
    const issue = String(summary ?? "").trim();
    if (!issue) {
        return { error: "Please provide a summary" };
    }
    const filePath = join(__dirname, 'tickets.json');
    let tickets = [];
    if (existsSync(filePath)) {
        try {
            tickets = JSON.parse(readFileSync(filePath, "utf8"));
        } catch (err) {
            console.error("tickets.json is corrupted:", err.message);
            return { error: "Could not read the tickets file" };
        }
    }
    const ticketId = `T-${1001 + tickets.length}`;
    const ticket = {
        ticketId : ticketId,
        summary : issue,
        orderNumber : orderNumber ?? null,
        createdAt : new Date().toISOString()
    }
    tickets.push(ticket);
    try {
        writeFileSync(filePath, JSON.stringify(tickets, null, 2));
    } catch (err) {
        console.error("Failed to save ticket:", err.message);
        return { error: "Could not save the ticket" };
    }
    return { ticketId, message: "Ticket created" };
}

console.log(createTicket("Test issue one", "124536"));
console.log(createTicket("Test issue two"));