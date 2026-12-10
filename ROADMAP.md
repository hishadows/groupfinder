# Roadmap / To-do

## Multi-platform groups (Facebook, Telegram, …)
The schema and site are ready for more platforms: `whatsapp_groups.platform` (default `'whatsapp'`) and the platform tabs in the UI (Facebook and Telegram show "soon" until rows exist).

- [ ] **Facebook groups** (Pranay is collecting the data)
  - [ ] Import FB group data with `platform = 'facebook'`; use the group URL/ID as the unique key (put it in `invite_code`, e.g. `fb:<group id or slug>`), `group_link` = `https://www.facebook.com/groups/<id>`
  - [ ] Store member count / privacy (public/private) in `metadata` (or new columns) and show them on the card
  - [ ] Consider renaming the table to `groups` (keep a `whatsapp_groups` view for the n8n node) once more than one platform is live
- [ ] **Telegram groups/channels**
  - [ ] Extract `t.me/<name>` and `t.me/+<hash>` links in the n8n workflow, save with `platform = 'telegram'`
- [ ] Extend `classify_group_text()` with any new keywords/cities that show up in FB/Telegram names
- [ ] "Submit a group" form on the site (there's already a `whatsapp_group_submissions` table to reuse)
- [ ] Mark dead/expired invite links (periodic link check → `active` column)
- [ ] Report button for spam groups → sets `is_spam = true, tags_locked = true`
