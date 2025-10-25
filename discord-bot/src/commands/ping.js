/**
 * @file Ping command
 * @description Health check command that shows bot latency
 */

import { SlashCommandBuilder, EmbedBuilder } from 'discord.js';
import config from '../config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('ping')
    .setDescription('Check bot latency and status'),
    
  async execute(interaction, client) {
    const sent = await interaction.reply({
      content: '🏓 Pinging...',
      fetchReply: true,
      ephemeral: true,
    });
    
    const roundtrip = sent.createdTimestamp - interaction.createdTimestamp;
    const websocket = client.ws.ping;
    
    const embed = new EmbedBuilder()
      .setTitle('🏓 Pong!')
      .setColor(config.colors.success)
      .addFields(
        { name: '⏱️ Roundtrip', value: `${roundtrip}ms`, inline: true },
        { name: '💓 WebSocket', value: `${websocket}ms`, inline: true },
        { name: '🤖 Status', value: 'Online', inline: true }
      )
      .setTimestamp();
    
    await interaction.editReply({
      content: null,
      embeds: [embed],
    });
  },
};




