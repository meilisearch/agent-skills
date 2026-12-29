# Conversational search (chat completions)

Meilisearch can answer questions with an LLM. It searches the indexes, passes the hits to the model as context, and streams the answer back through an OpenAI-compatible endpoint. This feature is experimental.

## Setup

1. **Enable the feature** with an admin key: `PATCH /experimental-features` with `{"chatCompletions": true}`. On Meilisearch Cloud, turn it on in the project settings.

2. **Describe each index** that the chat may search, with the index `chat` setting:

   ```json
   PATCH /indexes/products/settings/chat
   {
     "description": "Products sold in the store: name, brand, price, category, description.",
     "documentTemplate": "{{doc.name}} by {{doc.brand}}, {{doc.price}} EUR. {{doc.description | truncatewords: 40}}",
     "documentTemplateMaxBytes": 400,
     "searchParameters": {
       "hybrid": { "embedder": "products-openai", "semanticRatio": 0.7 },
       "limit": 5
     }
   }
   ```

   The model uses `description` to decide which index to search, so write it for the model. `searchParameters` accepts `hybrid`, `limit`, `sort`, `distinct`, `matchingStrategy`, `attributesToSearchOn` and `rankingScoreThreshold`. A low `limit` (3 to 5) and a `semanticRatio` of 0.6 to 0.8 suit conversational queries.

3. **Configure a workspace**, which holds the LLM connection and prompts:

   ```json
   PATCH /chats/support/settings
   {
     "source": "openAi",
     "apiKey": "<LLM_PROVIDER_API_KEY>",
     "prompts": { "system": "You are the store assistant. Answer only from the search results. If they do not contain the answer, say so." }
   }
   ```

   | `source` | Required fields |
   |---|---|
   | `openAi` | `apiKey` (`baseUrl` optional) |
   | `azureOpenAi` | `apiKey`, `baseUrl`, plus the Azure fields in the docs |
   | `mistral` | `apiKey`, `baseUrl` |
   | `vLlm` | `baseUrl` (`apiKey` optional) |

4. **Use a key with the `chatCompletions` and `search` actions.** The Default Chat API Key has both. A custom key needs both.

## Calling it

The endpoint is `POST /chats/{workspace}/chat/completions`. Streaming is required: `"stream": false` returns `501`. The model is chosen per request.

With the OpenAI SDK:

```js
import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: `${process.env.MEILISEARCH_URL}/chats/support`,
  apiKey: process.env.MEILISEARCH_CHAT_KEY,
});

const stream = await openai.chat.completions.create({
  model: process.env.CHAT_MODEL, // a model offered by the workspace's LLM provider
  messages: [{ role: "user", content: "Do you have waterproof hiking boots under 150 EUR?" }],
  stream: true,
});

for await (const chunk of stream) {
  process.stdout.write(chunk.choices[0]?.delta?.content ?? "");
}
```

Other OpenAI-compatible clients, such as the Vercel AI SDK's OpenAI provider, work with the same base URL and key.

## Sources and follow-up questions

The endpoint is stateless. Send the full `messages` history with each request.

Meilisearch sends extra tool calls in the stream, but only for the tools that the request declares in `tools`:

| Tool | Arguments | Use |
|---|---|---|
| `_meiliSearchProgress` | `call_id`, `function_name`, `function_parameters` | Show which search is running. |
| `_meiliSearchSources` | `call_id`, `documents` | Show the documents used for the answer. They contain only the displayed attributes: check that the fields you show, such as the URL, are in `displayedAttributes`. |
| `_meiliAppendConversationMessage` | `role`, `content`, `tool_calls`, `tool_call_id` | Push the arguments object into `messages` before the next request. Without it, follow-up questions lose the results of earlier searches. |

```js
const tools = [
  {
    type: "function",
    function: {
      name: "_meiliSearchSources",
      description: "Provides sources of the search",
      parameters: {
        type: "object",
        properties: {
          call_id: { type: "string" },
          documents: { type: "array", items: { type: "object" } },
        },
        required: ["call_id", "documents"],
        additionalProperties: false,
      },
      strict: true,
    },
  },
  {
    type: "function",
    function: {
      name: "_meiliAppendConversationMessage",
      description: "Append a new message to the conversation based on what happened internally",
      parameters: {
        type: "object",
        properties: {
          role: { type: "string" },
          content: { type: "string" },
          tool_calls: { type: ["array", "null"] },
          tool_call_id: { type: ["string", "null"] },
        },
        required: ["role", "content", "tool_calls", "tool_call_id"],
        additionalProperties: false,
      },
      strict: true,
    },
  },
];
```

Pass `tools` in the request. The arguments of a tool call arrive in several chunks: concatenate `delta.tool_calls[].function.arguments` by `index`, and parse the JSON when the stream ends. The docs page below has a complete example.

## Cost and safety

- Each answer spends tokens with the LLM provider. Anyone holding a chat key can spend them. Call the endpoint from your back end, or put rate limits in front of it, rather than exposing the key in a public page.
- Keep the system prompt strict about answering only from search results, and test questions the index cannot answer.

## Docs

- Chats API: https://www.meilisearch.com/docs/capabilities/agentic_search/advanced/chats_api.md
