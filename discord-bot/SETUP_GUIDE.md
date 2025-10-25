# MonsterMunchers Discord Bot - Complete Setup Guide

## Step-by-Step Setup

### 1. Create Discord Bot

1. **Go to Discord Developer Portal**
   - Visit: https://discord.com/developers/applications
   - Login with your Discord account

2. **Create New Application**
   - Click "New Application"
   - Name it "MonsterMunchers Bot"
   - Accept terms and create

3. **Configure Bot**
   - Go to "Bot" section in left sidebar
   - Click "Add Bot" → Confirm
   - **Save your Bot Token** (keep this secret!)
   
4. **Enable Intents**
   - Scroll to "Privileged Gateway Intents"
   - Enable:
     - ✅ Server Members Intent
     - ✅ Message Content Intent
   - Click "Save Changes"

5. **Get IDs**
   - Go to "General Information" section
   - Copy "Application ID" (this is your CLIENT_ID)

### 2. Invite Bot to Server

1. **Generate Invite URL**
   - Go to "OAuth2" → "URL Generator"
   - Select scopes:
     - ✅ `bot`
     - ✅ `applications.commands`
   - Select permissions:
     - ✅ Manage Roles
     - ✅ Manage Channels
     - ✅ Kick Members
     - ✅ Ban Members
     - ✅ Timeout Members
     - ✅ Manage Messages
     - ✅ Manage Events
     - ✅ Send Messages
     - ✅ Embed Links
     - ✅ Attach Files
     - ✅ Read Message History
     - ✅ Add Reactions
     - ✅ Use External Emojis
   
2. **Copy and visit the generated URL**
   - Select your server
   - Authorize

### 3. Get Server (Guild) ID

1. **Enable Developer Mode in Discord**
   - User Settings → Advanced
   - Enable "Developer Mode"

2. **Get Guild ID**
   - Right-click your server icon
   - Click "Copy Server ID"
   - This is your GUILD_ID

### 4. Install & Configure Bot

1. **Navigate to bot directory**
```bash
cd discord-bot
```

2. **Install dependencies**
```bash
npm install
```

3. **Create .env file**
```bash
cp env.template .env
```

4. **Edit .env file**
Open `.env` in a text editor and add:
```env
DISCORD_TOKEN=paste_your_bot_token_here
CLIENT_ID=paste_your_application_id_here
GUILD_ID=paste_your_server_id_here

# Keep other settings as default for now
ENABLE_AUTO_MODERATION=true
ENABLE_WELCOME_DM=true
ENABLE_EVENT_REMINDERS=true
```

5. **Deploy slash commands**
```bash
npm run deploy-commands
```

You should see:
```
✅ Successfully deployed X commands to guild!
```

6. **Start the bot**
```bash
npm start
```

You should see:
```
🤖 ══════════════════════════════════════
   Bot: YourBotName#1234
   Servers: 1
   Commands: 12
   Status: Online
══════════════════════════════════════

✅ Bot is ready!
```

### 5. Configure Discord Server

#### Create Channels

Create these channels in your Discord server:

**Welcome & Info**
- `#welcome` (view-only for members)
- `#rules` (view-only for members)
- `#announcements` (view-only for members)

**Community**
- `#general`
- `#media`
- `#memes`
- `#suggestions`

**Growth (Optional)**
- `#self-promo`
- `#partnerships`

**Staff (Private)**
- `#mod-chat` (mods only)
- `#mod-log` (mods only)
- `#bot-log` (mods only)

#### Create Roles

Create these roles:
- `@Admin` - Full permissions
- `@Mod` - Timeout, Kick, Ban, Manage Messages
- `@Member` - Default role
- `@Movies` - Interest role
- `@Gaming` - Interest role
- `@Events` - Event notifications

**Important:** Bot's role must be ABOVE the roles it manages!

### 6. Configure Server

You have two options:

#### Option A: Automatic Setup (Recommended & Easy!)

Simply run this command in any channel:
```
/setup confirm:true
```

This will automatically:
- ✅ Create all roles (Admin, Mod, Member, Movies, Gaming, Events)
- ✅ Create all channels with proper categories
- ✅ Set up permissions (read-only announcements, private staff channels)
- ✅ Post rules embed
- ✅ Post role selection menu
- ✅ Configure everything in the database

**That's it!** Your server is ready to use.

#### Option B: Manual Configuration

If you prefer to create channels and roles yourself:

**Create Channels Manually:**
- Welcome & Info: `#welcome`, `#rules`, `#announcements`
- Community: `#general`, `#media`, `#memes`, `#suggestions`
- Voice: General VC, Gaming VC
- Growth: `#self-promo`, `#partnerships`
- Staff: `#mod-chat`, `#mod-log`, `#bot-log`

