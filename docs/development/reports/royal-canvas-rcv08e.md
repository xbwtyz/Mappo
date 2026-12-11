# Royal Canvas RCV-08E — staged bulk artwork import

Implemented; focused local checks passed. Full hosted qualification must run on the published source; this report does not claim hosted acceptance, merge or release. Owner approved the focused scope and E01–E10 in the existing lanes. Baseline08D source 93acb4b389849ab9daa5f9ed384b194686e4a8dc passed41/41 jobs in [48714093701](https://github.com/xbwtyz/Mappo/actions/runs/48714093701), independently verified.

## User workflow

Palette → Artwork catalogue → Import several images. Select1–32 PNG/JPEG/static WebP files; navigate queued rows to adjust name, native metres, anchors, permitted quarter turns and attribution. Preview an isolated footprint or neutral metre swatch. Explicitly uncheck unwanted or invalid files, then Review and Apply all included rows as one transaction. Cancel preserves the accepted city. New entries remain unassigned; existing matching rules and manual assignments stay exact. Save the city to retain accepted artwork.

Previously the catalogue imported one image at a time. Bulk import now retains distinct entry/resource identities even for duplicate names or identical pixels; it never silently deduplicates, replaces, splits transactions or drops a bad included row.33 files refuse before reading/decode. Pending queue/files/paths/progress are never saved. Existing resource management remains the only removal/replacement interface, with accepted/draft/manual/rule usage labels including disabled rules.

## Implementation and bounds

Two UI modules provide detached staging and mounted controls, using existing header validation, canonical catalogue1, metered Review and independent Apply. No engine module, schema, API or save grammar change:49 engine modules; Schema12, catalogue1, matching1, envelopes1–6, API0.66.0 retained. One Apply creates one revision/event/history entry. Existing physical data, Palette, scatter, manual bindings and matching rules remain unchanged.

Header and cumulative record/pixel preflight precede unnecessary decode. Sequential decoding owns at most one new bitmap/scratch canvas; a private promise queue also serializes across cancelled bulk sessions, so late unabortable browser decoding releases before the next starts. One focused preview canvas is reused. Excluded normalized pixels are released; stale/replaced-city/competing-edit stages are discarded without rebasing. These describe staging ownership, not a total browser heap guarantee.

Every existing allowance remains:32 selected handles maximum;2MiB compressed/image;2048 dimension;1,048,576 pixels/image;4,194,304 joint pixels;256 catalogue entries/resources each;9,216 combined records;20MiB archive;32 history entries/16MiB;6M preparation,2M Review,4M Apply. Heavy existing catalogue history can safely refuse Apply even when input pixels fit. The actual1.6M-pixel existing catalogue refusal preserves exact Snapshot/history; reducing this import alone may not overcome existing full-state history cost. No guard was raised.

## Focused verification

Seven new Node cases and two selected immutable build/reference cases passed. All E01–E10 passed in both browsers offline, covering exact decoded RGBA, inclusion/metadata/preview, real held decode cancellation, one atomic transaction, matching/reference preservation, supported1–6 save/history and frozen readers, image/catalogue/joint record/archive/history boundaries, and actual100/1000/2048-building32-file imports plus physical edit/recovery. Receipts require same source/build/run/attempt and producer/file/input hashes; negative mutations reject incomplete, foreign, false-success, unsafe-ownership and changed-limit evidence. No production diagnostic global is added.

|Browser|Existing lane group|Checks|Local new-group duration|
|---|---|---|---|
|chromium|api|E01, E02, E03, E04|18.7 s|
|chromium|law|E05, E06, E07|42.4 s|
|chromium|supplement|E08, E09, E10|153.3 s|
|firefox|api|E01, E02, E03, E04|26.0 s|
|firefox|law|E05, E06, E07|51.7 s|
|firefox|supplement|E08, E09, E10|172.3 s|

Final candidate SHA256 df2242e23dbc01e8f62b79fed3889039f72aec6b729081d9ca36ffc47fe4d657, 1812844 bytes. Local timings are measured new-group cost, not forecasts or full hosted lane results. Previous08D hosted API walls551/590s, Law483/566s, Supplement331/376s (Chromium/Firefox), plus measured new groups, leave substantial room under unchanged1800s worker walls. Each new group retains900s and actions15s; planners/aggregate remain300s. Preserve16 Node shards and23 browser workers=39 within the40-shard allowance; all105 Node files and previous tests/receipts stay. New groups are additive after existing API/Law/Supplement work. Actual ordinary and completed planners are preflighted on the exact proposed push range before publication.

## Review boundary

Push only the authorized feature branch/draft PR165 and launch full qualification without waiting. Owner visual acceptance and hosted qualification remain outstanding at preparation. Folder/pack exchange, bulk assignment/replacement/deletion, RCV09+, individual scatter movement, GPU/general optimization, merge, release and deployment remain deferred.
