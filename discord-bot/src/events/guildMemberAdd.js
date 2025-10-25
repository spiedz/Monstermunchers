/**
 * @file Guild Member Add event
 * @description Handles new member join
 */

import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import config from '../config.js';

export default {
  name: 'guildMemberAdd',
  once: false,
  
  async execute(member, client) {
    console.log(`✨ New member joined: ${member.user.tag}`);
    
    // * Send welcome DM
    if (config.features.welcomeDm) {
      try {
        const dmEmbed = new EmbedBuilder()
          .setTitle(`Welcome to ${config.server.name}! 🎉`)
          .setDescription(
            `Hey ${member.user.username}! We're excited to have you here.\n\n` +
            `🎬 We're a community for streaming enthusiasts!\n` +
            `🍿 Join us for weekly movie nights\n` +
            `💬 Chat, share, and have fun!\n\n` +
            `Get started by checking out our channels!`
          )
          .setColor(config.colors.success)
          .setThumbnail(member.guild.iconURL())
          .addFields(
            { name: '📜 Rules', value: 'Read the rules in our server', inline: true },
            { name: '🎭 Roles', value: 'Get your roles to customize your experience', inline: true }
          )
          .setFooter({ text: 'Have fun and be respectful!' })
          .setTimestamp();
        
        if (config.server.streamingUrl) {
          dmEmbed.addFields({
            name: '🎬 Our Platform',
            value: `[Visit ${config.server.name}](${config.server.streamingUrl})`,
          });
        }
        
        await member.send({ embeds: [dmEmbed] });
      } catch (error) {
        console.log(`Could not DM ${member.user.tag} (DMs disabled)`);
      }
    }
    
    // * Post to welcome channel
    const welcomeChannel = config.channels.welcome
      ? await client.channels.fetch(config.channels.welcome).catch(() => null)
      : null;
    
    if (welcomeChannel) {
      const embed = new EmbedBuilder()
        .setTitle('Welcome to the Community! 🎉')
        .setDescription(
          `${member} just joined!\n\n` +
          `👤 **Member Count:** ${member.guild.memberCount}\n\n` +
          `Get started:\n` +
          `1️⃣ Read <#${config.channels.rules || 'rules'}>\n` +
          `2️⃣ Get your roles below\n` +
          `3️⃣ Say hi in <#${config.channels.general || 'general'}>`
        )
        .setColor(config.colors.success)
        .setThumbnail(member.user.displayAvatarURL())
        .setFooter({ text: `User ID: ${member.user.id}` })
        .setTimestamp();
      
      const row = new ActionRowBuilder()
        .addComponents(
          new ButtonBuilder()
            .setCustomId('welcome_roles')
            .setLabel('🎭 Get Roles')
            .setStyle(ButtonStyle.Primary),
          new ButtonBuilder()
            .setCustomId('welcome_rules')
            .setLabel('📜 Read Rules')
            .setStyle(ButtonStyle.Secondary)
        );
      
      await welcomeChannel.send({
        content: `${member}`,
        embeds: [embed],
        components: [row],
      });
    }
    
    // * Assign default role if configured
    if (config.roles.member) {
      try {
        const memberRole = await member.guild.roles.fetch(config.roles.member);
        if (memberRole) {
          await member.roles.add(memberRole);
        }
      } catch (error) {
        console.error('Error assigning member role:', error);
      }
    }
  },
};




