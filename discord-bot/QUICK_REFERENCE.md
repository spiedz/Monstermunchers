# MonsterMunchers Discord Bot - Quick Reference

## Essential Commands

### Automatic Server Setup (Recommended)
```
/setup confirm:true             # Auto-create everything!
```

### Manual Configuration (if not using /setup)
```
/config set channel_welcome <id>
/config set channel_rules <id>
/config set channel_announcements <id>
/config set channel_mod_log <id>
/config set role_movies <id>
/config set role_gaming <id>
/config set role_events <id>
/config list
```

### Server Setup Commands
```
/rules                          # Post rules embed
/role menu                      # Post role selection menu
```

### Events
```
/event create title:"Movie Night" datetime:"2025-10-15 20:00"
/event list
/event delete id:1
```

### Giveaways
```
/giveaway create prize:"Prize" duration:60
/giveaway reroll message_id:123456
/giveaway end message_id:123456
```

### Moderation
```
/warn add user:@user reason:"Reason"
/warn list user:@user
/timeout user:@user duration:60 reason:"Reason"
/kick user:@user reason:"Reason"
/ban user:@user reason:"Reason"
```

### Announcements
```
/announce message:"Announcement" title:"Title" ping:true
```

### Community
```
/suggest suggestion:"Your suggestion"
/partner info
/partner post name:"Partner" description:"Description"
```

## File Structure
```
discord-bot/
├── src/
│   ├── commands/       # All slash commands
│   ├── events/         # Discord event handlers
│   ├── handlers/       # Button/menu handlers
│   ├── utils/          # Helper functions
│   └── database/       # Database setup
├── data/               # SQLite database
├── package.json
├── Dockerfile
├── docker-compose.yml
├── README.md           # Full documentation
├── SETUP_GUIDE.md      # Step-by-step setup
└── env.example         # Environment template
```

## Quick Fixes

### Bot not responding?
```bash
npm run deploy-commands
```

### Reset database?
```bash
rm data/bot.db
npm start
```

### Update configuration?
```bash
# Edit .env file, then restart bot
npm start
```

### View logs (Docker)?
```bash
docker-compose logs -f bot
```

## Environment Variables (.env)

**Required:**
- `DISCORD_TOKEN` - Bot token
- `CLIENT_ID` - Application ID
- `GUILD_ID` - Server ID

**Optional:**
- `ENABLE_AUTO_MODERATION=true`
- `ENABLE_WELCOME_DM=true`
- `ENABLE_EVENT_REMINDERS=true`
- `SPAM_THRESHOLD=5`
- `SPAM_WINDOW_SECONDS=10`

## Permissions Integer

Bot needs: `1644971949559`

Includes:
- Manage Roles
- Manage Channels
- Kick Members
- Ban Members
- Timeout Members
- Manage Messages
- Manage Events
- Send Messages
- Embed Links

## Scheduled Jobs

- **Every minute:** Check expired giveaways
- **Every 5 minutes:** Check event reminders
- **Monday 9 AM:** Suggestion digest

## Getting IDs

1. Enable Developer Mode (Settings → Advanced)
2. Right-click channel/role/user
3. Click "Copy ID"

## Database Tables

- `config` - Bot configuration
- `events` - Community events
- `giveaways` - Giveaway data
- `giveaway_entries` - Participants
- `suggestions` - Community suggestions
- `suggestion_votes` - Vote tracking
- `mod_logs` - Moderation history
- `warnings` - User warnings

## Ports & Deployment

**Local Development:**
```bash
npm install
npm run deploy-commands
npm start
```

**Docker:**
```bash
docker-compose up -d
```

**Systemd:**
```bash
sudo systemctl start discord-bot
sudo systemctl status discord-bot
```

## Important URLs

- Developer Portal: https://discord.com/developers/applications
- discord.js Docs: https://discord.js.org
- Bot Invite: https://discord.com/api/oauth2/authorize?client_id=CLIENT_ID&permissions=1644971949559&scope=bot%20applications.commands

## Support Checklist

Bot offline?
- [ ] Check `.env` file
- [ ] Verify token is correct
- [ ] Check bot process is running
- [ ] View logs for errors

Commands not appearing?
- [ ] Run `deploy-commands`
- [ ] Check `applications.commands` scope
- [ ] Wait 5 minutes for sync
- [ ] Try restarting Discord

Permissions error?
- [ ] Bot role above managed roles?
- [ ] Bot has required permissions?
- [ ] Channel permissions allow bot?

Feature not working?
- [ ] Check configuration: `/config list`
- [ ] Verify channel/role IDs correct
- [ ] Check bot logs
- [ ] Test in different channel

---

For detailed information, see [README.md](README.md) and [SETUP_GUIDE.md](SETUP_GUIDE.md)

