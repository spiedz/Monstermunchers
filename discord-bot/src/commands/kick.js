/**
 * @file Kick command
 * @description Kick a member (mod+)
 */

import { SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { logModAction } from '../utils/mod-logger.js';

export default {
  data: new SlashCommandBuilder()
    .setName('kick')
    .setDescription('Kick a member (Mod+)')
    .addUserOption(option =>
      option
        .setName('user')
        .setDescription('The user to kick')
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName('reason')
        .setDescription('Reason for kick')
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),
    
  async execute(interaction, client) {
    const target = interaction.options.getUser('user');
    const member = await interaction.guild.members.fetch(target.id);
    const reason = interaction.options.getString('reason') || 'No reason provided';
    
    // * Check permissions
    if (member.roles.highest.position >= interaction.member.roles.highest.position) {
      return interaction.reply({
        content: '❌ You cannot kick this user (equal or higher role).',
        ephemeral: true,
      });
    }
    
    if (!member.kickable) {
      return interaction.reply({
        content: '❌ I cannot kick this user (check role hierarchy).',
        ephemeral: true,
      });
    }
    
    try {
      // * Try to DM user before kicking
      try {
        await target.send(`👢 You have been kicked from **${interaction.guild.name}**.\n**Reason:** ${reason}`);
      } catch (error) {
        console.log(`Could not DM ${target.tag}`);
      }
      
      // * Kick member
      await member.kick(reason);
      
      // * Log action
      await logModAction(client, {
        action: 'kick',
        moderator: interaction.user,
        target: target,
        reason: reason,
      });
      
      // * Save to database
      const stmt = client.db.prepare(`
        INSERT INTO mod_logs (action, moderator_id, target_id, reason)
        VALUES (?, ?, ?, ?)
      `);
      stmt.run('kick', interaction.user.id, target.id, reason);
      
      await interaction.reply({
        content: `✅ ${target.tag} has been kicked.\n**Reason:** ${reason}`,
      });
      
    } catch (error) {
      console.error('Error kicking user:', error);
      await interaction.reply({
        content: '❌ Failed to kick user.',
        ephemeral: true,
      });
    }
  },
};




