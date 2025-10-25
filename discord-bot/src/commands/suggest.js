/**
 * @file Suggest command
 * @description Create a suggestion with voting
 */

import { SlashCommandBuilder, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import config from '../config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('suggest')
    .setDescription('Submit a suggestion for the server')
    .addStringOption(option =>
      option
        .setName('suggestion')
        .setDescription('Your suggestion')
        .setRequired(true)
        .setMaxLength(1000)
    ),
    
  async execute(interaction, client) {
    const suggestion = interaction.options.getString('suggestion');
    const suggestionsChannel = config.channels.suggestions
      ? await client.channels.fetch(config.channels.suggestions)
      : interaction.channel;
    
    if (!suggestionsChannel) {
      return interaction.reply({
        content: '❌ Suggestions channel not configured.',
        ephemeral: true,
      });
    }
    
    // * Create suggestion embed
    const embed = new EmbedBuilder()
      .setAuthor({
        name: interaction.user.tag,
        iconURL: interaction.user.displayAvatarURL(),
      })
      .setTitle('💡 New Suggestion')
      .setDescription(suggestion)
      .setColor(config.colors.info)
      .addFields(
        { name: '👍 Upvotes', value: '0', inline: true },
        { name: '👎 Downvotes', value: '0', inline: true },
        { name: '📊 Score', value: '0', inline: true }
      )
      .setFooter({ text: 'Vote using the buttons below!' })
      .setTimestamp();
    
    // * Create vote buttons
    const row = new ActionRowBuilder()
      .addComponents(
        new ButtonBuilder()
          .setCustomId('suggest_upvote')
          .setLabel('👍 Upvote')
          .setStyle(ButtonStyle.Success),
        new ButtonBuilder()
          .setCustomId('suggest_downvote')
          .setLabel('👎 Downvote')
          .setStyle(ButtonStyle.Danger)
      );
    
    const message = await suggestionsChannel.send({
      embeds: [embed],
      components: [row],
    });
    
    // * Create thread for discussion
    const thread = await message.startThread({
      name: `Suggestion: ${suggestion.substring(0, 50)}...`,
      autoArchiveDuration: 1440, // 24 hours
    });
    
    // * Save to database
    const stmt = client.db.prepare(`
      INSERT INTO suggestions (message_id, thread_id, user_id, content)
      VALUES (?, ?, ?, ?)
    `);
    stmt.run(message.id, thread.id, interaction.user.id, suggestion);
    
    await interaction.reply({
      content: `✅ Your suggestion has been posted in <#${suggestionsChannel.id}>!\nDiscuss it in the thread: <#${thread.id}>`,
      ephemeral: true,
    });
  },
};




