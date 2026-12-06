const {
  Client,
  GatewayIntentBits,
  Partials,
  ModalBuilder,
  TextInputBuilder,
  TextInputStyle,
  ActionRowBuilder,
  ActivityType,
  SlashCommandBuilder,
  PermissionFlagsBits,
  REST,
  Routes,
  ChannelType,
  EmbedBuilder,
  MessageFlags,

} = require('discord.js');

const config = require('./config');
const dataStore = require('./dataStore');
const { buildPanelEmbed, buildPanelButtons } = require('./panelView');
const memberCounter = require("./memberCounter");

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.DirectMessages,
  ],
  partials: [Partials.Channel, Partials.Message],
});

module = require('./events')(client);


const commands = [
new SlashCommandBuilder() // DELETE ADTER DELETE AFTER DELETE AFTER DELETE AFTER DELETE AFTER DELETE AFTER DELETE
        .setName('delete_after')
        .setDescription('Supprimez des messages avant celui que vous souhaitez (disponible pendant 28 jours)')
        .addStringOption(option =>
            option
                .setName('message_id')
                .setDescription('ID du message auquel vous souhaitez supprimer jusqu\'à ce même message.')
                .setRequired(true))
        .setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages)
        .toJSON(),
];


const rest = new REST({ version: '10' }).setToken(process.env.DISCORD_TOKEN);

(async () => {
    try {
        console.log('booting up');
        await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
            { body: commands }
        );
        console.log('jesuisenlignewow');
    } catch (err) {
        console.error(err);
    }
})();

client.on('interactionCreate', async interaction => {
    if (!interaction.isChatInputCommand()) return;

    const member = await interaction.guild.members.fetch(interaction.user.id);
// ------------------------------------------------ /warn -------------------------------------------------------
if (interaction.commandName === 'delete_after') {

        if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages)) {
            return interaction.reply({
                content: "> <:no:1576531810408599672> Tu n'as pas les permissions. ",
                flags: MessageFlags.Ephemeral
            });
        }
        const LOG_CHANNEL_ID= "1523085823363383367"
        const messageId = interaction.options.getString('message_id');
        const channel = interaction.channel;

        await interaction.deferReply({ flags: MessageFlags.Ephemeral });

        try {
            let deletedCount = 0;
            let lastId = messageId;

            while (true) {
                const messages = await channel.messages.fetch({
                    limit: 100,
                    after: lastId
                });

                if (messages.size === 0) break;

                const deletable = messages.filter(m => !m.pinned);

                const deleted = await channel.bulkDelete(deletable, true);
                deletedCount += deleted.size;

                lastId = messages.last().id;
            }


            const embed_DL = {
            color: 0xE91E63,
            title: "/Delete_after commande exécutée",
            description: `> 🛑 **${interaction.user}** a supprimé \`${deletedCount}\` messages dans <#${channel.id}>`,
            timestamp: new Date(),
            footer: {
                    text: `User ID: ${interaction.user.id}`
                }
            };

            await interaction.editReply(`> <a:oui:1576531808437145680> ${deletedCount} messages deleted.`);

            const logChannel = interaction.guild.channels.cache.get(LOG_CHANNEL_ID);

            if (logChannel) {
                await logChannel.send({
                    embeds: [embed_DL]
                });
            }

        } catch (error) {
            console.error(error);

            await interaction.editReply(
                "> <:no:1576531810408599672> Je n'arrive pas à supprimer ces messages, ils doivent avoir plus de 28 jour. Sinon, envoi un message à <@843009938661048331>."
            );
        }

        return;
    }
});



const statuses = [
  '👋 Bienvenue sur Stellwerksim!',
  '❔ Besoin d\'aide? allez dans la section Tuto.',
  '💖 Vous aimez STS? Vous pouvez faire en don pour soutenir le projet!',
  '🎮 Avez-vous testé le nouveau système de PS & FS?',
  '🤔 Quel est votre poste préféré?',
  '✅ Stellwerksim est de retour!',
  '🕑 Depuis quand jouez vous?',
  '👾 Vous lisez actuellement ce texte..',
];
// aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa
client.once('clientReady', () => {
    console.log(`connectage en tant que monsieur ${client.user.tag}`);
    memberCounter.start(client, "1527454550129377350");

    sweepExpiredPs();
    setInterval(sweepExpiredPs, 5 * 60 * 1000);


    let index = 0;
    const updatePresence = () => {
        client.user.setPresence({
            activities: [
                {
                    name: statuses[index],
                    type: ActivityType.Custom,
                    url: 'https://www.youtube.com/watch?v=Strcjv5G4OU&t=521s'
                }
            ],
            status: 'idle'
        });

        console.log(`CHANNNGEAGEDELASTATUSS : ${statuses[index]}`);

        index = (index + 1) % statuses.length;
    };


    updatePresence();


    setInterval(updatePresence, 1 * 60 * 1000);
});

          const PS_MAX_DURATION_MS = 3 * 60 * 60 * 1000;

          async function sweepExpiredPs() {
            const changedMessageIds = dataStore.pruneExpiredEntries(PS_MAX_DURATION_MS);

            for (const messageId of changedMessageIds) {
              const panel = dataStore.getPanel(messageId);
              if (!panel) continue;

              const channel = client.channels.cache.get(panel.channelId)
                || await client.channels.fetch(panel.channelId).catch(() => null);

              if (!channel || !channel.guild) continue;

              await refreshPanelMessage(channel.guild, messageId).catch(() => {});
            }
          }



