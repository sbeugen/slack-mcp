import { experimental_createMCPClient, generateText, stepCountIs } from 'ai';
import { Experimental_StdioMCPTransport } from 'ai/mcp-stdio';
import { openai } from '@ai-sdk/openai';
import dotenv from 'dotenv';

dotenv.config();

const funFactPrompt = `
              write a random funfact about something that happened on the same date as today (${new Date().toISOString()}) based on a wikipedia article into the channel eugen-mcp-test-2. Also provide the link to the article.
              It should be actually funny and not just a random fact or something about catastrophes.
              `;
const reactionPrompt = `
              react to the last message in the channel eugen-mcp-test-2 (ID: C098ZAEDXFC) with a laughing emoji
              `;
const commentPrompt = `
              add a comment in a thread to the last message in the channel eugen-mcp-test-2 (ID: C098ZAEDXFC) with "this is really funny!".
              `;

async function main() {
  let slackMcpClient;
  let wikipediaMcpClient;

  try {
    const slackTransport = new Experimental_StdioMCPTransport({
      command: 'slack-mcp',
      args: ['--transport stdio'],
      env: {
        SLACK_BOT_TOKEN: process.env.SLACK_BOT_TOKEN!,
        SLACK_TEAM_ID: process.env.SLACK_TEAM_ID!,
      },
    });

    const wikipediaTransport = new Experimental_StdioMCPTransport({
      command: 'podman',
      args: ['run', '-i', '--rm', 'ghcr.io/progamesigner/wikipedia-mcp:latest'],
    });

    slackMcpClient = await experimental_createMCPClient({ transport: slackTransport });
    wikipediaMcpClient = await experimental_createMCPClient({ transport: wikipediaTransport });

    const slackTools = await slackMcpClient.tools();
    const wikipediaTools = await wikipediaMcpClient.tools();

    const response = await generateText({
      model: openai('gpt-4.1'),
      tools: { ...slackTools, ...wikipediaTools },
      stopWhen: stepCountIs(10),
      messages: [
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text: funFactPrompt,
            },
          ],
        },
      ],
    });

    console.log('result', response.text);
  } catch (e) {
    console.error(e);
  } finally {
    await slackMcpClient?.close();
    await wikipediaMcpClient?.close();
  }
}

main()
  .then(() => process.exit(0))
  .catch(console.error);
