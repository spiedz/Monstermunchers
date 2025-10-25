/**
 * @file Rules command
 * @description Post server rules embed (admin only)
 */

import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import config from '../config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('rules')
    .setDescription('Post server rules (Admin only)')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    
  async execute(interaction, client) {
    const embed = new EmbedBuilder()
      .setTitle(`📜 ${config.server.name} Rules`)
      .setColor(config.colors.primary)
      .setDescription('By chatting here, you agree to follow these rules:')
      .addFields(
        {
          name: '1️⃣ Be Respectful',
          value: 'No harassment, hate speech, or doxxing. Treat everyone with kindness.',
        },
        {
          name: '2️⃣ Keep Content Appropriate',
          value: 'Use the right channels for content. No NSFW material.',
        },
        {
          name: '3️⃣ No Spam or Scams',
          value: 'No excessive messages, mass pings, or scam links.',
        },
        {
          name: '4️⃣ Self-Promotion Guidelines',
          value: 'Self-promotion allowed only in <#' + (config.channels.selfPromo || 'self-promo') + '>. Follow pinned rules.',
        },
        {
          name: '5️⃣ Staff Decisions',
          value: 'Staff decisions are final. Appeal via DM to moderators.',
        },
        {
          name: '⚖️ Consequences',
          value: 'Violations result in: **Warn** → **Timeout** → **Kick/Ban**\nAll actions are logged.',
        }
      )
      .setFooter({ text: 'Thank you for being part of our community!' })
      .setTimestamp();
    
    await interaction.reply({
      content: '✅ Rules posted!',
      ephemeral: true,
    });
    
    await interaction.channel.send({ embeds: [embed] });
  },
};




