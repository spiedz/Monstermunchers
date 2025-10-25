/**
 * @file Config command
 * @description Set bot configuration values (admin only)
 */

import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import config from '../config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('config')
    .setDescription('Configure bot settings (Admin only)')
    .addSubcommand(subcommand =>
      subcommand
        .setName('set')
        .setDescription('Set a configuration value')
        .addStringOption(option =>
          option
            .setName('key')
            .setDescription('Configuration key')
            .setRequired(true)
            .addChoices(
              { name: 'Channel: Welcome', value: 'channel_welcome' },
              { name: 'Channel: Rules', value: 'channel_rules' },
              { name: 'Channel: Announcements', value: 'channel_announcements' },
              { name: 'Channel: General', value: 'channel_general' },
              { name: 'Channel: Mod Log', value: 'channel_mod_log' },
              { name: 'Channel: Bot Log', value: 'channel_bot_log' },
              { name: 'Channel: Suggestions', value: 'channel_suggestions' },
              { name: 'Role: Admin', value: 'role_admin' },
              { name: 'Role: Mod', value: 'role_mod' },
              { name: 'Role: Movies', value: 'role_movies' },
              { name: 'Role: Gaming', value: 'role_gaming' },
              { name: 'Role: Events', value: 'role_events' }
            )
        )
        .addStringOption(option =>
          option
            .setName('value')
            .setDescription('Configuration value (channel/role ID)')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('get')
        .setDescription('Get a configuration value')
        .addStringOption(option =>
          option
            .setName('key')
            .setDescription('Configuration key')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('list')
        .setDescription('List all configuration values')
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    
  async execute(interaction, client) {
    const subcommand = interaction.options.getSubcommand();
    
    if (subcommand === 'set') {
      const key = interaction.options.getString('key');
      const value = interaction.options.getString('value');
      
      // * Save to database
      const stmt = client.db.prepare('INSERT OR REPLACE INTO config (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)');
      stmt.run(key, value);
      
      // * Update runtime config
      const [category, name] = key.split('_');
      if (config[`${category}s`]) {
        config[`${category}s`][name] = value;
      }
      
      await interaction.reply({
        content: `✅ Configuration updated:\n**${key}** = \`${value}\``,
        ephemeral: true,
      });
      
    } else if (subcommand === 'get') {
      const key = interaction.options.getString('key');
      const stmt = client.db.prepare('SELECT value FROM config WHERE key = ?');
      const result = stmt.get(key);
      
      if (result) {
        await interaction.reply({
          content: `**${key}** = \`${result.value}\``,
          ephemeral: true,
        });
      } else {
        await interaction.reply({
          content: `❌ Configuration key \`${key}\` not found.`,
          ephemeral: true,
        });
      }
      
    } else if (subcommand === 'list') {
      const stmt = client.db.prepare('SELECT key, value FROM config ORDER BY key');
      const results = stmt.all();
      
      if (results.length === 0) {
        await interaction.reply({
          content: '📋 No configuration values set.',
          ephemeral: true,
        });
      } else {
        const list = results.map(r => `**${r.key}** = \`${r.value}\``).join('\n');
        await interaction.reply({
          content: `📋 **Configuration:**\n\n${list}`,
          ephemeral: true,
        });
      }
    }
  },
};