function hasAllowedRole(member) {
  if (!member || !config.ALLOWED_ROLE_ID) return false;
  return member.roles.cache.has(config.ALLOWED_ROLE_ID);
}
function isBlacklisted(member) {
  if (!member || !config.BLACKLIST_ROLE_ID) return false;
  return member.roles.cache.has(config.BLACKLIST_ROLE_ID);
}
function hasBlCommandRole(member) {
  if (!member || !config.BL_COMMAND_ROLE_ID) return false;
  return member.roles.cache.has(config.BL_COMMAND_ROLE_ID);
}

const EPHEMERAL_DELETE_MS = 6000;


async function replyEphemeralLike(message, content) {
  const reply = await message.reply({ content }).catch(() => null);

  setTimeout(() => {
    if (reply) reply.delete().catch(() => {});
    message.delete().catch(() => {});
  }, EPHEMERAL_DELETE_MS);

  return reply;
}



async function refreshPanelMessage(guild, messageId) {
  const panel = dataStore.getPanel(messageId);
  if (!panel) return null;

  const channel = await guild.channels.fetch(panel.channelId).catch(() => null);
  if (!channel) return null;

  const message = await channel.messages.fetch(messageId).catch(() => null);
  if (!message) return null;

  const embed = buildPanelEmbed(panel);
  const row = buildPanelButtons(messageId, panel.maintenanceReason != null);

  await message.edit({
    embeds: [embed],
    components: [row],
  });
  return message;
}

