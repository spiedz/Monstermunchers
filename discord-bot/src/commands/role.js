/**
 * @file Role command
 * @description Manage self-assign role menus (mod+)
 */

import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder, PermissionFlagsBits } from 'discord.js';
import config from '../config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('role')
    .setDescription('Manage role assignments (Mod+)')
    .addSubcommand(subcommand =>
      subcommand
        .setName('menu')
        .setDescription('Post self-assign role menu')
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageRoles),
    
  async execute(interaction, client) {
    const subcommand = interaction.options.getSubcommand();
    
    if (subcommand === 'menu') {
      // * Create embed
      const embed = new EmbedBuilder()
        .setTitle('🎭 Get Your Roles!')
        .setDescription('Select roles below to customize your server experience!\n\n' +
          '🎬 **@Movies** - Get notified about movie nights\n' +
          '🎮 **@Gaming** - Gaming discussions and events\n' +
          '🎉 **@Events** - General event notifications')
        .setColor(config.colors.primary)
        .setFooter({ text: 'You can select multiple roles' })
        .setTimestamp();
      
      // * Create select menu
      const select = new StringSelectMenuBuilder()
        .setCustomId('role_select')
        .setPlaceholder('Choose your roles...')
        .setMinValues(0)
        .setMaxValues(3)
        .addOptions(
          new StringSelectMenuOptionBuilder()
            .setLabel('Movies')
            .setDescription('Movie nights and film discussions')
            .setValue('role_movies')
            .setEmoji('🎬'),
          new StringSelectMenuOptionBuilder()
            .setLabel('Gaming')
            .setDescription('Gaming events and discussions')
            .setValue('role_gaming')
            .setEmoji('🎮'),
          new StringSelectMenuOptionBuilder()
            .setLabel('Events')
            .setDescription('Community events and announcements')
            .setValue('role_events')
            .setEmoji('🎉')
        );
      
      const row = new ActionRowBuilder().addComponents(select);
      
      await interaction.channel.send({
        embeds: [embed],
        components: [row],
      });
      
      await interaction.reply({
        content: '✅ Role menu posted!',
        ephemeral: true,
      });
    }
  },
};




