# NPC dialogue model routing (v226)

The game keeps movement, pathfinding, traffic, combat, animation, streaming, NPC schedules, and ambient reactions in deterministic game code. The dialogue API runs only when a player opens an NPC conversation or requests a greeting; it is not called by background NPC simulation.

The Worker scores the requested exchange from 0 to 100. Scores 0–20 use deterministic replies for common greetings, thanks, farewells, acknowledgements, and apologies. If a low-scoring phrase has no exact deterministic response, it is promoted to the smallest model instead of returning an empty answer. Scores 21–45 use Groq `llama-3.1-8b-instant`, scores 46–75 use `openai/gpt-oss-20b`, and scores 76–100 use `openai/gpt-oss-120b` by default. Groq's supported-model documentation currently lists these model IDs. A configured model can be changed without editing the game source.

Normal model replies are capped at 140 completion tokens; the mid and strongest tiers are capped at 220 and 300. The prompt governor budgets approximately 900, 1,300, or 1,800 input tokens by tier. ASCII text uses a character estimate and non-ASCII text uses its UTF-8 byte length as a conservative bound; it preserves the latest turn when trimming and includes the system context and conversation. Actual provider tokenization can differ from the estimate.

The memory compressor selects up to three relevant life memories and three witnessed memories, normalizes whitespace, and limits each excerpt to 220 characters. Event-only memories such as a rescue or healing action are rendered as concise descriptions. Exact repeated exchanges are cached for 60 seconds in a bounded per-isolate cache; NPC identity, personality, household, witnessed scene, recent history, selected provider, and model are part of the cache key.

Groq remains the default provider and uses the existing `GROQ_API_KEY` Site secret or the player's Groq key from game settings. Optional OpenAI routing is enabled per tier with `NPC_PROVIDER_CHEAP=openai`, `NPC_PROVIDER_MID=openai`, or `NPC_PROVIDER_STRONG=openai`, plus the corresponding `NPC_MODEL_*` value and the `OPENAI_API_KEY` Site secret. The OpenAI key is read only on the server. The legacy `GROQ_MODEL` setting continues to override the mid-tier Groq model.

Uncached model calls also pass a 30-request-per-minute throttle keyed by Cloudflare's client IP header. Greetings and cache hits do not consume this quota. The throttle is best-effort per Worker isolate; a globally shared quota would require a durable rate-limit service.

## Validation

`tests/npc-model-router.mjs` covers deterministic keyless greetings, all score bands, Groq and optional OpenAI selection, relevant-memory selection and compression, Unicode prompt budgeting, cache isolation when the observed scene changes, and request throttling. `scripts/build-site.mjs` packages the router module alongside the Worker entrypoint.