client.on('messageCreate', async (message) => {
  if (message.author.bot || !message.guild) return;
  if (!message.content.startsWith(config.PREFIX)) return;

  const args = message.content.slice(config.PREFIX.length).trim().split(/\s+/);
  const command = args.shift().toLowerCase();


  if (command === 'embed') {
    if (!hasAllowedRole(message.member)) {
      return replyEphemeralLike(
        message,
        "> <:no:1576531810408599672> Tu n'as pas la permission d'utiliser cette commande.",
      );
    }


    const placeholderEmbed = buildPanelEmbed({ instance1: [], instance2: [] });
    const sentMessage = await message.channel.send({ embeds: [placeholderEmbed] });

    dataStore.createPanel(sentMessage.id, message.channel.id);

    const row = buildPanelButtons(sentMessage.id);
    await sentMessage.edit({ embeds: [placeholderEmbed], components: [row] });


    message.delete().catch(() => {});
    return;
  }


  if (command === 'fsm') {
    if (!hasAllowedRole(message.member)) {
      return replyEphemeralLike(
        message,
        "> <:no:1576531810408599672> Tu n'as pas la permission d'utiliser cette commande.",
      );
    }

    const targetUser = message.mentions.users.first();
    const targetId = targetUser ? targetUser.id : args[0];

    if (!targetId) {
      return replyEphemeralLike(
        message,
        '> 🔑 Utilisation : `!fsm @utilisateur` ou `!fsm <id>`',
      );
    }

    const panelId = dataStore.getLatestPanelIdForChannel(message.channel.id);
    if (!panelId) {
      return replyEphemeralLike(
        message,
        "> <:no:1576531810408599672> Aucun panel actif n'a été trouvé dans ce salon.",
      );
    }

    const removed = dataStore.removeUserFromPanel(panelId, targetId);
    if (!removed) {
      return replyEphemeralLike(
        message,
        "> <:no:1576531810408599672> Cet utilisateur n'était présent dans aucune instance du panel.",
      );
    }

    await refreshPanelMessage(message.guild, panelId);
    return replyEphemeralLike(message, '> <a:oui:1576531808437145680> Utilisateur retiré du panel.');
  }

  if (command === 'bl') {
    if (!hasBlCommandRole(message.member)) {
      return replyEphemeralLike(
        message,
        "> <:no:1576531810408599672> Tu n'as pas la permission d'utiliser cette commande.",
      );
    }

    const targetUser = message.mentions.users.first();
    const targetId = targetUser ? targetUser.id : args[0];

    if (!targetId) {
      return replyEphemeralLike(
        message,
        '> 🔑 Utilisation : `!bl @utilisateur` ou `!bl <id>`',
      );
    }

    if (!config.BLACKLIST_ROLE_ID) {
      return replyEphemeralLike(
        message,
        "> <:no:1576531810408599672> (BLACKLIST_ROLE_ID) incorrect, contacte <@843009938661048331>.",
      );
    }

    const targetMember = await message.guild.members.fetch(targetId).catch(() => null);
    if (!targetMember) {
      return replyEphemeralLike(
        message,
        "> <:no:1576531810408599672> Utilisateur introuvable sur ce serveur.",
      );
    }

    const alreadyBlacklisted = targetMember.roles.cache.has(config.BLACKLIST_ROLE_ID);

    try {
      if (alreadyBlacklisted) {
        await targetMember.roles.remove(config.BLACKLIST_ROLE_ID);
      } else {
        await targetMember.roles.add(config.BLACKLIST_ROLE_ID);
      }
    } catch (err) {
      console.error('Erreur toggle rôle blacklist :', err);
      return replyEphemeralLike(
        message,
        "> <:no:1576531810408599672> Impossible de modifier le rôle, contacte <@843009938661048331> !",
      );
    }

    if (!alreadyBlacklisted) {
      const panelId = dataStore.getLatestPanelIdForChannel(message.channel.id);
      if (panelId) {
        const removed = dataStore.removeUserFromPanel(panelId, targetId);
        if (removed) {
          await refreshPanelMessage(message.guild, panelId).catch(() => {});
        }
      }
    }

    return replyEphemeralLike(
      message,
      alreadyBlacklisted
        ? `> <a:oui:1576531808437145680> <@${targetId}> n'est plus blacklisté.`
        : `> <a:oui:1576531808437145680> <@${targetId}> a été blacklist.`,
    );
  }

  if (command === 'maintenance') {
    if (!hasBlCommandRole(message.member)) {
      return replyEphemeralLike(
        message,
        "> <:no:1576531810408599672> Tu n'as pas la permission d'utiliser cette commande.",
      );
    }

    const panelId = dataStore.getLatestPanelIdForChannel(message.channel.id);
    if (!panelId || !dataStore.getPanel(panelId)) {
      return replyEphemeralLike(
        message,
        "> <:no:1576531810408599672> Aucun panel actif n'a été trouvé dans ce salon.",
      );
    }

    const reason = args.join(' ').trim() || 'N/A';
    dataStore.setMaintenanceReason(panelId, reason);
    const panelMessage = await refreshPanelMessage(message.guild, panelId);
    if (!panelMessage) {
      return replyEphemeralLike(
        message,
        "> <:no:1576531810408599672> Impossible de mettre le panel en maintenance.",
      );
    }

    return replyEphemeralLike(message, '> <a:oui:1576531808437145680> Maintenance activée.');
  }

});


