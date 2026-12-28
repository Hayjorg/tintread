# Deploy the Tin Tread relay (Cloudflare free plan, buys nothing)

Files: relay/worker.js (ES module) and relay/wrangler.jsonc.
- Worker name: tintread-relay, workers.dev on
- Durable Object binding ROOMS -> class Room, migration tag v1, new_sqlite_classes ["Room"] (SQLite-backed DOs are on the free plan)
- compatibility_date 2025-11-01

With wrangler: `cd relay && npx wrangler deploy`.
With the API: PUT /accounts/{id}/workers/scripts/tintread-relay as multipart, metadata
{"main_module":"worker.js","compatibility_date":"2025-11-01",
 "bindings":[{"type":"durable_object_namespace","name":"ROOMS","class_name":"Room"}],
 "migrations":{"new_tag":"v1","new_sqlite_classes":["Room"]}}
then POST /accounts/{id}/workers/scripts/tintread-relay/subdomain {"enabled":true}.

Check: GET https://tintread-relay.<subdomain>.workers.dev/ returns "Tin Tread relay".
Then set ROOM_RELAY in game.js to wss://tintread-relay.<subdomain>.workers.dev.
