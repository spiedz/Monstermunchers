/**
 * @file Giveaway command
 * @description Create and manage giveaways (mod+)
 */

import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } from 'discord.js';
import config from '../config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('giveaway')
    .setDescription('Manage giveaways (Mod+)')
    .addSubcommand(subcommand =>
      subcommand
        .setName('create')
        .setDescription('Create a new giveaway')
        .addStringOption(option =>
          option
            .setName('prize')
            .setDescription('Giveaway prize')
            .setRequired(true)
        )
        .addIntegerOption(option =>
          option
            .setName('duration')
            .setDescription('Duration in minutes')
            .setRequired(true)
            .setMinValue(1)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('reroll')
        .setDescription('Reroll a giveaway winner')
        .addStringOption(option =>
          option
            .setName('message_id')
            .setDescription('Giveaway message ID')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('end')
        .setDescription('End a giveaway early')
        .addStringOption(option =>
          option
            .setName('message_id')
            .setDescription('Giveaway message ID')
            .setRequired(true)
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
    
  async execute(interaction, client) {
    const subcommand = interaction.options.getSubcommand();
    
    if (subcommand === 'create') {
      const prize = interaction.options.getString('prize');
      const durationMinutes = interaction.options.getInteger('duration');
      
      const endsAt = new Date(Date.now() + durationMinutes * 60 * 1000);
      const endsAtTimestamp = Math.floor(endsAt.getTime() / 1000);
      
      // * Create giveaway embed
      const embed = new EmbedBuilder()
        .setTitle('🎁 Giveaway!')
        .setDescription(`**Prize:** ${prize}\n\n**Ends:** <t:${endsAtTimestamp}:F> (<t:${endsAtTimestamp}:R>)\n\nClick **Enter** below to participate!`)
        .setColor(config.colors.success)
        .addFields(
          { name: '📊 Entries', value: '0', inline: true },
          { name: '⏰ Status', value: 'Active', inline: true }
        )
        .setFooter({ text: 'Good luck!' })
        .setTimestamp();
      
      // * Create enter button
      const row = new ActionRowBuilder()
        .addComponents(
          new ButtonBuilder()
            .setCustomId('giveaway_enter')
            .setLabel('🎉 Enter')
            .setStyle(ButtonStyle.Primary)
        );
      
      const message = await interaction.channel.send({
        content: '🎊 **NEW GIVEAWAY!** 🎊',
        embeds: [embed],
        components: [row],
      });
      
      // * Save to database
      const stmt = client.db.prepare(`
        INSERT INTO giveaways (message_id, channel_id, prize, ends_at, created_by)
        VALUES (?, ?, ?, ?, ?)
      `);
      stmt.run(
        message.id,
        interaction.channel.id,
        prize,
        endsAt.toISOString(),
        interaction.user.id
      );
      
      await interaction.reply({
        content: `✅ Giveaway created! It will end <t:${endsAtTimestamp}:R>`,
        ephemeral: true,
      });
      
    } else if (subcommand === 'reroll') {
      const messageId = interaction.options.getString('message_id');
      
      // * Get giveaway from database
      const stmt = client.db.prepare('SELECT * FROM giveaways WHERE message_id = ?');
      const giveaway = stmt.get(messageId);
      
      if (!giveaway) {
        return interaction.reply({
          content: '❌ Giveaway not found.',
          ephemeral: true,
        });
      }
      
      if (giveaway.status !== 'ended') {
        return interaction.reply({
          content: '❌ This giveaway has not ended yet.',
          ephemeral: true,
        });
      }
      
      // * Get entries
      const entriesStmt = client.db.prepare('SELECT user_id FROM giveaway_entries WHERE giveaway_id = ?');
      const entries = entriesStmt.all(giveaway.id);
      
      if (entries.length === 0) {
        return interaction.reply({
          content: '❌ No entries for this giveaway.',
          ephemeral: true,
        });
      }
      
      // * Pick random winner
      const winner = entries[Math.floor(Math.random() * entries.length)];
      
      // * Update database
      const updateStmt = client.db.prepare('UPDATE giveaways SET winner_id = ? WHERE id = ?');
      updateStmt.run(winner.user_id, giveaway.id);
      
      await interaction.reply({
        content: `🎉 **Giveaway Rerolled!**\nNew winner: <@${winner.user_id}>\nPrize: **${giveaway.prize}**`,
      });
      
    } else if (subcommand === 'end') {
      const messageId = interaction.options.getString('message_id');
      
      // * Get giveaway from database
      const stmt = client.db.prepare('SELECT * FROM giveaways WHERE message_id = ?');
      const giveaway = stmt.get(messageId);
      
      if (!giveaway) {
        return interaction.reply({
          content: '❌ Giveaway not found.',
          ephemeral: true,
        });
      }
      
      if (giveaway.status === 'ended') {
        return interaction.reply({
          content: '❌ This giveaway has already ended.',
          ephemeral: true,
        });
      }
      
      // * End giveaway manually
      const { endGiveaway } = await import('../utils/giveaway-utils.js');
      await endGiveaway(client, giveaway);
      
      await interaction.reply({
        content: '✅ Giveaway ended early!',
        ephemeral: true,
      });
    }
  },
};




