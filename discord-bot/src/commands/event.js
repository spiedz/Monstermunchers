/**
 * @file Event command
 * @description Manage movie nights and community events (mod+)
 */

import { SlashCommandBuilder, EmbedBuilder, PermissionFlagsBits, GuildScheduledEventPrivacyLevel, GuildScheduledEventEntityType } from 'discord.js';
import config from '../config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('event')
    .setDescription('Manage community events (Mod+)')
    .addSubcommand(subcommand =>
      subcommand
        .setName('create')
        .setDescription('Create a new event')
        .addStringOption(option =>
          option
            .setName('title')
            .setDescription('Event title')
            .setRequired(true)
        )
        .addStringOption(option =>
          option
            .setName('datetime')
            .setDescription('Date and time (YYYY-MM-DD HH:MM UTC)')
            .setRequired(true)
        )
        .addStringOption(option =>
          option
            .setName('description')
            .setDescription('Event description')
            .setRequired(false)
        )
        .addStringOption(option =>
          option
            .setName('poster')
            .setDescription('Poster image URL')
            .setRequired(false)
        )
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('list')
        .setDescription('List upcoming events')
    )
    .addSubcommand(subcommand =>
      subcommand
        .setName('delete')
        .setDescription('Delete an event')
        .addIntegerOption(option =>
          option
            .setName('id')
            .setDescription('Event ID')
            .setRequired(true)
        )
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageEvents),
    
  async execute(interaction, client) {
    const subcommand = interaction.options.getSubcommand();
    
    if (subcommand === 'create') {
      const title = interaction.options.getString('title');
      const datetimeStr = interaction.options.getString('datetime');
      const description = interaction.options.getString('description') || 'Join us for this event!';
      const posterUrl = interaction.options.getString('poster');
      
      // * Parse datetime
      const scheduledTime = new Date(datetimeStr);
      if (isNaN(scheduledTime.getTime())) {
        return interaction.reply({
          content: '❌ Invalid datetime format. Use: YYYY-MM-DD HH:MM (UTC)',
          ephemeral: true,
        });
      }
      
      if (scheduledTime < new Date()) {
        return interaction.reply({
          content: '❌ Event time must be in the future.',
          ephemeral: true,
        });
      }
      
      await interaction.deferReply({ ephemeral: true });
      
      try {
        // * Create Discord scheduled event
        const scheduledEvent = await interaction.guild.scheduledEvents.create({
          name: title,
          description: description,
          scheduledStartTime: scheduledTime,
          privacyLevel: GuildScheduledEventPrivacyLevel.GuildOnly,
          entityType: GuildScheduledEventEntityType.External,
          entityMetadata: { location: 'MonsterMunchers Streaming' },
        });
        
        // * Save to database
        const stmt = client.db.prepare(`
          INSERT INTO events (title, description, scheduled_time, poster_url, created_by, discord_event_id)
          VALUES (?, ?, ?, ?, ?, ?)
        `);
        const result = stmt.run(
          title,
          description,
          scheduledTime.toISOString(),
          posterUrl,
          interaction.user.id,
          scheduledEvent.id
        );
        
        // * Post announcement
        const embed = new EmbedBuilder()
          .setTitle(`🍿 ${title}`)
          .setDescription(description)
          .setColor(config.colors.primary)
          .addFields(
            { name: '📅 When', value: `<t:${Math.floor(scheduledTime.getTime() / 1000)}:F>` },
            { name: '⏰ Countdown', value: `<t:${Math.floor(scheduledTime.getTime() / 1000)}:R>` }
          )
          .setFooter({ text: `Event ID: ${result.lastInsertRowid} | Reminders: 24h & 1h before` })
          .setTimestamp();
        
        if (posterUrl) {
          embed.setImage(posterUrl);
        }
        
        const announcementChannel = config.channels.announcements
          ? await client.channels.fetch(config.channels.announcements)
          : interaction.channel;
        
        if (announcementChannel) {
          await announcementChannel.send({
            content: '🎬 **New Event Scheduled!**',
            embeds: [embed],
          });
        }
        
        await interaction.editReply({
          content: `✅ Event created! ID: ${result.lastInsertRowid}\n🔗 ${scheduledEvent.url}`,
        });
        
      } catch (error) {
        console.error('Error creating event:', error);
        await interaction.editReply({
          content: '❌ Failed to create event. Check bot permissions.',
        });
      }
      
    } else if (subcommand === 'list') {
      const stmt = client.db.prepare(`
        SELECT * FROM events
        WHERE scheduled_time > datetime('now')
        AND status = 'scheduled'
        ORDER BY scheduled_time ASC
        LIMIT 10
      `);
      const events = stmt.all();
      
      if (events.length === 0) {
        return interaction.reply({
          content: '📅 No upcoming events scheduled.',
          ephemeral: true,
        });
      }
      
      const embed = new EmbedBuilder()
        .setTitle('📅 Upcoming Events')
        .setColor(config.colors.info)
        .setTimestamp();
      
      events.forEach(event => {
        const date = new Date(event.scheduled_time);
        embed.addFields({
          name: `${event.title} (ID: ${event.id})`,
          value: `<t:${Math.floor(date.getTime() / 1000)}:F> (<t:${Math.floor(date.getTime() / 1000)}:R>)`,
        });
      });
      
      await interaction.reply({ embeds: [embed], ephemeral: true });
      
    } else if (subcommand === 'delete') {
      const eventId = interaction.options.getInteger('id');
      
      // * Get event from database
      const stmt = client.db.prepare('SELECT * FROM events WHERE id = ?');
      const event = stmt.get(eventId);
      
      if (!event) {
        return interaction.reply({
          content: `❌ Event ID ${eventId} not found.`,
          ephemeral: true,
        });
      }
      
      // * Delete Discord scheduled event
      if (event.discord_event_id) {
        try {
          const scheduledEvent = await interaction.guild.scheduledEvents.fetch(event.discord_event_id);
          await scheduledEvent.delete();
        } catch (error) {
          console.error('Error deleting Discord event:', error);
        }
      }
      
      // * Update database
      const deleteStmt = client.db.prepare('UPDATE events SET status = ? WHERE id = ?');
      deleteStmt.run('cancelled', eventId);
      
      await interaction.reply({
        content: `✅ Event "${event.title}" has been cancelled.`,
        ephemeral: true,
      });
    }
  },
};




