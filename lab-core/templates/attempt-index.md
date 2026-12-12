# Attempt index — <project>

One row per attempt: what changed, why, and what it measured.
Failed probes stay OPEN — never delete a row; supersede by linking.

| date | baseline → variant | the one knob | hypothesis | n / seats | result | verdict | evidence |
|---|---|---|---|---|---|---|---|
| YYYY-MM-DD | A → B | <single difference, or none> | <claim id / exploration> | <n, coverage> | <measured delta or unrecorded> | keeps / drops / OPEN — overturned by <observation> | <raw path or runs/ ledger> |

Rules:

- `unrecorded` is honest; reconstructed numbers are forbidden.
- A row whose hypothesis is a claim id links the claim register row
  both ways (register gains the n; index gains the verdict).
- Provenance: every result names the instrument/command/file.
