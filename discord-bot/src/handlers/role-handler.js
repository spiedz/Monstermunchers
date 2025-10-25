/**
 * @file Role select handler
 * @description Handles role selection menu interactions
 */

import config from '../config.js';

export async function handleRoleSelect(interaction, client) {
  const selectedRoles = interaction.values;
  const member = interaction.member;
  
  // * Map of role keys to role IDs from config
  const roleMap = {
    role_movies: config.roles.movies,
    role_gaming: config.roles.gaming,
    role_events: config.roles.events,
  };
  
  const allRoleIds = Object.values(roleMap).filter(Boolean);
  
  if (allRoleIds.length === 0) {
    return interaction.reply({
      content: '❌ Roles not configured. Please contact an administrator.',
      ephemeral: true,
    });
  }
  
  try {
    // * Remove all optional roles first
    const currentRoles = member.roles.cache.filter(role => allRoleIds.includes(role.id));
    if (currentRoles.size > 0) {
      await member.roles.remove(currentRoles);
    }
    
    // * Add selected roles
    const rolesToAdd = selectedRoles
      .map(key => roleMap[key])
      .filter(Boolean);
    
    if (rolesToAdd.length > 0) {
      await member.roles.add(rolesToAdd);
    }
    
    // * Build response
    const roleNames = selectedRoles.map(key => {
      const roleName = key.replace('role_', '');
      return roleName.charAt(0).toUpperCase() + roleName.slice(1);
    });
    
    if (roleNames.length === 0) {
      await interaction.reply({
        content: '✅ All optional roles removed.',
        ephemeral: true,
      });
    } else {
      await interaction.reply({
        content: `✅ Your roles have been updated!\n**Active roles:** ${roleNames.join(', ')}`,
        ephemeral: true,
      });
    }
    
  } catch (error) {
    console.error('Error updating roles:', error);
    await interaction.reply({
      content: '❌ Failed to update roles. Please contact an administrator.',
      ephemeral: true,
    });
  }
}




