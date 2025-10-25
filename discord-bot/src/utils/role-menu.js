/**
 * @file Role menu utility
 * @description Helper to create role selection menu
 */

import { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } from 'discord.js';
import config from '../config.js';

/**
 * Create and post role selection menu
 * @param {Channel} channel - Channel to post menu in
 */
export async function createRoleMenu(channel) {
  const embed = new EmbedBuilder()
    .setTitle('🎭 Get Your Roles!')
    .setDescription(
      'Welcome to MonsterMunchers! Select roles below to customize your experience:\n\n' +
      '🎬 **@Movies** - Get notified about movie nights and film discussions\n' +
      '🎮 **@Gaming** - Gaming discussions, events, and voice chats\n' +
      '🎉 **@Events** - General event notifications and community activities\n\n' +
      'You can select multiple roles!'
    )
    .setColor(config.colors.primary)
    .setFooter({ text: 'Choose wisely! You can always change them later.' })
    .setTimestamp();
  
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
  
  await channel.send({
    embeds: [embed],
    components: [row],
  });
}