**Create Roles Manually:**
- `@Admin`, `@Mod`, `@Member`, `@Movies`, `@Gaming`, `@Events`

**Then configure with commands:**

Get channel and role IDs (right-click → Copy ID with Developer Mode enabled).

```
/config set channel_welcome <welcome-channel-id>
/config set channel_rules <rules-channel-id>
/config set channel_announcements <announcements-channel-id>
/config set channel_general <general-channel-id>
/config set channel_mod_log <mod-log-channel-id>
/config set channel_bot_log <bot-log-channel-id>
/config set channel_suggestions <suggestions-channel-id>
/config set role_admin <admin-role-id>
/config set role_mod <mod-role-id>
/config set role_movies <movies-role-id>
/config set role_gaming <gaming-role-id>
/config set role_events <events-role-id>
/config list
```

### 7. Test Bot Features

#### Post Rules
```
/rules
```
This will post the rules embed in the current channel.

#### Create Role Menu
In `#welcome` or another channel:
```
/role menu
```
Members can now self-assign roles!

#### Test Suggestion
```
/suggest suggestion:"This is a test suggestion"
```
Check `#suggestions` channel for the post.

#### Create Test Event
```
/event create title:"Test Movie Night" datetime:"2025-10-15 20:00" description:"Test event"
```

#### Create Test Giveaway
```
/giveaway create prize:"Test Prize" duration:1
```
Wait 1 minute to see it automatically end.

#### Test Moderation (on a test account)
```
/warn add user:@testuser reason:"Test warning"
/warn list user:@testuser
```

### 8. Optional: Production Deployment

#### Option A: VPS with systemd

1. **Install Node.js on server**
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
```

2. **Upload bot files**
```bash
scp -r discord-bot/ user@your-server:/opt/discord-bot/
```

3. **Create systemd service**
```bash
sudo nano /etc/systemd/system/discord-bot.service
```

Add:
```ini
[Unit]
Description=MonsterMunchers Discord Bot
After=network.target

[Service]
Type=simple
User=YOUR_USER
WorkingDirectory=/opt/discord-bot
ExecStart=/usr/bin/node src/index.js
Restart=always
RestartSec=10

[Install]
WantedBy=multi-user.target
```

4. **Enable and start**
```bash
sudo systemctl enable discord-bot
sudo systemctl start discord-bot
sudo systemctl status discord-bot
```

#### Option B: Docker

1. **Install Docker on server**
```bash
curl -fsSL https://get.docker.com -o get-docker.sh
sudo sh get-docker.sh
```

2. **Upload bot files**
```bash
scp -r discord-bot/ user@your-server:/opt/discord-bot/
```

3. **Build and run**
```bash
cd /opt/discord-bot
docker-compose up -d
```

4. **View logs**
```bash
docker-compose logs -f bot
```

## Troubleshooting

### Bot shows offline
- Check `.env` file has correct token
- Verify bot is running: `npm start`
- Check Discord Developer Portal → Bot → Token is correct

### Commands don't appear
- Run `npm run deploy-commands` again
- Wait 5 minutes for Discord to sync
- Check bot has `applications.commands` scope

### Permission errors
- Verify bot's role is ABOVE managed roles
- Check bot has required permissions
- Use permission integer: `1644971949559`

### Database errors
```bash
rm -rf data/
npm start
```

### "Interaction failed" errors
- Check bot logs for errors
- Verify all required intents are enabled
- Check command handler isn't throwing errors

## Maintenance

### Backup Database
```bash
cp data/bot.db data/bot.db.backup-$(date +%Y%m%d)
```

### Update Bot
```bash
git pull
npm install
npm run deploy-commands
# Restart bot (systemd or docker)
```

### View Logs (systemd)
```bash
sudo journalctl -u discord-bot -f
```

### View Logs (Docker)
```bash
docker-compose logs -f bot
```

## Next Steps

1. **Customize welcome messages** - Edit `src/events/guildMemberAdd.js`
2. **Adjust spam settings** - Edit `.env` thresholds
3. **Add more roles** - Edit role menu in `src/commands/role.js`
4. **Customize rules** - Edit `src/commands/rules.js`
5. **Brand colors** - Edit `src/config.js` colors object

## Support

Need help? Check:
- [README.md](README.md) - Full documentation
- Bot logs for error messages
- Discord.js documentation: https://discord.js.org

---

**Security Reminder:** Never share your `.env` file or bot token!

