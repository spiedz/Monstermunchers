/**
 * @file Announce command
 * @description Post announcements to announcement channel (admin only)
 */

import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import config from '../config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('announce')
    .setDescription('Post an announcement (Admin only)')
    .addStringOption(option =>
      option
        .setName('message')
        .setDescription('The announcement message')
        .setRequired(true)
    )
    .addStringOption(option =>
      option
        .setName('title')
        .setDescription('Announcement title (optional)')
        .setRequired(false)
    )
    .addStringOption(option =>
      option
        .setName('image')
        .setDescription('Image URL (optional)')
        .setRequired(false)
    )
    .addBooleanOption(option =>
      option
        .setName('ping')
        .setDescription('Mention @everyone (optional)')
        .setRequired(false)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    
  async execute(interaction, client) {
    const message = interaction.options.getString('message');
    const title = interaction.options.getString('title') || '📢 Announcement';
    const imageUrl = interaction.options.getString('image');
    const pingEveryone = interaction.options.getBoolean('ping') || false;
    
    const embed = new EmbedBuilder()
      .setTitle(title)
      .setDescription(message)
      .setColor(config.colors.primary)
      .setFooter({ text: `Posted by ${interaction.user.tag}` })
      .setTimestamp();
    
    if (imageUrl) {
      embed.setImage(imageUrl);
    }
    
    const announcementChannel = config.channels.announcements
      ? await client.channels.fetch(config.channels.announcements)
      : interaction.channel;
    
    if (!announcementChannel) {
      return interaction.reply({
        content: '❌ Announcement channel not configured. Use `/config set channel_announcements <channel_id>`',
        ephemeral: true,
      });
    }
    
    const content = pingEveryone ? '@everyone' : null;
    
    await announcementChannel.send({
      content,
      embeds: [embed],
    });
    
    await interaction.reply({
      content: `✅ Announcement posted to <#${announcementChannel.id}>!`,
      ephemeral: true,
    });
  },
};




