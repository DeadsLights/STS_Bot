module.exports = (client) => {
  client.on('messageCreate', async (message) => {
    try {
      if (message.author?.bot) return;


      const content = String(message.content).toLowerCase().trim();
                                  if (content === 'gare du nord') {
        return message.channel.send("> Selon le *Roi DeadsLights*, Paris Gare du Nord est la meilleur gare terminus dans la zone de Paris.");
      }
    } catch (err) {
      console.error('Erreur dans messageCreate handler:', err);
    }
  });
};
