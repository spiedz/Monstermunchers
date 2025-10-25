# MonsterMunchers Discord Bot - Changelog

## Version 1.1.0 (Latest)

### ✅ Fixed
- **Windows ESM Import Error** - Fixed `ERR_UNSUPPORTED_ESM_URL_SCHEME` error on Windows by using `pathToFileURL()` for proper file:// URL conversion
- **Deprecated Event Warning** - Changed from `ready` to `clientReady` event to match discord.js v14 standards

### 🎉 New Features
- **`/setup` Command** - Automatically configure your entire Discord server!
  - Creates all roles (Admin, Mod, Member, Movies, Gaming, Events)
  - Creates all channels with proper categories
  - Sets up permissions (read-only announcements, private staff channels)
  - Posts rules embed automatically
  - Posts role selection menu
  - Saves all configuration to database
  - Provides detailed setup report

### 📝 Improvements
- Added `role-menu.js` utility for cleaner role menu creation
- Updated all documentation to include automatic setup option
- Improved error handling in command loaders
- Better Windows compatibility throughout

### 📚 Documentation
- Updated README.md with automatic setup instructions
- Updated SETUP_GUIDE.md with both automatic and manual setup options
- Updated QUICK_REFERENCE.md with /setup command
- Changed `.env.example` to `env.template` for better compatibility

## Version 1.0.0 (Initial Release)

### Features
- **Moderation System**
  - Auto spam detection
  - Invite link filtering
  - Timeout, kick, ban commands
  - Warning system with tracking
  - Comprehensive mod logging

- **Event Management**
  - Create/list/delete community events
  - Discord scheduled event integration
  - Automatic reminders (24h & 1h before)
  - Movie night support with posters

- **Giveaway System**
  - Create timed giveaways
  - One-click entry system
  - Automatic winner selection
  - Reroll capability

- **Suggestion System**
  - Community suggestions with voting
  - Upvote/downvote buttons
  - Threaded discussions
  - Weekly digest for staff

- **Role Management**
  - Self-assign role menu
  - Interest-based roles
  - Automatic welcome role assignment

- **Welcome System**
  - Customizable welcome messages
  - DM welcome messages (optional)
  - Interactive buttons
  - Role selection on join

- **Analytics & Logging**
  - Moderation action logs
  - Bot error logs
  - Spam tracking
  - User warning history

### Commands (14 Total)
- `/setup` - Auto-configure server
- `/ping` - Health check
- `/rules` - Post rules embed
- `/announce` - Post announcements
- `/config` - Configure bot settings
- `/suggest` - Submit suggestions
- `/role` - Manage role menus
- `/event` - Manage events
- `/giveaway` - Manage giveaways
- `/partner` - Partnership management
- `/timeout` - Timeout members
- `/kick` - Kick members
- `/ban` - Ban members
- `/warn` - Manage warnings

### Database
- SQLite with 9 tables
- Persistent configuration
- Event tracking
- Giveaway management
- Suggestion voting
- Moderation logs

### Deployment
- Docker support
- Docker Compose configuration
- Systemd service example
- Full documentation

---

## Upgrade Instructions

If you're already running v1.0.0:

1. **Pull latest changes**
```bash
git pull
```

2. **Redeploy commands**
```bash
npm run deploy-commands
```

3. **Restart bot**
```bash
npm start
# or with Docker:
docker-compose restart
```

That's it! The `/setup` command will now be available.

---

## Coming Soon (Future Updates)

- [ ] Ticket system for support
- [ ] Leveling and XP system
- [ ] Custom welcome images
- [ ] Music bot integration
- [ ] Polls and voting system
- [ ] Auto-role based on activity
- [ ] Reaction roles
- [ ] Starboard feature
- [ ] Custom commands
- [ ] Integration with streaming site API

Have a feature request? Use `/suggest` in your server!




