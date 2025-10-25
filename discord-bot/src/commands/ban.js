/**
 * @file Ban command
 * @description Ban a member (mod+)
 */

import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { logModAction } from '../utils/mod-logger.js';

export default {
  data: new SlashCommandBuilder()
    .setName('ban')
    .setDescription('Ban a member (Mod+)')
    .addUserOption(option =>
      option
        .setName('user')
        .setDescription('The user to ban')
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName('reason')
        .setDescription('Reason for ban')
        .setRequired(false)
    )
    .addIntegerOption(option =>
      option
        .setName('delete_days')
        .setDescription('Delete messages from last X days (0-7)')
        .setRequired(false)
        .setMinValue(0)
        .setMaxValue(7)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
    
  async execute(interaction, client) {
    const target = interaction.options.getUser('user');
    const reason = interaction.options.getString('reason') || 'No reason provided';
    const deleteDays = interaction.options.getInteger('delete_days') || 0;
    
    try {
      const member = await interaction.guild.members.fetch(target.id);
      
      // * Check permissions
      if (member.roles.highest.position >= interaction.member.roles.highest.position) {
        return interaction.reply({
          content: '❌ You cannot ban this user (equal or higher role).',
          ephemeral: true,
        });
      }
      
      if (!member.bannable) {
        return interaction.reply({
          content: '❌ I cannot ban this user (check role hierarchy).',
          ephemeral: true,
        });
      }
      
      // * Try to DM user before banning
      try {
        await target.send(`🔨 You have been banned from **${interaction.guild.name}**.\n**Reason:** ${reason}`);
      } catch (error) {
        console.log(`Could not DM ${target.tag}`);
      }
    } catch (error) {
      // * User might not be in server (ban by ID)
      console.log('User not in server, proceeding with ban');
    }
    
    try {
      // * Ban member
      await interaction.guild.members.ban(target.id, {
        reason: reason,
        deleteMessageDays: deleteDays,
      });
      
      // * Log action
      await logModAction(client, {
        action: 'ban',
        moderator: interaction.user,
        target: target,
        reason: reason,
      });
      
      // * Save to database
      const stmt = client.db.prepare(`
        INSERT INTO mod_logs (action, moderator_id, target_id, reason)
        VALUES (?, ?, ?, ?)
      `);
      stmt.run('ban', interaction.user.id, target.id, reason);
      
      await interaction.reply({
        content: `✅ ${target.tag} has been banned.\n**Reason:** ${reason}`,
      });
      
    } catch (error) {
      console.error('Error banning user:', error);
      await interaction.reply({
        content: '❌ Failed to ban user.',
        ephemeral: true,
      });
    }
  },
};