client.on('interactionCreate', async (interaction) => {
  try {
    if (interaction.isButton()) {
      const [action, messageId] = interaction.customId.split(':');

      if (action === 'ps_button') {
        const panel = dataStore.getPanel(messageId);
        if (panel?.maintenanceReason != null) {
          return interaction.reply({
            content: '> <:no:1576531810408599672> Le système est actuellement en maintenance.',
            flags: MessageFlags.Ephemeral,
          });
        }

        const modal = new ModalBuilder()
          .setCustomId(`ps_modal:${messageId}`)
          .setTitle('Prise de service');

        const gareInput = new TextInputBuilder()
          .setCustomId('gare_input')
          .setLabel('Gare')
          .setPlaceholder('Ex : Gare du Nord')
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(100);

        const instanceInput = new TextInputBuilder()
          .setCustomId('instance_input')
          .setLabel('Instance (1 ou 2)')
          .setPlaceholder('1 ou 2')
          .setStyle(TextInputStyle.Short)
          .setRequired(true)
          .setMaxLength(1);

        modal.addComponents(
          new ActionRowBuilder().addComponents(gareInput),
          new ActionRowBuilder().addComponents(instanceInput),
        );

        await interaction.showModal(modal);
        return;
      }

      if (action === 'help_button') {
        if (!config.HELP_EMBED) {
          return interaction.reply({
            content: "> Erreur, contacte <@843009938661048331> au plus vite!",
            flags: MessageFlags.Ephemeral,
          });
        }

        const helpEmbed = new EmbedBuilder(config.HELP_EMBED);

        return interaction.reply({
          embeds: [helpEmbed],
          flags: MessageFlags.Ephemeral,
        });
      }

      if (action === 'fs_button') {
        const panel = dataStore.getPanel(messageId);
        const LOG_CHANNEL_ID = "1523085823363383367";
        const logChannel = interaction.guild.channels.cache.get(LOG_CHANNEL_ID);
        if (!panel) {
          return interaction.reply({
            content: '> <:no:1576531810408599672> Ce panel est introuvable ou a expiré.',
            flags: MessageFlags.Ephemeral,
          });
        }
        if (panel.maintenanceReason != null) {
          return interaction.reply({
            content: '> <:no:1576531810408599672> Le système est actuellement en maintenance.',
            flags: MessageFlags.Ephemeral,
          });
        }
              if (isBlacklisted(interaction.member)) {
              return interaction.reply({
              content: "> <:no:1576531810408599672> Tu n'es pas autorisé à effectuer une prise de service car tu as été **blacklist** de ce système. En revanche, tu peux faire appel en envoyant un message privé à <@843009938661048331>.",
              flags: MessageFlags.Ephemeral,
                });
              }

        const removed = dataStore.removeUserFromPanel(messageId, interaction.user.id);
        if (!removed) {
          return interaction.reply({
            content: "> <:no:1576531810408599672> Tu n'es actuellement dans aucune instance de ce panel.",
            flags: MessageFlags.Ephemeral,
          });
        }

        const embed_fs = {
            color: 0xE91E63,
            title: "Fin de Service",
            description: `> 🎮 **${interaction.user.username}** a quitté son poste.`,
            timestamp: new Date(),
            footer: {
                    text: `User ID: ${interaction.user.id}`
                }
            }

        if (logChannel) {
                await logChannel.send({
                    embeds: [embed_fs]
                });
            }

        await refreshPanelMessage(interaction.guild, messageId);
        return interaction.reply({
          content: '> <a:oui:1576531808437145680> Tu as été retiré du panel (fin de service).',
          flags: MessageFlags.Ephemeral,
        });
      }

      return;
    }

    if (interaction.isModalSubmit()) {
      const [action, messageId] = interaction.customId.split(':');
      if (action !== 'ps_modal') return;
 const LOG_CHANNEL_ID = "1523749413820825651";

      if (isBlacklisted(interaction.member)) {
          return interaction.reply({
            content: "> <:no:1576531810408599672> Tu n'es pas autorisé à effectuer une prise de service (rôle blacklist).",
            flags: MessageFlags.Ephemeral,
          });
        }

      const logChannel = interaction.guild.channels.cache.get(LOG_CHANNEL_ID);
      const gare = interaction.fields.getTextInputValue('gare_input').trim();
      const instanceRaw = interaction.fields.getTextInputValue('instance_input').trim();

      if (instanceRaw !== '1' && instanceRaw !== '2') {
        return interaction.reply({
          content: '> 🔢 L\'instance doit être `1` ou `2`. Réessaie via le bouton PS.',
          flags: MessageFlags.Ephemeral,
        });
      }

      const panel = dataStore.getPanel(messageId);
      if (!panel) {
        return interaction.reply({
          content: '> <:no:1576531810408599672> Ce panel est introuvable ou a expiré.',
          flags: MessageFlags.Ephemeral,
        });
      }
      if (panel.maintenanceReason != null) {
        return interaction.reply({
          content: '> <:no:1576531810408599672> Le système est actuellement en maintenance.',
          flags: MessageFlags.Ephemeral,
        });
      }


      const embed_ps = {
            color: 0xE91E63,
            title: "Prise de Service",
            description: `> 🎮 **${interaction.user.username}** a pris \`${gare}\` \n > Instance: \`${instanceRaw}\``,
            timestamp: new Date(),
            footer: {
                    text: `User ID: ${interaction.user.id}`
                }
            };


            if (logChannel) {
                await logChannel.send({
                    embeds: [embed_ps]
                });
            }


      const instanceNumber = parseInt(instanceRaw, 10);
      const username = interaction.member?.displayName || interaction.user.username;

      dataStore.setUserInPanel(messageId, instanceNumber, interaction.user.id, username, gare);
      await refreshPanelMessage(interaction.guild, messageId);

      return interaction.reply({
        content: `> <a:oui:1576531808437145680> Prise de service enregistrée : **${gare}** (Instance ${instanceNumber}).`,
        flags: MessageFlags.Ephemeral,
      });
    }
  } catch (err) {
    console.error('Erreur interaction :', err);
    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) {
      interaction.reply({
        content: "> <:no:1576531810408599672> Une erreur est survenue, réessaie plus tard.",
        flags: MessageFlags.Ephemeral,
      }).catch(() => {});
    }
  }
});




client.login(config.TOKEN);
