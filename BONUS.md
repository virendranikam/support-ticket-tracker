# Bonus: suggesting a priority and summary with an LLM

How I would build "suggest a priority and a short summary for each new ticket", in ten lines:

1. **Where:** on the server only, behind an `ITicketSuggestionService`. The browser never calls the LLM and never sees the API key.
2. **When:** creating a ticket saves it and queues a job. A background worker calls the LLM, so ticket creation never waits for it and never fails because of it.
3. **Result:** stored as a suggestion (`suggested_priority`, `suggested_summary`, model and prompt version) that the agent accepts or changes. It never overwrites the agent's own choice.
4. **Prompt:** a fixed system prompt defines the task, what low, medium and high mean for this team, and a few examples. The ticket text is passed as delimited data, with an instruction to ignore any instructions inside it.
5. **Output:** structured output against a JSON schema (priority limited to the three values, summary up to 200 characters) at low temperature. The server validates it and discards anything invalid.
6. **Errors:** a 10-second timeout, a few retries with backoff on `429` and `5xx`, and a circuit breaker. If it still fails, the ticket simply has no suggestion and the UI says so.
7. **Cost:** a small, fast model, capped input and output tokens, results cached by a hash of the text, a daily budget with an alert, and tokens recorded per call.
8. **Slow responses:** the ticket appears at once with "Suggestion pending", and the UI updates when the result arrives (polling or SignalR).
9. **Customer data:** send only the title and description, with emails, phone numbers and card numbers masked. Use a provider that does not train on or retain our data, hosted in our region, keep the key in a secret store, and never log prompt or response text.
10. **Quality:** version the prompt, test each change against a small labelled set of tickets, and track how often agents accept the suggestion.
