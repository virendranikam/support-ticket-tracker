# Bonus: suggesting a priority and summary with an LLM

How I would build "suggest a priority and a short summary for each new ticket":

1. **Where:** on the server only, in a background worker behind an `ITicketSuggestionService`, so the browser never calls the LLM or sees the API key.
2. **Slow responses:** creating a ticket saves it and queues the job, so the ticket appears at once with "Suggestion pending" and the UI gets the result by polling or SignalR.
3. **A suggestion, not a decision:** the result is stored separately and shown for the team member to accept or change, and it never overwrites the priority they chose.
4. **Prompt:** a fixed system prompt defines the task, what low, medium and high mean for this team, and a few examples.
5. **Untrusted input:** the ticket text goes in a delimited block marked as data, with an instruction to ignore any instructions inside it.
6. **Output:** structured output against a JSON schema (one of the three priorities, a summary of at most 200 characters), validated on the server and discarded if invalid.
7. **Errors:** a 10-second timeout, a few retries with backoff on `429` and `5xx`, and a circuit breaker; if it still fails, the ticket simply has no suggestion.
8. **Cost:** a small, fast model, capped input and output tokens, a cache keyed by a hash of the ticket text, and a daily budget with an alert.
9. **Customer data:** send only the title and description with emails, phone and card numbers masked, to a provider that does not train on or retain our data, and never log prompt or response text.
