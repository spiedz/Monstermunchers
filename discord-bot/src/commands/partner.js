/**
 * @file Partner command
 * @description Manage partner promotions (mod+)
 */

import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import config from '../config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('partner')
    .setDescription('Manage partnerships (Mod+)')
    .addSubcommand(subcommand =>
      subcommand
        .setName('info')
        .setDescription('Show partnership information')
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('post')
        .setDescription('Post a partner promotion')
        .addStringOption(option =>
          option
            .setName('name')
            .setDescription('Partner name')
            .setRequired(true)
        )
        .addStringOption(option =>
          option
            .setName('description')
            .setDescription('Partner description')
            .setRequired(true)
        )
        .addStringOption(option =>
          option
            .setName('link')
            .setDescription('Partner link/invite')
            .setRequired(false)
        )
        .addStringOption(option =>
          option
            .setName('image')
            .setDescription('Partner image URL')
            .setRequired(false)
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
    
  async execute(interaction, client) {
    const subcommand = interaction.options.getSubcommand();
    
    if (subcommand === 'info') {
      // * Show partnership requirements
      const embed = new EmbedBuilder()
        .setTitle('🤝 Partnership Information')
        .setDescription(
          `Interested in partnering with ${config.server.name}? Here's what you need to know:`
        )
        .setColor(config.colors.primary)
        .addFields(
          {
            name: '📋 Requirements',
            value: 
              '• Active community (50+ members)\n' +
              '• Similar niche or complementary content\n' +
              '• No NSFW or offensive content\n' +
              '• Active moderation',
          },
          {
            name: '🎁 What We Offer',
            value:
              '• Dedicated partner channel mention\n' +
              '• Cross-promotion opportunities\n' +
              '• Collaborative events\n' +
              '• Friendly community',
          },
          {
            name: '📧 How to Apply',
            value: 'DM a moderator or admin with:\n' +
              '1. Your server invite\n' +
              '2. Server description\n' +
              '3. Member count\n' +
              '4. Why you want to partner',
          }
        )
        .setFooter({ text: 'Partnerships help us grow together!' })
        .setTimestamp();
      
      await interaction.reply({ embeds: [embed] });
      
    } else if (subcommand === 'post') {
      // * Post partner promotion
      const name = interaction.options.getString('name');
      const description = interaction.options.getString('description');
      const link = interaction.options.getString('link');
      const imageUrl = interaction.options.getString('image');
      
      const embed = new EmbedBuilder()
        .setTitle(`🤝 Partner: ${name}`)
        .setDescription(description)
        .setColor(config.colors.success)
        .setFooter({ text: 'Check out our partner!' })
        .setTimestamp();
      
      if (link) {
        embed.addFields({ name: '🔗 Join/Visit', value: link });
      }
      
      if (imageUrl) {
        embed.setThumbnail(imageUrl);
      }
      
      const partnerChannel = config.channels.partnerships
        ? await client.channels.fetch(config.channels.partnerships).catch(() => null)
        : interaction.channel;
      
      if (partnerChannel) {
        await partnerChannel.send({ embeds: [embed] });
        
        await interaction.reply({
          content: `✅ Partner promotion posted in <#${partnerChannel.id}>!`,
          ephemeral: true,
        });
      } else {
        await interaction.reply({
          content: '❌ Partnerships channel not configured.',
          ephemeral: true,
        });
      }
    }
  },
};




