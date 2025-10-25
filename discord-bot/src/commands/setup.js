/**
 * @file Setup command
 * @description Automatically configure entire server structure (admin only)
 */

import { SlashCommandBuilder, PermissionFlagsBits, ChannelType, EmbedBuilder } from 'discord.js';
import config from '../config.js';

export default {
  data: new SlashCommandBuilder()
    .setName('setup')
    .setDescription('Automatically configure server structure (Admin only)')
    .addBooleanOption(option =>
      option
        .setName('confirm')
        .setDescription('Confirm server setup (will create channels and roles)')
        .setRequired(true)
    )
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
    
  async execute(interaction, client) {
    const confirmed = interaction.options.getBoolean('confirm');
    
    if (!confirmed) {
      return interaction.reply({
        content: '❌ Setup cancelled. Set confirm to true to proceed.',
        ephemeral: true,
      });
    }
    
    await interaction.deferReply({ ephemeral: true });
    
    const results = {
      roles: [],
      channels: [],
      errors: [],
    };
    
    try {
      // * Step 1: Create Roles
      await interaction.editReply('🎭 Creating roles...');
      
      const rolesToCreate = [
        { name: 'Admin', color: 0xED4245, permissions: ['Administrator'], hoist: true },
        { name: 'Mod', color: 0x5865F2, permissions: ['KickMembers', 'BanMembers', 'ModerateMembers', 'ManageMessages'], hoist: true },
        { name: 'Member', color: 0x99AAB5, permissions: [], hoist: false },
        { name: 'Movies', color: 0xE91E63, permissions: [], hoist: false },
        { name: 'Gaming', color: 0x9C27B0, permissions: [], hoist: false },
        { name: 'Events', color: 0xFF9800, permissions: [], hoist: false },
      ];
      
      const createdRoles = {};
      
      for (const roleData of rolesToCreate) {
        try {
          // * Check if role exists
          let role = interaction.guild.roles.cache.find(r => r.name === roleData.name);
          
          if (!role) {
            role = await interaction.guild.roles.create({
              name: roleData.name,
              color: roleData.color,
              hoist: roleData.hoist,
              permissions: roleData.permissions,
              reason: 'MonsterMunchers Bot Setup',
            });
            results.roles.push(`✅ Created role: @${role.name}`);
          } else {
            results.roles.push(`ℹ️ Role already exists: @${role.name}`);
          }
          
          createdRoles[roleData.name.toLowerCase()] = role.id;
        } catch (error) {
          results.errors.push(`❌ Failed to create role: ${roleData.name} - ${error.message}`);
        }
      }
      
      // * Step 2: Create Categories and Channels
      await interaction.editReply('📁 Creating channels...');
      
      const channelStructure = [
        {
          category: 'WELCOME & INFO',
          channels: [
            { name: 'welcome', type: ChannelType.GuildText, topic: 'Welcome to MonsterMunchers!' },
            { name: 'rules', type: ChannelType.GuildText, topic: 'Server rules and guidelines' },
            { name: 'announcements', type: ChannelType.GuildText, topic: 'Important announcements' },
          ],
        },
        {
          category: 'COMMUNITY',
          channels: [
            { name: 'general', type: ChannelType.GuildText, topic: 'General discussion' },
            { name: 'media', type: ChannelType.GuildText, topic: 'Share screenshots, clips, and media' },
            { name: 'memes', type: ChannelType.GuildText, topic: 'Memes and funny content' },
            { name: 'suggestions', type: ChannelType.GuildText, topic: 'Suggest improvements' },
          ],
        },
        {
          category: 'VOICE',
          channels: [
            { name: 'General VC', type: ChannelType.GuildVoice },
            { name: 'Gaming VC', type: ChannelType.GuildVoice },
            { name: 'Movie Night VC', type: ChannelType.GuildVoice },
          ],
        },
        {
          category: 'GROWTH',
          channels: [
            { name: 'self-promo', type: ChannelType.GuildText, topic: 'Self promotion (follow rules)' },
            { name: 'partnerships', type: ChannelType.GuildText, topic: 'Partnership information and posts' },
          ],
        },
        {
          category: 'STAFF',
          channels: [
            { name: 'mod-chat', type: ChannelType.GuildText, topic: 'Staff discussion' },
            { name: 'mod-log', type: ChannelType.GuildText, topic: 'Moderation logs' },
            { name: 'bot-log', type: ChannelType.GuildText, topic: 'Bot logs and errors' },
          ],
          private: true,
        },
      ];
      
      const createdChannels = {};
      
      for (const categoryData of channelStructure) {
        try {
          // * Create category
          let category = interaction.guild.channels.cache.find(
            c => c.type === ChannelType.GuildCategory && c.name === categoryData.category
          );
          
          if (!category) {
            const permissions = [
              {
                id: interaction.guild.id,
                allow: categoryData.private ? [] : ['ViewChannel'],
                deny: categoryData.private ? ['ViewChannel'] : [],
              },
            ];
            
            // * Add mod permissions for staff category
            if (categoryData.private && createdRoles.mod) {
              permissions.push({
                id: createdRoles.mod,
                allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'],
              });
            }
            if (categoryData.private && createdRoles.admin) {
              permissions.push({
                id: createdRoles.admin,
                allow: ['ViewChannel', 'SendMessages', 'ReadMessageHistory'],
              });
            }
            
            category = await interaction.guild.channels.create({
              name: categoryData.category,
              type: ChannelType.GuildCategory,
              permissionOverwrites: permissions,
              reason: 'MonsterMunchers Bot Setup',
            });
            results.channels.push(`✅ Created category: ${category.name}`);
          } else {
            results.channels.push(`ℹ️ Category exists: ${category.name}`);
          }
          
          // * Create channels in category
          for (const channelData of categoryData.channels) {
            try {
              let channel = interaction.guild.channels.cache.find(
                c => c.name === channelData.name && c.parentId === category.id
              );
              
              if (!channel) {
                const permissions = [
                  {
                    id: interaction.guild.id,
                    allow: categoryData.private ? [] : ['ViewChannel'],
                    deny: categoryData.private ? ['ViewChannel'] : [],
                  },
                ];
                
                // * Read-only channels
                if (['welcome', 'rules', 'announcements'].includes(channelData.name)) {
                  permissions[0].deny = ['SendMessages'];
                  
                  if (createdRoles.mod) {
                    permissions.push({
                      id: createdRoles.mod,
                      allow: ['SendMessages'],
                    });
                  }
                  if (createdRoles.admin) {
                    permissions.push({
                      id: createdRoles.admin,
                      allow: ['SendMessages'],
                    });
                  }
                }
                
                // * Staff channels
                if (categoryData.private) {
                  if (createdRoles.mod) {
                    permissions.push({
                      id: createdRoles.mod,
                      allow: ['ViewChannel', 'SendMessages'],
                    });
                  }
                  if (createdRoles.admin) {
                    permissions.push({
                      id: createdRoles.admin,
                      allow: ['ViewChannel', 'SendMessages'],
                    });
                  }
                }
                
                channel = await interaction.guild.channels.create({
                  name: channelData.name,
                  type: channelData.type,
                  parent: category.id,
                  topic: channelData.topic || undefined,
                  permissionOverwrites: permissions,
                  reason: 'MonsterMunchers Bot Setup',
                });
                
                results.channels.push(`  ✅ Created channel: #${channel.name}`);
                
                // * Store important channel IDs
                const channelKey = channelData.name.replace(/-/g, '_');
                createdChannels[channelKey] = channel.id;
              } else {
                results.channels.push(`  ℹ️ Channel exists: #${channel.name}`);
                const channelKey = channelData.name.replace(/-/g, '_');
                createdChannels[channelKey] = channel.id;
              }
            } catch (error) {
              results.errors.push(`❌ Failed to create channel: ${channelData.name} - ${error.message}`);
            }
          }
        } catch (error) {
          results.errors.push(`❌ Failed to create category: ${categoryData.category} - ${error.message}`);
        }
      }
      
      // * Step 3: Save configuration to database
      await interaction.editReply('💾 Saving configuration...');
      
      const configMap = {
        channel_welcome: createdChannels.welcome,
        channel_rules: createdChannels.rules,
        channel_announcements: createdChannels.announcements,
        channel_general: createdChannels.general,
        channel_mod_log: createdChannels.mod_log,
        channel_bot_log: createdChannels.bot_log,
        channel_suggestions: createdChannels.suggestions,
        channel_self_promo: createdChannels.self_promo,
        channel_partnerships: createdChannels.partnerships,
        role_admin: createdRoles.admin,
        role_mod: createdRoles.mod,
        role_member: createdRoles.member,
        role_movies: createdRoles.movies,
        role_gaming: createdRoles.gaming,
        role_events: createdRoles.events,
      };
      
      const stmt = client.db.prepare('INSERT OR REPLACE INTO config (key, value, updated_at) VALUES (?, ?, CURRENT_TIMESTAMP)');
      
      for (const [key, value] of Object.entries(configMap)) {
        if (value) {
          stmt.run(key, value);
          
          // * Update runtime config
          const [category, name] = key.split('_');
          if (config[`${category}s`]) {
            config[`${category}s`][name] = value;
          }
        }
      }
      
      // * Step 4: Post welcome messages
      await interaction.editReply('📝 Setting up welcome content...');
      
      // * Post rules
      if (createdChannels.rules) {
        try {
          const rulesChannel = await interaction.guild.channels.fetch(createdChannels.rules);
          const rulesEmbed = new EmbedBuilder()
            .setTitle(`📜 ${config.server.name} Rules`)
            .setColor(config.colors.primary)
            .setDescription('By chatting here, you agree to follow these rules:')
            .addFields(
              { name: '1️⃣ Be Respectful', value: 'No harassment, hate speech, or doxxing. Treat everyone with kindness.' },
              { name: '2️⃣ Keep Content Appropriate', value: 'Use the right channels for content. No NSFW material.' },
              { name: '3️⃣ No Spam or Scams', value: 'No excessive messages, mass pings, or scam links.' },
              { name: '4️⃣ Self-Promotion Guidelines', value: 'Self-promotion allowed only in <#' + createdChannels.self_promo + '>. Follow pinned rules.' },
              { name: '5️⃣ Staff Decisions', value: 'Staff decisions are final. Appeal via DM to moderators.' },
              { name: '⚖️ Consequences', value: 'Violations result in: **Warn** → **Timeout** → **Kick/Ban**\nAll actions are logged.' }
            )
            .setFooter({ text: 'Thank you for being part of our community!' })
            .setTimestamp();
          
          await rulesChannel.send({ embeds: [rulesEmbed] });
          results.channels.push('✅ Posted rules to #rules');
        } catch (error) {
          results.errors.push(`❌ Failed to post rules: ${error.message}`);
        }
      }
      
      // * Post role menu
      if (createdChannels.welcome) {
        try {
          const welcomeChannel = await interaction.guild.channels.fetch(createdChannels.welcome);
          
          // * Import role handler to create menu
          const { createRoleMenu } = await import('../utils/role-menu.js');
          await createRoleMenu(welcomeChannel);
          
          results.channels.push('✅ Posted role menu to #welcome');
        } catch (error) {
          results.errors.push(`❌ Failed to post role menu: ${error.message}`);
        }
      }
      
      // * Create summary report
      const summaryEmbed = new EmbedBuilder()
        .setTitle('🎉 Server Setup Complete!')
        .setColor(config.colors.success)
        .setDescription('Your MonsterMunchers server has been configured!')
        .addFields(
          {
            name: '🎭 Roles Created',
            value: results.roles.slice(0, 10).join('\n') || 'None',
          },
          {
            name: '📁 Channels Created',
            value: results.channels.slice(0, 20).join('\n') || 'None',
          }
        )
        .setFooter({ text: 'Bot is ready to use!' })
        .setTimestamp();
      
      if (results.errors.length > 0) {
        summaryEmbed.addFields({
          name: '⚠️ Errors',
          value: results.errors.slice(0, 5).join('\n'),
        });
      }
      
      await interaction.editReply({
        content: null,
        embeds: [summaryEmbed],
      });
      
      // * Send detailed log to bot-log channel
      if (createdChannels.bot_log) {
        const logChannel = await interaction.guild.channels.fetch(createdChannels.bot_log);
        await logChannel.send({
          content: '**Full Setup Report**\n\n' +
            '**Roles:**\n' + results.roles.join('\n') + '\n\n' +
            '**Channels:**\n' + results.channels.join('\n') +
            (results.errors.length > 0 ? '\n\n**Errors:**\n' + results.errors.join('\n') : ''),
        });
      }
      
    } catch (error) {
      console.error('Setup error:', error);
      await interaction.editReply({
        content: `❌ Setup failed: ${error.message}`,
      });
    }
  },
};




