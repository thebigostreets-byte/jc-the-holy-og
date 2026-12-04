# Ten verified bug fixes

Each item below failed its reproduction on the previous source and passes after
this checkpoint. The ten cases execute the real conversation handlers, download
code, worker template, or NPC memory API with controlled browser/service inputs.

1. Delayed voice initialization could speak an NPC reply after the conversation
   closed. Closing, switching or hiding now invalidates and cancels queued speech.
2. A completed Whisper request could append the old NPC's recording into a newly
   opened NPC conversation. Results now belong to their originating session.
3. Repeated microphone taps during permission prompts could request multiple
   streams, and a late grant could start recording in a different NPC dialog.
   Permission acquisition is single-flight and bound to its original session.
4. MediaRecorder errors left capture tracks running. Error cleanup now stops the
   microphone and invalidates the failed recorder before another session starts.
5. Whisper input threw on browsers without AbortSignal.timeout. It now uses a
   cancellable controller/timer covering both response headers and body parsing.
6. Unreadable saved city entries stopped download/resume. Cache lookup/body-read
   failures now fall back to a fresh, checksum-verified network copy.
7. One city asset failure left a parallel request hanging up to its two-minute
   timeout. Failure now aborts the shared batch and outstanding network requests.
8. Truncated segmented offline assets were reassembled and served as valid city
   data. Stored byte counts now reject incomplete bodies before network fallback.
9. Cache lookup exceptions prevented otherwise available online city assets from
   loading. Offline lookup failures now preserve the network fallback path.
10. A witness seeing Satan after JC perform the same movement missed the second
    actor's event. Observations now persist and compare actor identity as well as
    movement state, without duplicating events after reload.

Related existing checks cover checksums, corrupt-cache repair, storage refusal,
OPFS/chunk storage, pause/resume, controller takeover, road layering, witness
provenance, rumor limits and storage-disabled behavior. Two stale test assumptions
were updated: the voice/portrait test now admits the current full identity catalog,
and the planner test waits for its existing asynchronous health discovery before
resolving the mocked plan. Neither changes runtime behavior.

Limits: simulated permission/recording/error cases do not constitute a physical
microphone test on every browser. No new AI credential or provider was configured.
No device FPS or complete mobile offline-download claim is made.
