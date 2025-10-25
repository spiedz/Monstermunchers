/**
 * @file Warn command
 * @description Warn a member (mod+)
 */

import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { logModAction } from '../utils/mod-logger.js';
import config from '../config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('warn')
    .setDescription('Warn a member (Mod+)')
    .addSubcommand(subcommand =>
      subcommand
        .setName('add')
        .setDescription('Add a warning to a member')
        .addUserOption(option =>
          option
            .setName('user')
            .setDescription('The user to warn')
            .setRequired(true)
        )
        .addStringOption(option =>
          option
            .setName('reason')
            .setDescription('Reason for warning')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('list')
        .setDescription('List warnings for a member')
        .addUserOption(option =>
          option
            .setName('user')
            .setDescription('The user to check')
            .setRequired(true)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('clear')
        .setDescription('Clear all warnings for a member')
        .addUserOption(option =>
          option
            .setName('user')
            .setDescription('The user to clear warnings for')
            .setRequired(true)
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    
  async execute(interaction, client) {
    const subcommand = interaction.options.getSubcommand();
    
    if (subcommand === 'add') {
      const target = interaction.options.getUser('user');
      const reason = interaction.options.getString('reason');
      
      // * Add warning to database
      const stmt = client.db.prepare(`
        INSERT INTO warnings (user_id, moderator_id, reason)
        VALUES (?, ?, ?)
      `);
      stmt.run(target.id, interaction.user.id, reason);
      
      // * Get warning count
      const countStmt = client.db.prepare('SELECT COUNT(*) as count FROM warnings WHERE user_id = ?');
      const { count } = countStmt.get(target.id);
      
      // * Log action
      await logModAction(client, {
        action: 'warn',
        moderator: interaction.user,
        target: target,
        reason: reason,
      });
      
      // * Try to DM user
      try {
        await target.send(`⚠️ You have received a warning in **${interaction.guild.name}**.\n**Reason:** ${reason}\n**Total Warnings:** ${count}/3`);
      } catch (error) {
        console.log(`Could not DM ${target.tag}`);
      }
      
      let additionalMessage = '';
      if (count >= 3) {
        additionalMessage = '\n⚠️ **This user has 3+ warnings. Consider further action.**';
      }
      
      await interaction.reply({
        content: `✅ ${target.tag} has been warned.\n**Reason:** ${reason}\n**Total Warnings:** ${count}/3${additionalMessage}`,
      });
      
    } else if (subcommand === 'list') {
      const target = interaction.options.getUser('user');
      
      // * Get warnings from database
      const stmt = client.db.prepare(`
        SELECT * FROM warnings
        WHERE user_id = ?
        ORDER BY created_at DESC
        LIMIT 10
      `);
      const warnings = stmt.all(target.id);
      
      if (warnings.length === 0) {
        return interaction.reply({
          content: `✅ ${target.tag} has no warnings.`,
          ephemeral: true,
        });
      }
      
      const embed = new EmbedBuilder()
        .setTitle(`⚠️ Warnings for ${target.tag}`)
        .setThumbnail(target.displayAvatarURL())
        .setColor(config.colors.warning)
        .setDescription(`Total: ${warnings.length}`)
        .setTimestamp();
      
      warnings.forEach((warning, index) => {
        const date = new Date(warning.created_at);
        embed.addFields({
          name: `Warning #${warnings.length - index}`,
          value: `**Reason:** ${warning.reason}\n**Date:** <t:${Math.floor(date.getTime() / 1000)}:R>\n**Moderator:** <@${warning.moderator_id}>`,
        });
      });
      
      await interaction.reply({ embeds: [embed], ephemeral: true });
      
    } else if (subcommand === 'clear') {
      const target = interaction.options.getUser('user');
      
      // * Clear warnings
      const stmt = client.db.prepare('DELETE FROM warnings WHERE user_id = ?');
      const result = stmt.run(target.id);
      
      if (result.changes === 0) {
        return interaction.reply({
          content: `✅ ${target.tag} has no warnings to clear.`,
          ephemeral: true,
        });
      }
      
      await interaction.reply({
        content: `✅ Cleared ${result.changes} warning(s) for ${target.tag}.`,
      });
    }
  },
};




