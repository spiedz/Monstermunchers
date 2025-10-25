/**
 * @file Welcome button handler
 * @description Handles welcome message button interactions
 */

import { EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, StringSelectMenuOptionBuilder } from 'discord.js';
import config from '../config.js';

export async function handleWelcomeButton(interaction, client) {
  if (interaction.customId === 'welcome_roles') {
    // * Show role select menu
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
    
    await interaction.reply({
      content: '🎭 **Select your roles:**',
      components: [row],
      ephemeral: true,
    });
    
  } else if (interaction.customId === 'welcome_rules') {
    // * Show rules in ephemeral message
    const embed = new EmbedBuilder()
      .setTitle(`📜 ${config.server.name} Rules`)
      .setColor(config.colors.primary)
      .setDescription('Please follow these rules:')
      .addFields(
        { name: '1️⃣ Be Respectful', value: 'No harassment, hate speech, or doxxing.' },
        { name: '2️⃣ Keep Content Appropriate', value: 'Use the right channels. No NSFW.' },
        { name: '3️⃣ No Spam or Scams', value: 'No excessive messages or scam links.' },
        { name: '4️⃣ Self-Promotion', value: 'Only in designated channels.' },
        { name: '5️⃣ Staff Decisions', value: 'Staff decisions are final.' }
      );
    
    if (config.channels.rules) {
      embed.setDescription(`Please read <#${config.channels.rules}> for full rules.`);
    }
    
    await interaction.reply({
      embeds: [embed],
      ephemeral: true,
    });
  }
}




