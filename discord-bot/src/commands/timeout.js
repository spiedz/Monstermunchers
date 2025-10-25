/**
 * @file Timeout command
 * @description Timeout a member (mod+)
 */

import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { logModAction } from '../utils/mod-logger.js';

export default {
  data: new SlashCommandBuilder()
    .setName('timeout')
    .setDescription('Timeout a member (Mod+)')
    .addUserOption(option =>
      option
        .setName('user')
        .setDescription('The user to timeout')
        .setRequired(true)
    )
    .addIntegerOption(option =>
      option
        .setName('duration')
        .setDescription('Duration in minutes')
        .setRequired(true)
        .setMinValue(1)
        .setMaxValue(40320) // 28 days max
    )
    .addStringOption(option =>
      option
        .setName('reason')
        .setDescription('Reason for timeout')
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
    
  async execute(interaction, client) {
    const target = interaction.options.getUser('user');
    const member = await interaction.guild.members.fetch(target.id);
    const duration = interaction.options.getInteger('duration');
    const reason = interaction.options.getString('reason') || 'No reason provided';
    
    // * Check permissions
    if (member.roles.highest.position >= interaction.member.roles.highest.position) {
      return interaction.reply({
        content: '❌ You cannot timeout this user (equal or higher role).',
        ephemeral: true,
      });
    }
    
    if (!member.moderatable) {
      return interaction.reply({
        content: '❌ I cannot timeout this user (check role hierarchy).',
        ephemeral: true,
      });
    }
    
    try {
      // * Apply timeout
      await member.timeout(duration * 60 * 1000, reason);
      
      // * Log action
      await logModAction(client, {
        action: 'timeout',
        moderator: interaction.user,
        target: target,
        reason: reason,
        duration: duration * 60 * 1000,
      });
      
      // * Save to database
      const stmt = client.db.prepare(`
        INSERT INTO mod_logs (action, moderator_id, target_id, reason, duration)
        VALUES (?, ?, ?, ?, ?)
      `);
      stmt.run('timeout', interaction.user.id, target.id, reason, duration * 60 * 1000);
      
      // * Try to DM user
      try {
        await target.send(`⏰ You have been timed out in **${interaction.guild.name}** for ${duration} minutes.\n**Reason:** ${reason}`);
      } catch (error) {
        // * User has DMs disabled
        console.log(`Could not DM ${target.tag}`);
      }
      
      await interaction.reply({
        content: `✅ ${target.tag} has been timed out for ${duration} minutes.\n**Reason:** ${reason}`,
      });
      
    } catch (error) {
      console.error('Error timing out user:', error);
      await interaction.reply({
        content: '❌ Failed to timeout user.',
        ephemeral: true,
      });
    }
  },
};




