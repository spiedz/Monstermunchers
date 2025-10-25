# MonsterMunchers Discord Bot 🎬🤖

A comprehensive, feature-rich Discord bot for the MonsterMunchers streaming community. Built with Node.js and discord.js v14.

## Features

### 🛡️ Moderation
- Auto spam detection & prevention
- Invite link filtering
- Timeout, kick, ban commands
- Warning system with tracking
- Comprehensive moderation logs

### 🎉 Events
- Create & manage community events
- Discord scheduled event integration
- Automatic reminders (24h & 1h before)
- Movie night support with posters

### 🎁 Giveaways
- Simple giveaway creation with duration
- One-click entry system
- Automatic winner selection
- Reroll capability

### 💡 Suggestions
- Community suggestion system
- Upvote/downvote voting
- Threaded discussions
- Weekly digest for staff

### 🎭 Role Management
- Self-assign role menu
- Interest-based roles (Movies, Gaming, Events)
- Automatic role assignment on welcome

### 👋 Welcome System
- Customizable welcome messages
- DM welcome messages (optional)
- Interactive welcome buttons
- Role selection on join

### 📊 Analytics & Logging
- Moderation action logs
- Bot error logs
- Spam tracking
- User warning history

## Quick Start

### Prerequisites
- Node.js 18+ 
- Discord Bot Token ([Discord Developer Portal](https://discord.com/developers/applications))

### Installation

1. **Clone the repository**
```bash
cd discord-bot
```

2. **Install dependencies**
```bash
npm install
```

3. **Configure environment**
```bash
cp env.template .env
```

Edit `.env` and add your bot credentials:
```env
DISCORD_TOKEN=your_bot_token_here
CLIENT_ID=your_client_id_here
GUILD_ID=your_guild_id_here
```

4. **Deploy slash commands**
```bash
npm run deploy-commands
```

5. **Start the bot**
```bash
npm start
```

For development with auto-reload:
```bash
npm run dev
```

## Docker Deployment

### Using Docker Compose (Recommended)

1. **Configure .env file** (copy from env.example)

2. **Build and run**
```bash
docker-compose up -d
```

3. **View logs**
```bash
docker-compose logs -f bot
```

4. **Stop the bot**
```bash
docker-compose down
```

### Using Docker directly

1. **Build image**
```bash
npm run docker:build
```

2. **Run container**
```bash
npm run docker:run
```

3. **Stop container**
```bash
npm run docker:stop
```

## Configuration

### Initial Setup

After the bot is running, you have two options:

#### Option 1: Automatic Setup (Recommended)

Run the `/setup` command to automatically create all channels, roles, and configure everything:

```
/setup confirm:true
```

This will:
- ✅ Create all roles (Admin, Mod, Member, Movies, Gaming, Events)
- ✅ Create all channels (Welcome, Rules, Announcements, General, etc.)
- ✅ Set up proper permissions
- ✅ Post rules and role menu
- ✅ Save all configuration to database

#### Option 2: Manual Setup

If you prefer manual setup, configure channels and roles:

1. **Set channel IDs**
```
/config set channel_welcome <channel-id>
/config set channel_rules <channel-id>
/config set channel_announcements <channel-id>
/config set channel_mod_log <channel-id>
/config set channel_bot_log <channel-id>
/config set channel_suggestions <channel-id>
```

2. **Set role IDs**
```
/config set role_admin <role-id>
/config set role_mod <role-id>
/config set role_movies <role-id>
/config set role_gaming <role-id>
/config set role_events <role-id>
```

3. **View configuration**
```
/config list
```

### Bot Permissions

The bot needs the following permissions:
- Manage Roles
- Manage Channels
- Kick Members
- Ban Members
- Timeout Members
- Manage Messages
- Send Messages
- Embed Links
- Attach Files
- Read Message History
- Add Reactions
- Use External Emojis
- Manage Events

**Permission Integer:** `1644971949559`

### Required Intents

Enable these in the Discord Developer Portal:
- Server Members Intent
- Message Content Intent

## Commands

### Admin Commands
- `/setup` - Automatically configure entire server (roles, channels, permissions)
- `/rules` - Post server rules
- `/announce` - Post an announcement
- `/config` - Configure bot settings

### Moderation Commands
- `/timeout <user> <duration> [reason]` - Timeout a member
- `/kick <user> [reason]` - Kick a member
- `/ban <user> [reason]` - Ban a member
- `/warn add/list/clear <user>` - Manage warnings

### Event Commands
- `/event create <title> <datetime> [description] [poster]` - Create an event
- `/event list` - List upcoming events
- `/event delete <id>` - Delete an event

### Giveaway Commands
- `/giveaway create <prize> <duration>` - Create a giveaway
- `/giveaway reroll <message-id>` - Reroll winner
- `/giveaway end <message-id>` - End early

### Community Commands
- `/suggest <suggestion>` - Submit a suggestion
- `/role menu` - Post role selection menu
- `/ping` - Check bot status

## Features in Detail

### Auto-Moderation

The bot automatically:
- Detects spam (5+ messages in 10 seconds)
- Filters invite links outside designated channels
- Times out repeat offenders
- Logs all actions

Configure in `.env`:
```env
ENABLE_AUTO_MODERATION=true
SPAM_THRESHOLD=5
SPAM_WINDOW_SECONDS=10
SPAM_TIMEOUT_DURATION=300000
```

### Event System

Create movie nights and community events:
```
/event create title:"Movie Night: Inception" datetime:"2025-10-10 20:00" description:"Join us for a mind-bending thriller!" poster:"https://example.com/poster.jpg"
```

The bot will:
- Create a Discord scheduled event
- Post an announcement
- Send reminders 24h and 1h before
- Mark events as completed automatically

### Giveaway System

Simple, fair giveaways:
```
/giveaway create prize:"Discord Nitro" duration:60
```

Users click "Enter" to participate. Winner is randomly selected when time expires.

### Suggestion System

Community-driven improvements:
```
/suggest suggestion:"Add a gaming night channel!"
```

Creates a message with upvote/downvote buttons and a discussion thread.

## Database

The bot uses SQLite for data persistence. Database file is stored at `./data/bot.db`.

### Tables
- `config` - Dynamic configuration
- `events` - Community events
- `giveaways` - Active and past giveaways
- `giveaway_entries` - Giveaway participants
- `suggestions` - Community suggestions
- `suggestion_votes` - Suggestion votes
- `mod_logs` - Moderation history
- `warnings` - User warnings
- `spam_tracking` - Anti-spam data

### Backup

```bash
# Backup database
cp data/bot.db data/bot.db.backup

# Restore database
cp data/bot.db.backup data/bot.db
```

## Scheduled Jobs

The bot runs these jobs automatically:
- **Every minute:** Check expired giveaways
- **Every 5 minutes:** Check event reminders
- **Every Monday 9 AM:** Send suggestion digest to staff

## Troubleshooting

### Bot doesn't respond to commands
1. Check bot is online in Discord
2. Verify slash commands are deployed: `npm run deploy-commands`
3. Check bot has required permissions
4. Enable Message Content Intent in Developer Portal

### Database errors
```bash
# Delete and reinitialize database
rm data/bot.db
npm start
```

### Giveaway/Event not ending
- Check system time is correct
- Verify scheduled jobs are running (check logs)

### Role assignment not working
- Verify role IDs are correct: `/config list`
- Check bot's role is higher than roles it's assigning
- Verify "Manage Roles" permission

## Development

### Project Structure
```
discord-bot/
├── src/
│   ├── commands/          # Slash commands
│   ├── events/            # Event handlers
│   ├── handlers/          # Button/menu handlers
│   ├── utils/             # Utilities
│   ├── database/          # Database logic
│   ├── config.js          # Configuration
│   ├── index.js           # Entry point
│   └── deploy-commands.js # Command deployment
├── data/                  # Database (gitignored)
├── package.json
├── Dockerfile
├── docker-compose.yml
└── README.md
```

### Adding a New Command

1. Create file in `src/commands/`:
```javascript
import { SlashCommandBuilder } from 'discord.js';

export default {
  data: new SlashCommandBuilder()
    .setName('mycommand')
    .setDescription('My command description'),
    
  async execute(interaction, client) {
    await interaction.reply('Hello!');
  },
};
```

2. Deploy commands:
```bash
npm run deploy-commands
```

### Adding a New Event

Create file in `src/events/`:
```javascript
export default {
  name: 'messageDelete',
  once: false,
  
  async execute(message, client) {
    console.log(`Message deleted: ${message.id}`);
  },
};
```

## License

MIT

## Support

For issues or questions:
- Open an issue on GitHub
- Contact server admins

## Credits

Built with ❤️ for the MonsterMunchers community
- discord.js v14
- better-sqlite3
- node-cron

---

**Note:** Remember to keep your bot token secret! Never commit `.env` files to version control.

