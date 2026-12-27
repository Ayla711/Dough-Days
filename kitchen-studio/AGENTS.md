# Kitchen studio recovery and saving

These steps apply only to this standalone kitchen preview. User instructions for the current task take precedence.

- Work in the Git checkout of `kitchen-studio/` on `backup/kitchen-studio-v14` in `Ayla711/Dough-Days`. Check the remote tip and local changes before editing. On a new machine fetch this branch before reconstructing any missing assets. Restore a complete kit with `python3 save.py restore studio` in a fresh checkout.
- Keep source assets in version control. Use `studio/` only for generated output. Preserve any hand-edited Blender work or original assets separately in the kitchen project before rebuilding. Do not rely on a temporary server, chat history, or a local commit for recovery.
- At each meaningful milestone, before expensive renders and before pausing, review the diff, explicitly stage the intended kitchen files and run `npm run checkpoint -- "description"` when authorized. This saves source to the independent branch. If access fails, report the unpushed work as pending.
- Before handing over a changed preview, regenerate the affected assets and views. Run `npm run backup -- "description"` to save the source, verify, package and push the kit, then fetch it back. Report success only after the remote readback and checksum checks pass. Record the verified Git commit in the handoff.
- Never push unrelated files, credentials, caches or personal data. Never force push, merge to main or deploy as part of a kitchen backup.
